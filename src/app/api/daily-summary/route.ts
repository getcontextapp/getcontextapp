import { sendParticipantText } from '@/lib/participant-text'
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { buildInternalPersonalDailySummaryMessage } from '@/lib/twilio'
import { getLocalDateKey, getUtcRangeForLocalDay } from '@/lib/dates'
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

// Partner summaries can reveal counts and unmarked items. They are never sent.
export async function POST() {
  return NextResponse.json({ error: 'Context does not send care partner summaries.' }, { status: 403 })
}

export async function GET(request: NextRequest) {
  if (!hasValidCronAuth(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const supabase = createServiceClient()
  let weeklySent = 0
  try {
    weeklySent = (await runWeeklySummaryNotifications(supabase)).sent
  } catch (error) {
    console.error('[Weekly Summary] Scheduled send failed:', error)
  }
  const { data: profiles, error } = await supabase.from('profiles').select('*')
    .eq('role', 'mci_user').not('phone_e164', 'is', null).not('household_id', 'is', null)
  if (error) return NextResponse.json({ error: 'Could not load profiles.' }, { status: 503 })
  let sent = 0
  for (const profile of profiles ?? []) {
    if (getLocalHour(profile) !== getScheduledSummaryHour(profile)) continue
    const range = getUtcRangeForLocalDay(new Date(), profile.timezone)
    const { data: already } = await supabase.from('reminder_logs').select('id')
      .eq('profile_id', profile.id).eq('type', 'daily_summary')
      .gte('sent_at', range.start).lt('sent_at', range.end).limit(1).maybeSingle()
    if (already) continue
    const result = await sendPersonalDailySummary(profile.household_id, profile)
    if ('sid' in result && result.sid) sent++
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
    .eq('household_id', householdId).eq('logged_by', profile.id)
    .gte('occurred_at', todayRange.start)
    .lt('occurred_at', todayRange.end)
    .order('occurred_at', { ascending: true })
    .limit(20)
  const tomorrowKey = addDaysToKey(todayKey, 1)
  const { data: tomorrowItems } = await supabase.from('planned_activities')
    .select('label,note,expected_time')
    .eq('household_id', householdId).eq('assigned_to', profile.id)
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
  const result = await sendParticipantText(profile.id, profile.phone_e164, body)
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
