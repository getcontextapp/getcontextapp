import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'
import { createServiceClient } from '@/lib/supabase-server'
import { sendSMS, buildDailySummaryMessage, buildInternalPersonalDailySummaryMessage } from '@/lib/twilio'
import { ACTIVITY_TILES } from '@/types'
import { getLocalDateKey, getUtcRangeForLocalDay } from '@/lib/dates'
import { trackEvent } from '@/lib/analytics'
import { getLinkedMciProfile } from '@/lib/household-links'
import { APP_URL, logSmsMessage } from '@/lib/sms'
import { addDaysToKey } from '@/lib/task-scheduling'
import { ensureRepeatOccurrencesForDate } from '@/lib/task-scheduling-server'
import { runWeeklySummaryNotifications } from '@/lib/weekly-summary-notifications'
import { hasValidCronAuth } from '@/lib/cron-auth'


function getLocalHour(profile: any) {
  return Number(new Date().toLocaleString('en-US', {
    hour: 'numeric',
    hour12: false,
    timeZone: profile.timezone || undefined,
  }))
}

function getScheduledSummaryHour(profile: any) {
  const configured = String(profile.daily_summary_time || '20:00')
  const hour = Number(configured.slice(0, 2))
  return Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : 20
}

// POST: manual trigger (from care partner UI)
export async function POST(request: NextRequest) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => ({}))

  const { data: careProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (!careProfile || careProfile.role !== 'care_partner' || !careProfile.phone_e164) {
    return NextResponse.json({ error: 'No phone number on file' }, { status: 400 })
  }

  const result = await sendDailySummary(careProfile.household_id, careProfile, supabase)
  await trackEvent(supabase, {
    eventName: 'daily_summary_test_requested',
    profile: careProfile,
    userId: user.id,
    properties: {
      status: result.status,
      sent: result.sent,
    },
  })
  return NextResponse.json(result)
}

// GET: Vercel cron runs every hour and checks if any care partner is due.
export async function GET(request: NextRequest) {
  if (!hasValidCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()
  let weeklySent = 0
  try {
    weeklySent = (await runWeeklySummaryNotifications(supabase)).sent
  } catch (error) {
    console.error('[Weekly Summary] Scheduled send failed:', error)
  }

  const { data: careProfiles } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'care_partner')
    .not('phone_e164', 'is', null)
    .not('household_id', 'is', null)

  if (!careProfiles) return NextResponse.json({ sent: 0, weeklySent })

  let sent = 0
  for (const profile of careProfiles) {
    if (getLocalHour(profile) !== getScheduledSummaryHour(profile)) continue

    // Vercel Hobby can invoke cron anywhere inside the scheduled hour.
    // Send once for the user's local day rather than matching the exact minute.
    const todayRange = getUtcRangeForLocalDay(new Date(), profile.timezone)
    const { data: already } = await supabase
      .from('reminder_logs')
      .select('id')
      .eq('profile_id', profile.id)
      .eq('type', 'daily_summary')
      .gte('sent_at', todayRange.start)
      .lt('sent_at', todayRange.end)
      .limit(1)
      .maybeSingle()

    if (already) continue

    await sendDailySummary(profile.household_id, profile)
    sent++
  }

  // Solo participants do not pass through the care-partner summary path, but
  // they still receive the same 8pm personal recap.
  const { data: soloProfiles } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'mci_user')
    .not('phone_e164', 'is', null)
    .not('household_id', 'is', null)
  const careHouseholds = new Set((careProfiles ?? []).map(profile => profile.household_id))
  for (const profile of soloProfiles ?? []) {
    if (careHouseholds.has(profile.household_id)) continue
    if (getLocalHour(profile) !== getScheduledSummaryHour(profile)) continue
    const todayRange = getUtcRangeForLocalDay(new Date(), profile.timezone)
    const { data: already } = await supabase.from('reminder_logs')
      .select('id')
      .eq('profile_id', profile.id)
      .eq('type', 'daily_summary')
      .gte('sent_at', todayRange.start)
      .lt('sent_at', todayRange.end)
      .limit(1)
      .maybeSingle()
    if (already) continue
    await sendPersonalDailySummary(profile.household_id, profile)
    sent++
  }

  return NextResponse.json({ sent, weeklySent })
}

