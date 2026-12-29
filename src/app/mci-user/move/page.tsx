import { participantTimeZone } from '@/lib/request-time-zone'
import { notFound, redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { getLocalDateKey } from '@/lib/dates'
import { MoveScreen } from '@/components/daily-loop/MoveScreen'

export default async function MovePage({ searchParams }: { searchParams: Promise<{ task?: string; event?: string }> }) {
  const { task, event } = await searchParams
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('id,role,household_id,timezone').eq('user_id', user.id).maybeSingle()
  if (profile?.role !== 'mci_user') redirect('/')
  if (typeof event === 'string' && !task) {
    const { data } = await supabase.from('calendar_events').select('id,title,reminder_offset_minutes')
      .eq('id', event).eq('owner_profile_id', profile.id).eq('household_id', profile.household_id)
      .eq('status', 'confirmed').is('hidden_at', null).maybeSingle()
    if (!data) notFound()
    return <MoveScreen event={data} />
  }
  if (typeof task !== 'string' || event) notFound()
  const { data } = await supabase.from('planned_activities')
    .select('id,label,note,planned_for,expected_period,expected_time,reminder_window_start,reminder_window_end')
    .eq('id', task).eq('household_id', profile.household_id).eq('assigned_to', profile.id)
    .in('status', ['planned', 'not_now']).maybeSingle()
  if (!data) notFound()
  return <MoveScreen task={data} today={getLocalDateKey(new Date(), await participantTimeZone(profile.timezone))} />
}
