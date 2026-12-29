import { participantTimeZone } from '@/lib/request-time-zone'
import { NextResponse } from 'next/server'
import { createServerClient, createServiceClient } from '@/lib/supabase-server'
import { doseAnswers, doseWindow, type DoseAnswer } from '@/lib/medication-answers'
import { getLocalDateKey } from '@/lib/dates'

async function currentOwner() {
  const db = await createServerClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return null
  const { data: profile } = await db.from('profiles').select('id,household_id,timezone,role').eq('user_id', user.id).single()
  return profile?.role === 'mci_user' && profile.household_id ? { db, user, profile: { ...profile, timezone: await participantTimeZone(profile.timezone) } } : null
}

export async function GET() {
  const owner = await currentOwner()
  if (!owner) return NextResponse.json({ error: 'Sign in to see your dose answers.' }, { status: 401 })
  const service = createServiceClient()
  const { data: doses, error: doseError } = await owner.db.from('planned_activities').select('id')
    .eq('assigned_to', owner.profile.id).eq('household_id', owner.profile.household_id)
    .eq('category', 'medication').eq('planned_for', getLocalDateKey(new Date(), owner.profile.timezone))
  if (doseError) return NextResponse.json({ error: 'Context could not check your doses.' }, { status: 503 })
  const ids = (doses ?? []).map(dose => dose.id)
  if (!ids.length) return NextResponse.json({ answers: [] })
  const { data, error } = await service.from('medication_answers').select('activity_id,answer,answered_at')
    .eq('owner_user_id', owner.user.id).in('activity_id', ids)
  if (error) return NextResponse.json({ error: 'Context could not check your dose answers.' }, { status: 503 })
  return NextResponse.json({ answers: data }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  const owner = await currentOwner()
  if (!owner) return NextResponse.json({ error: 'Sign in to answer your dose.' }, { status: 401 })
  const input = await request.json().catch(() => null)
  if (typeof input?.id !== 'string' || !doseAnswers.includes(input.answer)) {
    return NextResponse.json({ error: 'Choose a dose answer.' }, { status: 400 })
  }

  const { data: dose, error: doseError } = await owner.db.from('planned_activities')
    .select('id,planned_for,expected_time,reminder_window_start,reminder_window_end,status')
    .eq('id', input.id).eq('assigned_to', owner.profile.id).eq('household_id', owner.profile.household_id)
    .eq('category', 'medication').maybeSingle()
  if (doseError) return NextResponse.json({ error: 'Context could not check this dose.' }, { status: 503 })
  if (!dose) return NextResponse.json({ error: 'Context could not find this dose.' }, { status: 404 })
  const service = createServiceClient()
  const existing = service.from('medication_answers').select('activity_id,answer,answered_at')
    .eq('activity_id', dose.id).eq('owner_user_id', owner.user.id)
  const { data: previous, error: readError } = await existing.maybeSingle()
  if (readError) return NextResponse.json({ error: 'Context could not check this dose answer.' }, { status: 503 })
  if (previous) return NextResponse.json({ answer: previous })

  const now = Date.now()
  const window = doseWindow(dose, owner.profile.timezone)
  if (!['planned', 'not_now'].includes(dose.status) || !window || now < window.start || now >= window.end) {
    return NextResponse.json({ error: 'This dose is outside its answer window.' }, { status: 409 })
  }
  const { data, error } = await service.from('medication_answers')
    .insert({ activity_id: dose.id, owner_user_id: owner.user.id, answer: input.answer as DoseAnswer })
    .select('activity_id,answer,answered_at').single()
  if (error?.code === '23505') {
    const { data: current } = await existing.maybeSingle()
    if (current) return NextResponse.json({ answer: current })
  }
  if (error) return NextResponse.json({ error: 'Context could not save the dose answer.' }, { status: 503 })
  return NextResponse.json({ answer: data })
}