async function sendPersonalDailySummary(householdId: string, profile: any) {
  const supabase = createServiceClient()
  const { data: preference } = await supabase
    .from('notification_preferences')
    .select('sms_enabled')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (preference?.sms_enabled === false) return { skipped: true, reason: 'sms_opted_out' }
  const todayKey = getLocalDateKey(new Date(), profile.timezone)
  await ensureRepeatOccurrencesForDate(supabase, householdId, todayKey)
  const todayRange = getUtcRangeForLocalDay(new Date(), profile.timezone)
  const { data: activities } = await supabase.from('activity_logs')
    .select('label,note,occurred_at')
    .eq('household_id', householdId)
    .gte('occurred_at', todayRange.start)
    .lt('occurred_at', todayRange.end)
    .order('occurred_at', { ascending: true })
    .limit(20)
  const tomorrowKey = addDaysToKey(todayKey, 1)
  const { data: tomorrowItems } = await supabase.from('planned_activities')
    .select('label,note,expected_time')
    .eq('household_id', householdId)
    .eq('planned_for', tomorrowKey)
    .in('status', ['planned', 'not_now'])
    .not('expected_time', 'is', null)
    .order('expected_time', { ascending: true })
    .limit(1)
  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: profile.timezone || undefined,
  })
  const body = buildInternalPersonalDailySummaryMessage(
    profile.display_name,
    dateStr,
    (activities ?? []).map(item => ({ icon: '', label: item.note || item.label, occurred_at: item.occurred_at })),
    (tomorrowItems ?? []).map(item => ({ id: '', label: item.note || item.label, expected_time: item.expected_time })),
    APP_URL,
  )
  const result = await sendSMS(profile.phone_e164, body)
  await logSmsMessage(supabase, {
    householdId,
    profileId: profile.id,
    direction: 'outbound',
    purpose: 'daily_summary',
    phoneE164: profile.phone_e164,
    body,
    twilioSid: result.sid,
    status: result.status,
    metadata: { activity_count: activities?.length ?? 0, recipient_role: 'mci_user', spec_evening: true },
  })
  await supabase.from('reminder_logs').insert({
    household_id: householdId,
    profile_id: profile.id,
    type: 'daily_summary',
    twilio_sid: result.sid,
    status: result.status,
  })
  return result
}

