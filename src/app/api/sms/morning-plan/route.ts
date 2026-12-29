import { answeredDoseIds } from '@/lib/medication-reminders'
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { sendParticipantText } from '@/lib/participant-text'
import { buildMorningPrompt, logSmsMessage } from '@/lib/sms'
import { getLocalDateKey, getUtcRangeForLocalDay } from '@/lib/dates'
import { getMciProfilesForSms } from '@/lib/household-links'
import { trackEvent } from '@/lib/analytics'
import { hasValidCronAuth } from '@/lib/cron-auth'

function localHour(profile: any) {
  return Number(new Date().toLocaleString('en-US', {
    timeZone: profile.timezone || undefined,
    hour: 'numeric',
    hour12: false,
  }))
}

export async function GET(request: NextRequest) {
  if (!hasValidCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const force = request.nextUrl.searchParams.get('force') === '1'
  const supabase = createServiceClient()
  let profiles

  try {
    profiles = await getMciProfilesForSms(supabase)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown profile lookup error'
    console.error('[Cron morning-plan] Profile lookup failed:', message)
    return NextResponse.json({
      error: 'profile_lookup_failed',
      ...(force ? { details: message } : {}),
    }, { status: 500 })
  }

  if (profiles.length === 0) {
    console.info('[Cron morning-plan]', { processed: 0, sent: 0, reason: 'no_sms_ready_profiles' })
    return NextResponse.json({ processed: 0, sent: 0, failed: 0, results: [] })
  }

  let sent = 0
  let failed = 0
  const results: Array<Record<string, unknown>> = []

  for (const profile of profiles) {
    const { data: preference } = await supabase.from('notification_preferences')
      .select('sms_enabled')
      .eq('profile_id', profile.id)
      .maybeSingle()
    if (preference?.sms_enabled === false) {
      results.push({ profile_id: profile.id, timezone: profile.timezone, outcome: 'skipped_sms_opt_out' })
      continue
    }
    const hour = localHour(profile)
    if (!force && hour !== 8) {
      results.push({
        profile_id: profile.id,
        timezone: profile.timezone,
        local_hour: hour,
        outcome: 'skipped_wrong_local_hour',
      })
      continue
    }

    const todayRange = getUtcRangeForLocalDay(new Date(), profile.timezone)

    const { data: alreadySent } = force
      ? { data: null }
      : await supabase
          .from('sms_messages')
          .select('id')
          .eq('profile_id', profile.id)
          .eq('purpose', 'morning_prompt')
          .eq('direction', 'outbound')
          .neq('status', 'failed')
          .contains('metadata', { scheduled: true })
          .gte('created_at', todayRange.start)
          .lt('created_at', todayRange.end)
          .limit(1)
          .maybeSingle()

    if (alreadySent) {
      results.push({
        profile_id: profile.id,
        timezone: profile.timezone,
        local_hour: hour,
        outcome: 'skipped_already_sent',
      })
      continue
    }

    const { data: planRows, error: planError } = await supabase
      .from('planned_activities')
      .select('id,category,assigned_to,label,note,expected_time,expected_period,status,planned_for')
      .eq('household_id', profile.household_id)
      .or(`assigned_to.eq.${profile.id},assigned_to.is.null`)
      .eq('planned_for', getLocalDateKey(new Date(), profile.timezone))
      .in('status', ['planned', 'not_now'])
      .order('expected_time', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: true })
      .limit(15)
    if (planError) {
      results.push({ profile_id: profile.id, timezone: profile.timezone, outcome: 'plan_lookup_failed', error: planError.message })
      failed++
      continue
    }

    const answered = await answeredDoseIds(supabase, planRows ?? [])
    const body = buildMorningPrompt(profile.display_name, (planRows ?? []).filter(item => !answered.has(item.id)).slice(0, 3).map(item => ({
      label: item.note?.trim() || item.label,
      expected_time: item.expected_time,
      expected_period: item.expected_period,
    })))
    const { sid, status, error } = await sendParticipantText(profile.id, profile.phone_e164, body)

    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'morning_prompt',
      phoneE164: profile.phone_e164,
      body,
      twilioSid: sid,
      status,
      metadata: {
        scheduled: !force,
        scheduler_test: force,
        cron: 'morning_plan',
        error,
      },
    })

    await trackEvent(supabase, {
      eventName: 'morning_plan_sms_attempted',
      profile,
      userId: profile.user_id,
      properties: {
        status,
        sid,
        error,
        timezone: profile.timezone,
        local_hour: hour,
        scheduled: !force,
        scheduler_test: force,
      },
    })

    if (sid && status !== 'failed') {
      sent++
      results.push({
        profile_id: profile.id,
        timezone: profile.timezone,
        local_hour: hour,
        outcome: 'sent',
        status,
        sid,
      })
    } else {
      failed++
      results.push({
        profile_id: profile.id,
        timezone: profile.timezone,
        local_hour: hour,
        outcome: 'twilio_failed',
        status,
        error,
      })
    }
  }

  const response = { processed: profiles.length, sent, failed, force, results }
  console.info('[Cron morning-plan]', response)
  return NextResponse.json(response)
}
