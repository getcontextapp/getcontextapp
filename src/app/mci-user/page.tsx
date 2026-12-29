import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { participantTimeZone } from '@/lib/request-time-zone'
import { getLocalDateKey, getUtcRangeForLocalDay } from '@/lib/dates'
import { linkSavedPhoneToAuth } from '@/lib/auth-phone'
import { getHouseholdMembers } from '@/lib/household-links'
import { ensureRepeatOccurrencesForDate } from '@/lib/task-scheduling-server'
import { getCalendarDashboardData } from '@/lib/calendar-sync'
import { addDaysToKey } from '@/lib/task-scheduling'
import MCIUserClient from './MCIUserClient'

function dashboardSource(value: string | string[] | undefined) {
  const source = Array.isArray(value) ? value[0] : value
  return source === 'sms_link' || source === 'home_screen' ? source : 'direct'
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null
}

export default async function MCIUserPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  if (params?.settings === '1') redirect('/mci-user/settings')
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: storedProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (!storedProfile || storedProfile.role !== 'mci_user') redirect('/')
  const profile = { ...storedProfile, timezone: await participantTimeZone(storedProfile.timezone) }

  await linkSavedPhoneToAuth(user.id, user.phone, profile.phone_e164)

  // Fetch today's activities
  const now = new Date()
  const todayRange = getUtcRangeForLocalDay(now, profile.timezone)
  const todayKey = getLocalDateKey(now, profile.timezone)
  await ensureRepeatOccurrencesForDate(supabase, profile.household_id, todayKey)

  const { data: activities } = await supabase
    .from('activity_logs')
    .select('*')
    .eq('household_id', profile.household_id)
    .gte('occurred_at', todayRange.start)
    .lt('occurred_at', todayRange.end)
    .order('occurred_at', { ascending: false })
    .limit(20)

  const { data: plannedActivities } = await supabase
    .from('planned_activities')
    .select('*')
    .eq('household_id', profile.household_id)
    .gte('planned_for', addDaysToKey(todayKey, -2))
    .lte('planned_for', addDaysToKey(todayKey, 2))
    .in('status', ['planned', 'not_now', 'confirmed'])
    .order('created_at', { ascending: true })

  const { data: timelineEvents } = await supabase
    .from('timeline_events')
    .select('*')
    .eq('household_id', profile.household_id)
    .gte('created_at', todayRange.start)
    .lt('created_at', todayRange.end)
    .order('created_at', { ascending: false })
    .limit(20)

  const members = await getHouseholdMembers(supabase, profile.household_id, profile.id)
  const carePartner = members.carePartners.find(member => member.phone_e164) ?? members.carePartners[0] ?? null
  // Keep navigation fast: the calendar page performs a non-blocking refresh
  // after it renders, while the home page uses the latest cached events.
  const calendar = await getCalendarDashboardData(supabase, profile, 70, false)
  return (
    <MCIUserClient
      profile={profile}
      renderedAt={now.getTime()}
      initialActivities={activities ?? []}
      initialPlannedActivities={plannedActivities ?? []}
      initialTimelineEvents={timelineEvents ?? []}
      carePartner={carePartner}
      calendar={calendar}
      dashboardSource={dashboardSource(params?.source)}
      initialNotificationTaskId={firstParam(params?.notificationTask)}
      initialNotificationEventId={firstParam(params?.notificationEvent)}
      initialNotificationCalendarEventId={firstParam(params?.notificationCalendarEvent)}
      showSyncStatus={params?.sync === '1'}
    />
  )
}
