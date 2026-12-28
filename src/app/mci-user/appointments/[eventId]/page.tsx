import { participantTimeZone } from '@/lib/request-time-zone'
import { notFound, redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { AppointmentScreen } from '@/components/daily-loop/AppointmentScreen'
import type { CalendarEvent } from '@/types'

export default async function AppointmentPage({ params, searchParams }: { params: Promise<{ eventId: string }>; searchParams: Promise<{ change?: string }> }) {
  const [{ eventId }, { change }] = await Promise.all([params, searchParams])
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('id,role,household_id,timezone').eq('user_id', user.id).maybeSingle()
  if (profile?.role !== 'mci_user') redirect('/')
  const { data: event } = await supabase.from('calendar_events').select('*')
    .eq('id', eventId).eq('household_id', profile.household_id).eq('owner_profile_id', profile.id)
    .eq('status', 'confirmed').is('hidden_at', null).maybeSingle<CalendarEvent>()
  if (!event) notFound()
  const { data: mark } = await supabase.from('calendar_event_marks').select('mark_state,marked_at')
    .eq('calendar_event_id', eventId).eq('profile_id', profile.id).maybeSingle()
  const marked = mark?.mark_state === 'attended' || mark?.mark_state === 'did_not_attend'
  // Capture the server request time for a consistent initial render.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now()
  return <AppointmentScreen event={marked ? { ...event, ...mark } : event} timeZone={await participantTimeZone(profile.timezone)} now={now} changingAppointment={change === '1'} />
}
