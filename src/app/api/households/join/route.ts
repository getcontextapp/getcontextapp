import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, createServiceClient } from '@/lib/supabase-server'
import { sendOnboardingWelcome } from '@/lib/onboarding-welcome'
import type { Profile } from '@/types'

export async function POST(request: NextRequest) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { join_code, invitation } = await request.json().catch(() => ({}))
  const code = String(join_code ?? '').trim().toUpperCase()

  if (code.length !== 6) {
    return NextResponse.json({ error: 'Enter the 6-character household code.' }, { status: 400 })
  }

  const service = createServiceClient()
  const { data: household } = await service
    .from('households')
    .select('id, join_code')
    .eq('join_code', code)
    .maybeSingle()

  if (!household) {
    return NextResponse.json({ error: 'No household found with that code.' }, { status: 404 })
  }

  const join = service.from('profiles').update({ household_id: household.id }).eq('user_id', user.id)
  const { data: profile, error } = await (invitation === true
    ? join.eq('role', 'care_partner').is('household_id', null)
    : join).select('*').maybeSingle()

  if (invitation === true && !error && !profile) {
    return NextResponse.json({ error: 'Use a care partner account that is not already connected to a household.' }, { status: 409 })
  }

  if (error || !profile) {
    return NextResponse.json({ error: error?.message ?? 'Could not update household.' }, { status: 500 })
  }

  if (profile.role === 'care_partner') {
    await service.from('profiles')
      .update({ care_partner_calendar_management: false })
      .eq('household_id', household.id)
      .eq('role', 'mci_user')
    const { error: modeError } = await service.from('household_feature_flags').upsert({
      household_id: household.id,
      feature_key: 'solo_account',
      enabled: false,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'household_id,feature_key' })
    if (modeError) console.error('[Onboarding] Could not update household account mode:', modeError.message)
  }

  await sendOnboardingWelcome(profile as Profile).catch(welcomeError => {
    console.error('[Onboarding] Welcome SMS failed:', welcomeError)
  })

  return NextResponse.json({ household_id: profile.household_id })
}
