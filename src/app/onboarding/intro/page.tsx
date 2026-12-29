import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { FlatGroup } from '@/components/participant/FlatList'
import { inset } from '@/components/daily-loop/frame-style'
import { OnboardingFrame } from '@/components/onboarding/OnboardingFrame'
import { IntroContinue } from './IntroContinue'

export default async function IntroPage() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role,household_id').eq('user_id', user.id).maybeSingle()
  if (!profile || profile.role !== 'mci_user' || !profile.household_id) redirect('/')

  return <OnboardingFrame title="Context holds your day"
    description="You tell it things. It tells them back to you at the right time. That is the whole of it.">
    <FlatGroup title="Three things to know"><div style={inset}>
      <p>Your plans stay available even when the day ends.</p>
      <p>Context asks before it marks or saves anything for you.</p>
      <p>You can check what Context understood before you save it.</p>
    </div></FlatGroup>
    <IntroContinue />
  </OnboardingFrame>
}
