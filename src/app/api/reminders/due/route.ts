import { taskDateInZone, taskTimeInZone } from '@/lib/today-view'
import { addDaysToKey } from '@/lib/task-scheduling'
import { doseWindow } from '@/lib/medication-answers'
import { answeredDoseIds } from '@/lib/medication-reminders'
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getLocalDateKey } from '@/lib/dates'
import { sendPushNotification } from '@/lib/push-notifications'
import { APP_URL, buildCarePartnerReminderFallback, buildScheduledReminderSms, logSmsMessage } from '@/lib/sms'
import { sendSMS } from '@/lib/twilio'
import { deliveriesDueForPoll, type NotificationProfile, type SchedulableItem, tierFor } from '@/lib/notification-scheduler'
import { hasValidCronAuth } from '@/lib/cron-auth'

type ProfileRow = {
  id: string
  user_id: string
  household_id: string
  role: 'mci_user' | 'care_partner'
  display_name: string
  phone_e164: string | null
  timezone: string | null
}

function profileSchedule(profile: ProfileRow, preference: any): NotificationProfile {
  const supportLevel = preference?.support_level === 'light' || preference?.support_level === 'high'
    ? preference.support_level : 'standard'
  return {
    timezone: profile.timezone || 'UTC',
    supportLevel,
    taskPushBudget: 3,
    quietHours: { start: 7 * 60, end: 20 * 60 },
    // A support-level change is opt-in. Missing acceptance records must never
    // silently grant the higher notification schedule.
    acceptedSupportLevel: preference?.support_level_accepted_by_person ?? false,
    carePartnerAcceptedSupportLevel: preference?.support_level_accepted_by_care_partner ?? false,
  }
}

function smsBodyForDelivery(delivery: any, timezone: string) {
  if (delivery.location && delivery.startsAt && Number.isInteger(delivery.leadMinutes) && delivery.leadMinutes > 0) {
    const time = new Date(delivery.startsAt).toLocaleTimeString('en-US', {
      timeZone: timezone, hour: 'numeric', minute: '2-digit', hour12: true,
    })
    return buildScheduledReminderSms({
      item: delivery.itemTitle,
      place: delivery.location,
      time,
      minutes: delivery.leadMinutes,
    })
  }
  return buildScheduledReminderSms(delivery.bodyTemplate)
}

