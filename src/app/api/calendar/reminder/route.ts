import { NextRequest, NextResponse } from 'next/server'
import { getCalendarDashboardData, resolveCalendarOwnerProfile } from '@/lib/calendar-sync'
import { createServerClient } from '@/lib/supabase-server'

const ALLOWED_OFFSETS = new Set([15, 30, 60, 120, 1440])

export async function POST(request: NextRequest) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single()
  if (!profile?.household_id) return NextResponse.json({ error: 'Household setup is needed first.' }, { status: 403 })

  const body = await request.json().catch(() => ({})) as { owner_profile_id?: string; event_id?: string; offset_minutes?: number }
  if (!body.event_id || !ALLOWED_OFFSETS.has(Number(body.offset_minutes))) {
    return NextResponse.json({ error: 'Choose a reminder time.' }, { status: 400 })
  }

  const ownerProfile = await resolveCalendarOwnerProfile(supabase, profile, body.owner_profile_id, true)
  if (!ownerProfile?.household_id || ownerProfile.household_id !== profile.household_id) {
    return NextResponse.json({ error: 'Calendar management is not enabled for this care partner.' }, { status: 403 })
  }

  const { data: event } = await supabase.from('calendar_events')
    .select('id,household_id,owner_profile_id,starts_at,status,hidden_at')
    .eq('id', body.event_id)
    .eq('household_id', ownerProfile.household_id)
    .eq('owner_profile_id', ownerProfile.id)
    .eq('status', 'confirmed')
    .maybeSingle()
  if (!event || event.hidden_at) return NextResponse.json({ error: 'Calendar event not found.' }, { status: 404 })

  const offsetMinutes = Number(body.offset_minutes)
  const followUpAt = new Date(Date.parse(event.starts_at) - offsetMinutes * 60_000).toISOString()
  const { error } = await supabase.from('calendar_events').update({
    reminder_offset_minutes: offsetMinutes,
    updated_at: new Date().toISOString(),
  }).eq('id', event.id).eq('owner_profile_id', ownerProfile.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ calendar: await getCalendarDashboardData(supabase, ownerProfile), follow_up_at: followUpAt, reminder_offset_minutes: offsetMinutes })
}
