import { NextResponse } from 'next/server'
import { createServerClient, createServiceClient } from '@/lib/supabase-server'
import { effectiveTier, reserveUsage, usagePeriod, type Entitlement, type UsageFeature } from '@/lib/entitlements'

async function account() {
  const db = await createServerClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return null
  const { data: profile } = await db.from('profiles').select('id,role,timezone')
    .eq('user_id', user.id).maybeSingle()
  if (!profile || profile.role !== 'mci_user') return null
  return { db, profile }
}

export async function GET() {
  const owner = await account()
  if (!owner) return NextResponse.json({ error: 'Sign in to see your plan.' }, { status: 401 })
  const { data: row, error } = await owner.db.from('account_entitlement').select('*')
    .eq('account_id', owner.profile.id).single()
  if (error || !row) return NextResponse.json({ error: 'Your plan is unavailable.' }, { status: 503 })
  const entitlement = row as Entitlement
  const features: UsageFeature[] = ['texts', 'spoken', 'photos']
  const { data: usage, error: usageError } = await owner.db.from('account_usage')
    .select('feature,period_start,used').eq('account_id', owner.profile.id)
    .in('period_start', [...new Set(features.map(f => usagePeriod(f, owner.profile.timezone)))])
  if (usageError) return NextResponse.json({ error: 'Your usage is unavailable.' }, { status: 503 })
  return NextResponse.json({
    entitlement: { ...entitlement, effective_tier: effectiveTier(entitlement) },
    usage: Object.fromEntries(features.map(f => [f,
      usage?.find(u => u.feature === f && u.period_start === usagePeriod(f, owner.profile.timezone))?.used ?? 0])),
    timezone: owner.profile.timezone,
  }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  const owner = await account()
  if (!owner) return NextResponse.json({ error: 'Sign in to choose your plan.' }, { status: 401 })
  const body = await request.json().catch(() => null)
  if (body?.action === 'start_browser_speech') {
    try {
      if (await reserveUsage(owner.profile.id, 'spoken')) return NextResponse.json({ ok: true })
      return NextResponse.json({ limit: 'spoken' }, { status: 429 })
    } catch {
      return NextResponse.json({ error: 'Context could not check your plan.' }, { status: 503 })
    }
  }
  if (body?.action !== 'trial' && body?.action !== 'free') {
    return NextResponse.json({ error: 'Choose a plan.' }, { status: 400 })
  }
  const service = createServiceClient()
  if (body.action === 'trial') {
    const { data, error } = await service.rpc('start_solo_trial', { p_account: owner.profile.id })
    if (error) {
      console.error('[Plan] Could not start solo trial.', { code: error.code })
      return NextResponse.json({
        error: 'Context could not start your trial. You can try again or stay on free.',
      }, { status: 503 })
    }
    if (!data) {
      const { data: row } = await owner.db.from('account_entitlement').select('*')
        .eq('account_id', owner.profile.id).maybeSingle()
      if (row?.status !== 'trialing' || effectiveTier(row as Entitlement) !== 'plus') {
        return NextResponse.json({ error: 'This account cannot start another trial.' }, { status: 409 })
      }
    }
  } else {
    const { data, error } = await service.from('account_entitlement').select('*')
      .eq('account_id', owner.profile.id).single()
    // Free onboarding already works without billing. A missing entitlement table
    // cannot activate a trial or change a plan, but does not have to block entry.
    if (error && ['42P01', 'PGRST205'].includes(error.code)) return NextResponse.json({ ok: true })
    if (error) return NextResponse.json({ error: 'Context could not check your plan. Please try again.' }, { status: 503 })
    if (effectiveTier(data as Entitlement) !== 'free') {
      return NextResponse.json({ error: 'Change your current plan in Your plan.' }, { status: 409 })
    }
  }
  return NextResponse.json({ ok: true })
}