async function deliver(supabase: any, profile: ProfileRow, preference: any, delivery: any, now: Date, isCalendarEvent = false, isMedication = false) {
  const dedupeKey = `scheduled:${delivery.itemId}:${profile.id}:${delivery.rung}:${delivery.fireAt}`
  const { data: existing } = await supabase.from('notification_events')
    .select('id,channels,delivery_status').eq('dedupe_key', dedupeKey).maybeSingle()
  const existingChannels = Array.isArray(existing?.channels) ? existing.channels as string[] : []
  if (existingChannels.includes('push') || existingChannels.includes('sms')) {
    return { outcome: 'duplicate', channels: existingChannels }
  }
  const detail = delivery.bodyTemplate
  const isAnchor = delivery.rung === 'anchor'
  const url = isAnchor
    ? '/mci-user'
    : isCalendarEvent
      ? `/mci-user?notificationCalendarEvent=${encodeURIComponent(delivery.itemId)}`
      : `/mci-user?notificationTask=${encodeURIComponent(delivery.itemId)}`
  const channels: string[] = []
  let eventId: string | null = existing?.id ?? null
  let pushStatus: Record<string, unknown> | null = null
  let smsStatus: Record<string, unknown> | null = null
  if (preference?.push_enabled && !existing) {
    try {
      const result = await sendPushNotification(supabase, {
        profileId: profile.id,
        userId: profile.user_id,
        householdId: profile.household_id,
        category: 'due',
        title: 'Context reminder',
        body: detail,
        url,
        dedupeKey,
        metadata: {
          scheduled_rung: delivery.rung,
          tier: delivery.tier,
          ...(isMedication ? { medication: true } : {}),
          scheduler_owner: 'due',
          fallback_after_minutes: delivery.tier === 1 ? 5 : 20,
          ...(isAnchor ? {} : isCalendarEvent ? { calendar_event_id: delivery.itemId } : { planned_activity_id: delivery.itemId }),
        },
      })
      pushStatus = result
      eventId = 'eventId' in result && typeof result.eventId === 'string' ? result.eventId : null
      if (result.sent > 0) channels.push('push')
      await supabase.from('notification_delivery_attempts').insert({
        notification_event_id: eventId,
        profile_id: profile.id,
        item_id: isAnchor ? null : delivery.itemId,
        channel: 'push',
        outcome: result.sent > 0 ? 'sent' : 'no_subscription',
        metadata: { rung: delivery.rung },
      })
    } catch (error) {
      pushStatus = { error: error instanceof Error ? error.message : 'Push failed' }
      await supabase.from('notification_delivery_attempts').insert({
        notification_event_id: eventId,
        profile_id: profile.id,
        item_id: isAnchor ? null : delivery.itemId,
        channel: 'push',
        outcome: 'failed',
        metadata: { rung: delivery.rung, error: pushStatus.error },
      })
    }
  }
  // An accepted web-push request is not a receipt. Give it the spec window to
  // be opened; a later cron pass handles SMS fallback if it remains unread.
  const pushWorked = channels.includes('push')
  if (!pushWorked && preference?.sms_enabled !== false && profile.phone_e164) {
    const body = smsBodyForDelivery(delivery, profile.timezone || 'UTC')
    const result = await sendSMS(profile.phone_e164, body)
    smsStatus = { status: result.status, error: result.error, sent: Boolean(result.sid && result.status !== 'failed') }
    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: delivery.rung === 'anchor' ? 'pending_reminder' : 'due_reminder',
      phoneE164: profile.phone_e164,
      body,
      twilioSid: result.sid,
      status: result.status,
      metadata: {
        scheduled_rung: delivery.rung,
        tier: delivery.tier,
        scheduler_owner: 'due',
        ...(isAnchor ? {} : isCalendarEvent ? { calendar_event_id: delivery.itemId } : { planned_activity_id: delivery.itemId }),
        dedupe_key: dedupeKey,
      },
    })
    if (result.sid && result.status !== 'failed') channels.push('sms')
    await supabase.from('notification_delivery_attempts').insert({
      notification_event_id: eventId,
      profile_id: profile.id,
      item_id: isAnchor ? null : delivery.itemId,
      channel: 'sms',
      outcome: result.sid && result.status !== 'failed' ? 'sent' : 'failed',
      metadata: { rung: delivery.rung, status: result.status },
    })
    if (!channels.includes('sms') && delivery.tier === 1 && !isMedication) {
      // A Tier 1 SMS failure is mirrored to the linked care partner, when one
      // exists. This is a delivery fallback, not an automatic share for solo
      // accounts.
      const { data: carePartner } = await supabase.from('profiles')
        .select('id,phone_e164,display_name')
        .eq('household_id', profile.household_id)
        .eq('role', 'care_partner')
        .not('phone_e164', 'is', null)
        .maybeSingle()
      if (carePartner?.phone_e164) {
        const fallbackBody = buildCarePartnerReminderFallback(profile.display_name, detail)
        const fallback = await sendSMS(carePartner.phone_e164, fallbackBody)
        await supabase.from('notification_delivery_attempts').insert({
          profile_id: carePartner.id,
          item_id: isAnchor ? null : delivery.itemId,
          channel: 'care_partner',
          outcome: fallback.sid && fallback.status !== 'failed' ? 'sent' : 'failed',
          metadata: { rung: delivery.rung, source: 'tier1_sms_fallback' },
        })
      }
    }
  }
  const eventValues = {
    channels,
    delivery_status: { push: pushStatus, sms: smsStatus },
    sent_at: channels.length ? now.toISOString() : null,
  }
  if (eventId) {
    const { error } = await supabase.from('notification_events').update(eventValues).eq('id', eventId)
    if (error) return { outcome: 'log_failed', channels, error: error.message }
  } else {
    const { error } = await supabase.from('notification_events').insert({
      profile_id: profile.id,
      user_id: profile.user_id,
      household_id: profile.household_id,
      category: 'due',
      title: 'Context reminder',
      body: detail,
      url,
      dedupe_key: dedupeKey,
      ...eventValues,
      metadata: {
        scheduled_rung: delivery.rung,
        tier: delivery.tier,
        scheduler_owner: 'due',
          fallback_after_minutes: delivery.tier === 1 ? 5 : 20,
          sms_template: {
            item: delivery.itemTitle,
            place: delivery.location,
            starts_at: delivery.startsAt,
            lead_minutes: delivery.leadMinutes,
          },
        ...(isAnchor ? {} : isCalendarEvent ? { calendar_event_id: delivery.itemId } : { planned_activity_id: delivery.itemId }),
      },
    })
    if (error && error.code !== '23505') return { outcome: 'log_failed', channels, error: error.message }
  }
  return { outcome: channels.length ? 'sent' : 'failed', channels }
}

