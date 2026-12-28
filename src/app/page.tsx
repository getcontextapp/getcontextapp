import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { linkSavedPhoneToAuth } from '@/lib/auth-phone'
import { LandingPage } from '@/components/site/LandingPage'

export const metadata: Metadata = {
  title: 'Context — Stay on top of your day',
  description:
    "Context helps you remember what matters, know what's next, and find your way back when you lose your place.",
}

export default async function RootPage() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return <LandingPage />

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, household_id, phone_e164')
    .eq('user_id', user.id)
    .single()

  if (!profile) redirect('/onboarding')

  await linkSavedPhoneToAuth(user.id, user.phone, profile.phone_e164)

  if (!profile.household_id) redirect('/onboarding/household')
  if (profile.role === 'care_partner') redirect('/care-partner')
  redirect('/mci-user')
}