async function sendDailySummary(householdId: string, careProfile: any, profileSupabase = createServiceClient()) {
  const supabase = createServiceClient()

  const { data: carePreference } = await supabase
    .from('notification_preferences')
    .select('sms_enabled')
    .eq('profile_id', careProfile.id)
    .maybeSingle()
  if (carePreference?.sms_enabled === false) return { skipped: true, reason: 'care_partner_sms_opted_out' }

  const mciProfile = await getLinkedMciProfile(profileSupabase, householdId, careProfile.id)
  const todayKey = getLocalDateKey(new Date(), careProfile.timezone)
  await ensureRepeatOccurrencesForDate(supabase, householdId, todayKey)

  // Get today's activities
  const todayRange = getUtcRangeForLocalDay(new Date(), careProfile.timezone)
  const { data: activities } = await supabase
    .from('activity_logs')
    .select('*')
    .eq('household_id', householdId)
    .gte('occurred_at', todayRange.start)
    .lt('occurred_at', todayRange.end)
    .order('occurred_at', { ascending: true })
    .limit(20)

  const activityList = (activities ?? []).map(a => {
    const tile = ACTIVITY_TILES.find(t => t.category === a.category)
    return { icon: tile?.icon ?? '📌', label: a.note || a.label, occurred_at: a.occurred_at }
  })

  const { data: pendingItems } = await supabase
    .from('planned_activities')
    .select('id,note,label')
    .eq('household_id', householdId)
    .eq('planned_for', todayKey)
    .in('status', ['planned', 'not_now'])

  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: careProfile.timezone || undefined,
  })

  const smsBody = buildDailySummaryMessage(
    careProfile.display_name,
    mciProfile?.display_name ?? 'your household member',
    dateStr,
    activityList,
    APP_URL,
    careProfile.timezone,
  )

  const { sid, status } = await sendSMS(careProfile.phone_e164, smsBody)
  await logSmsMessage(supabase, {
    householdId,
    profileId: careProfile.id,
    direction: 'outbound',
    purpose: 'daily_summary',
    phoneE164: careProfile.phone_e164,
    body: smsBody,
    twilioSid: sid,
    status,
    metadata: {
      activity_count: activityList.length,
      pending_count: pendingItems?.length ?? 0,
      recipient_role: 'care_partner',
    },
  })

  await supabase.from('reminder_logs').insert({
    household_id: householdId,
    profile_id: careProfile.id,
    type: 'daily_summary',
    twilio_sid: sid,
    status,
  })

  await trackEvent(supabase, {
    eventName: 'daily_summary_sms_attempted',
    profile: careProfile,
    userId: careProfile.user_id,
    properties: {
      status,
      sid,
      activity_count: activityList.length,
    },
  })

  let mciStatus: string | null = null
  if (mciProfile?.phone_e164) {
    const { data: mciPreference } = await supabase
      .from('notification_preferences')
      .select('sms_enabled')
      .eq('profile_id', mciProfile.id)
      .maybeSingle()
    if (mciPreference?.sms_enabled === false) return { sent: true, status, mciStatus: 'sms_opted_out' }
    const mciTodayRange = getUtcRangeForLocalDay(new Date(), mciProfile.timezone)
    const { data: existingMciSummary } = await supabase
      .from('reminder_logs')
      .select('id')
      .eq('profile_id', mciProfile.id)
      .eq('type', 'daily_summary')
      .gte('sent_at', mciTodayRange.start)
      .lt('sent_at', mciTodayRange.end)
      .limit(1)
      .maybeSingle()

    if (existingMciSummary) {
      return { sent: true, status, mciStatus: 'already_sent' }
    }

    const mciDateStr = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      timeZone: mciProfile.timezone || undefined,
    })
    // The participant-facing evening message is one consistent recap for the
    // entire cohort. Rollout flags must not change the copy or reintroduce the
    // old pending-task list.
    const mciBody = buildInternalPersonalDailySummaryMessage(
      mciProfile.display_name,
      mciDateStr,
      activityList,
      (await supabase.from('planned_activities')
        .select('label,note,expected_time')
        .eq('household_id', householdId)
        .eq('planned_for', addDaysToKey(todayKey, 1))
        .in('status', ['planned', 'not_now'])
        .not('expected_time', 'is', null)
        .order('expected_time', { ascending: true })
        .limit(1)).data?.map(item => ({ id: '', label: item.note || item.label, expected_time: item.expected_time })) ?? [],
      APP_URL,
    )
    const mciResult = await sendSMS(mciProfile.phone_e164, mciBody)
    mciStatus = mciResult.status

    await logSmsMessage(supabase, {
      householdId,
      profileId: mciProfile.id,
      direction: 'outbound',
      purpose: 'daily_summary',
      phoneE164: mciProfile.phone_e164,
      body: mciBody,
      twilioSid: mciResult.sid,
      status: mciResult.status,
      metadata: {
        activity_count: activityList.length,
        pending_count: pendingItems?.length ?? 0,
        recipient_role: 'mci_user',
        reflection_prompt: true,
        combined_evening_prompt: true,
      },
    })

    await supabase.from('reminder_logs').insert({
      household_id: householdId,
      profile_id: mciProfile.id,
      type: 'daily_summary',
      twilio_sid: mciResult.sid,
      status: mciResult.status,
    })
  }

  return { sent: true, status, mciStatus }
}