async function deliverPendingSmsFallbacks(supabase: any, profile: ProfileRow, preference: any, now: Date) {
  if (preference?.sms_enabled === false || !profile.phone_e164) return []
  const { data: events } = await supabase.from('notification_events')
    .select('id,body,url,channels,delivery_status,metadata,sent_at,read_at')
    .eq('profile_id', profile.id)
    .eq('category', 'due')
    .is('read_at', null)
    .gte('sent_at', new Date(now.getTime() - 24 * 60 * 60_000).toISOString())
    .contains('channels', ['push'])
  const results: Array<Record<string, unknown>> = []
  for (const event of events ?? []) {
    const channels = Array.isArray(event.channels) ? event.channels as string[] : []
    if (channels.includes('sms') || event.metadata?.scheduler_owner !== 'due' || event.metadata?.sms_fallback_attempted_at) continue
    const waitMinutes = Number(event.metadata?.fallback_after_minutes ?? (event.metadata?.tier === 1 ? 5 : 20))
    if (!event.sent_at || now.getTime() - Date.parse(event.sent_at) < waitMinutes * 60_000) continue
    const taskId = event.metadata?.planned_activity_id
    const { data: task, error: taskError } = typeof taskId === 'string'
      ? await supabase.from('planned_activities').select('id,category,assigned_to,status').eq('id', taskId)
        .eq('household_id', profile.household_id).maybeSingle()
      : { data: null, error: null }
    if (taskError || (typeof taskId === 'string' && !task)) continue
    const medication = task?.category === 'medication'
    if (medication && (task.assigned_to !== profile.id || task.status === 'confirmed'
      || (await answeredDoseIds(supabase, [task])).has(task.id))) continue
    const template = event.metadata?.sms_template
    const body = template?.place && template?.starts_at && Number.isInteger(template?.lead_minutes) && template.lead_minutes > 0
      ? buildScheduledReminderSms({
          item: template.item,
          place: template.place,
          time: new Date(template.starts_at).toLocaleTimeString('en-US', {
            timeZone: profile.timezone || 'UTC', hour: 'numeric', minute: '2-digit', hour12: true,
          }),
          minutes: template.lead_minutes,
        })
      : buildScheduledReminderSms(event.body)
    const sms = await sendSMS(profile.phone_e164, body)
    const sent = Boolean(sms.sid && sms.status !== 'failed')
    const itemId = event.metadata?.planned_activity_id ?? event.metadata?.calendar_event_id ?? null
    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'due_reminder',
      phoneE164: profile.phone_e164,
      body,
      twilioSid: sms.sid,
      status: sms.status,
      metadata: { ...event.metadata, notification_event_id: event.id, push_unacknowledged: true },
    })
    await supabase.from('notification_delivery_attempts').insert({
      notification_event_id: event.id,
      profile_id: profile.id,
      item_id: itemId,
      channel: 'sms',
      outcome: sent ? 'sent' : 'failed',
      metadata: { source: 'unacknowledged_push', wait_minutes: waitMinutes, status: sms.status },
    })
    await supabase.from('notification_events').update({
      channels: sent ? [...channels, 'sms'] : channels,
      delivery_status: { ...(event.delivery_status ?? {}), sms: { sent, status: sms.status, error: sms.error } },
      metadata: { ...event.metadata, sms_fallback_attempted_at: now.toISOString() },
    }).eq('id', event.id)
    if (!sent && event.metadata?.tier === 1 && !medication) {
      const { data: carePartner } = await supabase.from('profiles')
        .select('id,phone_e164').eq('household_id', profile.household_id).eq('role', 'care_partner')
        .not('phone_e164', 'is', null).maybeSingle()
      if (carePartner?.phone_e164) {
        const fallbackBody = buildCarePartnerReminderFallback(profile.display_name, event.body)
        const fallback = await sendSMS(carePartner.phone_e164, fallbackBody)
        await supabase.from('notification_delivery_attempts').insert({
          notification_event_id: event.id,
          profile_id: carePartner.id,
          item_id: itemId,
          channel: 'care_partner',
          outcome: fallback.sid && fallback.status !== 'failed' ? 'sent' : 'failed',
          metadata: { source: 'tier1_sms_fallback' },
        })
      }
    }
    results.push({ notification_event_id: event.id, outcome: sent ? 'sms_fallback_sent' : 'sms_fallback_failed' })
  }
  return results
}

