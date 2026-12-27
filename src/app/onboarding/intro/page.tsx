import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { OnboardingFrame } from '@/components/onboarding/OnboardingFrame'
import { IntroContinue } from './IntroContinue'

export default async function IntroPage() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role,household_id').eq('user_id', user.id).maybeSingle()
  if (!profile || profile.role !== 'mci_user' || !profile.household_id) redirect('/')

  return <OnboardingFrame title="Context holds your day"
    description="Tell Context something you want to remember. You can check it before it is saved.">
    <ul className="list-disc ps-5">
      <li>Your plans stay available even when the day ends.</li>
      <li>Context asks before it marks or saves anything for you.</li>
      <li>You choose what someone else can see.</li>
    </ul>
    <IntroContinue />
  </OnboardingFrame>
}
