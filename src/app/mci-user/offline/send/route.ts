import { NextRequest, NextResponse } from 'next/server'
import { POST as markAppointment } from '@/app/api/calendar/mark/route'
import { PATCH as markTask } from '@/app/api/planned-activities/route'
import { participant } from '../../participant-data'

export async function POST(request: NextRequest) {
  const { supabase, profile } = await participant()
  const change = await request.json().catch(() => null)
  if (!change || change.profileId !== profile.id || typeof change.id !== 'string') {
    return NextResponse.json({ error: 'Sign in to the account that made this change.' }, { status: 403 })
  }

  function forward(method: 'POST' | 'PATCH', body: object) {
    return new NextRequest(request.url, { method, headers: request.headers, body: JSON.stringify(body) })
  }

  if (change.kind === 'appointment' && [null, 'attended', 'did_not_attend'].includes(change.mark)) {
    const { data, error } = await supabase.from('calendar_event_marks').select('marked_at')
      .eq('calendar_event_id', change.id).eq('profile_id', profile.id).maybeSingle()
    if (error) return NextResponse.json({ error: 'Could not check the appointment.' }, { status: 500 })
    if ((data?.marked_at ?? null) !== change.revision) return NextResponse.json({ error: 'This answer changed.' }, { status: 409 })
    return markAppointment(forward('POST', { event_id: change.id, mark_state: change.mark }))
  }
  if (change.kind === 'task' && ['confirm', 'not_now', 'reopen', 'in_progress', 'stop_in_progress'].includes(change.action)) {
    const { data, error } = await supabase.from('planned_activities').select('updated_at')
      .eq('id', change.id).eq('assigned_to', profile.id).eq('household_id', profile.household_id).maybeSingle()
    if (error) return NextResponse.json({ error: 'Could not check the task.' }, { status: 500 })
    if (!data || data.updated_at !== change.revision) return NextResponse.json({ error: 'This task changed.' }, { status: 409 })
    return markTask(forward('PATCH', { id: change.id, action: change.action }))
  }
  return NextResponse.json({ error: 'Choose a valid mark.' }, { status: 400 })
}
