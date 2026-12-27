import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { getLocalDateKey } from '@/lib/dates'
import { OnboardingFrame } from '@/components/onboarding/OnboardingFrame'
import { FirstCapture } from './FirstCapture'

export default async function FirstPlanPage() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role,household_id,timezone').eq('user_id', user.id).maybeSingle()
  if (!profile || profile.role !== 'mci_user' || !profile.household_id) redirect('/')

  return <OnboardingFrame title="Put one thing in"
    description="Use your own words. Context will show you what it understood before anything is saved.">
    <FirstCapture plannedFor={getLocalDateKey(new Date(), profile.timezone)} />
  </OnboardingFrame>
}