export async function GET(request: NextRequest) {
  if (!hasValidCronAuth(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const service = createServiceClient()
  const now = new Date()
  const { data: profiles, error: profileError } = await service.from('profiles')
    .select('id,user_id,household_id,role,display_name,phone_e164,timezone')
    .eq('role', 'mci_user')
    .not('household_id', 'is', null)
  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 })
  let sent = 0
  let failed = 0
  const results: Array<Record<string, unknown>> = []
  for (const profile of (profiles ?? []) as ProfileRow[]) {
    const today = getLocalDateKey(now, profile.timezone)
    const [{ data: preference }, { data: taskRows, error: taskError }, { data: calendarRows, error: calendarError }, { data: historyRows }] = await Promise.all([
      service.from('notification_preferences').select('*').eq('profile_id', profile.id).maybeSingle(),
      service.from('planned_activities').select('*').eq('household_id', profile.household_id).or(`assigned_to.eq.${profile.id},assigned_to.is.null`).gte('planned_for', addDaysToKey(today, -2)).lte('planned_for', addDaysToKey(today, 2)).in('status', ['planned', 'not_now']),
      service.from('calendar_events').select('*').eq('owner_profile_id', profile.id).eq('status', 'confirmed').is('hidden_at', null)
        .gte('starts_at', new Date(now.getTime() - 24 * 60 * 60_000).toISOString()).lte('starts_at', new Date(now.getTime() + 8 * 24 * 60 * 60_000).toISOString()),
      service.from('notification_events').select('metadata,channels,created_at').eq('profile_id', profile.id),
    ])
    if (taskError || calendarError) {
      failed++
      results.push({ profile_id: profile.id, outcome: 'lookup_failed', error: taskError?.message ?? calendarError?.message })
      continue
    }
    const pushHistoryByItem = new Map<string, string[]>()
    for (const row of historyRows ?? []) {
      const itemId = row.metadata?.planned_activity_id ?? row.metadata?.calendar_event_id
      // The lifetime allowance is channel-agnostic: an SMS fallback spends the
      // same item push slot as a browser push.
      if (!itemId || !Array.isArray(row.channels) || !row.channels.some((channel: string) => channel === 'push' || channel === 'sms')) continue
      const history = pushHistoryByItem.get(itemId) ?? []
      history.push(row.created_at ?? now.toISOString())
      pushHistoryByItem.set(itemId, history)
    }
    const todayTasks = (taskRows ?? []).filter(row => taskDateInZone(row, profile.timezone ?? 'UTC') === today)
    const answered = await answeredDoseIds(service, todayTasks)
    const tasks: SchedulableItem[] = todayTasks.filter(row => !answered.has(row.id)).map(row => {
      const medication = row.category === 'medication'
      const window = medication ? doseWindow(row, profile.timezone ?? 'UTC') : null
      const time = medication ? window?.start ?? null : taskTimeInZone(row, profile.timezone ?? 'UTC')
      return {
        id: row.id,
        kind: medication ? 'medication' : 'task',
        title: row.note?.trim() || row.label,
        doseWindowEndsAt: window ? new Date(window.end).toISOString() : undefined,
        startsAt: time === null ? null : new Date(time).toISOString(),
        expectedPeriod: row.expected_period,
        tier: tierFor({ kind: row.category === 'medication' ? 'medication' : 'task', startsAt: row.expected_time, location: null }),
        preparationMinutes: row.preparation_minutes ?? undefined,
        pushHistory: pushHistoryByItem.get(row.id) ?? [],
      }
    })
    const events: SchedulableItem[] = (calendarRows ?? []).map((row: any) => ({
      id: row.id,
      kind: row.location ? 'appointment' : 'event',
      title: row.title,
      startsAt: row.starts_at,
      location: row.location,
      tier: row.location ? 1 : 2,
      preparationMinutes: 0,
      reminderOffsetMinutes: row.reminder_offset_minutes ?? undefined,
      allDay: row.all_day,
      pushHistory: pushHistoryByItem.get(row.id) ?? [],
    }))
    const calendarItemIds = new Set(events.map(event => event.id))
    const schedule = profileSchedule(profile, preference)
    const localDay = getLocalDateKey(now, schedule.timezone)
    const taskPushesToday = (historyRows ?? []).filter((row: any) =>
      getLocalDateKey(new Date(row.created_at), schedule.timezone) === localDay &&
      row.metadata?.scheduled_rung === 'item' && row.metadata?.tier === 2 &&
      Array.isArray(row.channels) && row.channels.some((channel: string) => channel === 'push' || channel === 'sms'),
    ).length
    schedule.taskPushBudget = Math.max(0, schedule.taskPushBudget - taskPushesToday)
    const deliveries = deliveriesDueForPoll([...tasks, ...events], now, schedule)
    for (const delivery of deliveries) {
      const task = taskRows?.find(row => row.id === delivery.itemId)
      if (task?.category === 'medication' && (await answeredDoseIds(service, [task])).has(task.id)) continue
      const result = await deliver(service, profile, preference, delivery, now, calendarItemIds.has(delivery.itemId), task?.category === 'medication')
      if (result.outcome === 'sent') sent += result.channels.length
      if (result.outcome === 'failed' || result.outcome === 'log_failed') failed++
      results.push({ profile_id: profile.id, item_id: delivery.itemId, rung: delivery.rung, ...result })
    }
  }
  return NextResponse.json({ processed: profiles?.length ?? 0, sent, failed, results })
}
