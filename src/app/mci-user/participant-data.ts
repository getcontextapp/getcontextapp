import 'server-only'

import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { participantTimeZone } from '@/lib/request-time-zone'
import { getLocalDateKey, getUtcRangeForLocalDateKey } from '@/lib/dates'
import { getCalendarRangeData } from '@/lib/calendar-sync'
import { taskDateInZone } from '@/lib/today-view'
import { addDays } from '@/lib/unified-calendar'
import { buildUnifiedCalendarItems } from '@/lib/unified-calendar'
import type { CalendarEvent, PlannedActivity, Reflection } from '@/types'

export async function participant() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: storedProfile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single()
  if (!storedProfile?.household_id || storedProfile.role !== 'mci_user') redirect('/')
  const profile = { ...storedProfile, timezone: await participantTimeZone(storedProfile.timezone) }
  return { supabase, profile, user, today: getLocalDateKey(new Date(), profile.timezone) }
}

export async function dayData({ supabase, profile, user }: Awaited<ReturnType<typeof participant>>, date: string) {
  const range = getUtcRangeForLocalDateKey(date, profile.timezone)
  const [calendar, plans, reflection] = await Promise.all([
    getCalendarRangeData(supabase, profile, range.start, range.end, 1, false),
    supabase.from('planned_activities').select('*').eq('household_id', profile.household_id)
      .eq('assigned_to', profile.id).gte('planned_for', addDays(date, -2)).lte('planned_for', addDays(date, 2)).in('status', ['planned', 'not_now', 'confirmed']),
    supabase.from('reflections').select('*').eq('user_id', user.id).eq('reflection_date', date).maybeSingle<Reflection>(),
  ])
  const events = calendar.events as CalendarEvent[]
  const dayPlans = ((plans.data ?? []) as PlannedActivity[]).filter(plan => taskDateInZone(plan, profile.timezone) === date)
  return {
    events, plans: dayPlans, reflection: reflection.data,
    items: buildUnifiedCalendarItems({ events, plans: dayPlans, linkedPlanIds: calendar.linkedPlanIds, timeZone: profile.timezone })
      .filter(item => item.dateKey === date),
    incomplete: Boolean(plans.error || reflection.error),
  }
}

export async function careContact({ supabase, profile }: Awaited<ReturnType<typeof participant>>) {
  const { data } = await supabase.from('profiles').select('display_name,phone_e164')
    .eq('household_id', profile.household_id).eq('role', 'care_partner').limit(1).maybeSingle()
  return data ? { name: data.display_name, phone: data.phone_e164 } : null
}
