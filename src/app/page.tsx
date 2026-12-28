import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { linkSavedPhoneToAuth } from '@/lib/auth-phone'
import { LandingPage } from '@/components/site/LandingPage'

export const metadata: Metadata = {
  title: 'Context',
  description: 'Context holds your day and tells it back to you at the right time. Built for people living with memory changes, and the people who help them.',
  icons: { icon: '/img/icon.png', apple: '/img/icon.png' },
  openGraph: { title: 'Context', description: 'A place to put your day so that less of it has to be held in your head.',
    images: '/img/share.jpg', type: 'website' },
  twitter: { card: 'summary_large_image' },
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
