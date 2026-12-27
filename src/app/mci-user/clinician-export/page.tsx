import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { OnboardingFrame } from '@/components/onboarding/OnboardingFrame'
import { ClinicianMarkList, type ClinicianMark } from '@/components/today/ClinicianMarkList'
import { PrintRecord } from './PrintRecord'

export default async function ClinicianExport() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/mci-user/clinician-export')
  const { data: owner } = await supabase.from('profiles').select('id,role,household_id,timezone')
    .eq('user_id', user.id).maybeSingle()
  if (!owner?.household_id || owner.role !== 'mci_user') redirect('/')

  const end = new Date()
  const start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const [appointments, tasks] = await Promise.all([
    supabase.from('calendar_event_marks').select('id,mark_state,marked_at,marked_by,marked_by_name')
      .eq('profile_id', owner.id).eq('household_id', owner.household_id)
      .gte('marked_at', start).lte('marked_at', end.toISOString())
      .in('mark_state', ['attended', 'did_not_attend', 'cleared']).order('marked_at', { ascending: false }),
    supabase.from('planned_activities').select('id,mark_state,status,status_changed_at,status_changed_by,status_changed_by_name,confirmed_at,marked_at')
      .eq('household_id', owner.household_id).or(`assigned_to.eq.${owner.id},assigned_to.is.null`)
      .or(`status_changed_at.gte.${start},marked_at.gte.${start},confirmed_at.gte.${start}`)
      .or('mark_state.in.(done,in_progress,deferred),status.eq.confirmed'),
  ])
  const failed = appointments.error || tasks.error
  const marks: ClinicianMark[] = failed ? [] : [
    ...(appointments.data ?? []).map(mark => ({
      id: `appointment-${mark.id}`, at: mark.marked_at,
      outcome: mark.mark_state === 'cleared' ? 'Appointment answer withdrawn'
        : mark.mark_state === 'attended' ? 'Appointment marked attended' : 'Appointment marked not attended',
      author: { id: mark.marked_by, name: mark.marked_by_name },
    })),
    ...(tasks.data ?? []).flatMap(mark => {
      const at = mark.status_changed_at ?? mark.marked_at ?? mark.confirmed_at
      if (!at || Date.parse(at) < Date.parse(start) || Date.parse(at) > end.getTime()) return []
      const outcome = mark.mark_state === 'in_progress' ? 'Task marked in progress'
        : mark.mark_state === 'deferred' ? 'Task set aside' : 'Task marked done'
      return [{ id: `task-${mark.id}`, at, outcome, author: { id: mark.status_changed_by, name: mark.status_changed_by_name } }]
    }),
  ].sort((left, right) => Date.parse(right.at) - Date.parse(left.at))

  return <OnboardingFrame title="Your file"
    description="Marks from the past 30 days. You choose whether to print this record and hand it to your doctor.">
    {failed ? <p role="alert">Context could not load your marks. Please try again.</p> : <>
      <ClinicianMarkList marks={marks} timeZone={owner.timezone ?? 'UTC'} />
      <PrintRecord />
    </>}
  </OnboardingFrame>
}
