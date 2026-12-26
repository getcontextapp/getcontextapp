import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'
import { getCalendarDashboardData, resolveCalendarOwnerProfile } from '@/lib/calendar-sync'

export async function POST(request: NextRequest) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single()
  if (!profile?.household_id) return NextResponse.json({ error: 'Household setup is needed first.' }, { status: 403 })

  const body = await request.json().catch(() => ({})) as { owner_profile_id?: string; event_id?: string; mark_state?: 'attended' | 'did_not_attend' | 'deferred' | null }
  if (!body.event_id || body.mark_state === undefined) return NextResponse.json({ error: 'Choose an appointment response.' }, { status: 400 })

  const ownerProfile = await resolveCalendarOwnerProfile(supabase, profile, body.owner_profile_id, true)
  if (!ownerProfile?.household_id || ownerProfile.household_id !== profile.household_id) {
    return NextResponse.json({ error: 'Calendar management is not enabled for this care partner.' }, { status: 403 })
  }

  const { data: event } = await supabase.from('calendar_events')
    .select('id,household_id,owner_profile_id,starts_at')
    .eq('id', body.event_id).eq('household_id', ownerProfile.household_id).eq('owner_profile_id', ownerProfile.id).eq('status', 'confirmed').maybeSingle()
  if (!event) return NextResponse.json({ error: 'Appointment not found.' }, { status: 404 })

  if (body.mark_state === null) {
    const { error } = await supabase.from('calendar_event_marks')
      .delete().eq('calendar_event_id', event.id).eq('profile_id', event.owner_profile_id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    const calendar = await getCalendarDashboardData(supabase, ownerProfile)
    return NextResponse.json({ calendar })
  }

  const followUpAt = null
  const { error } = await supabase.from('calendar_event_marks').upsert({
    household_id: event.household_id,
    calendar_event_id: event.id,
    profile_id: event.owner_profile_id,
    mark_state: body.mark_state,
    marked_at: new Date().toISOString(),
    follow_up_at: followUpAt,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'calendar_event_id,profile_id' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const calendar = await getCalendarDashboardData(supabase, ownerProfile)
  return NextResponse.json({ calendar })
}
