import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { PlanLadder } from '@/components/onboarding/PlanLadder'

export default async function PlanPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const query = await searchParams
  const db = await createServerClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await db.from('profiles').select('id,role,household_id')
    .eq('user_id', user.id).maybeSingle()
  if (!profile) redirect('/onboarding')
  if (profile.role !== 'mci_user') redirect('/')
  if (!profile.household_id) redirect('/onboarding/household?setup=solo')
  const { data: entitlement } = await db.from('account_entitlement')
    .select('category,trial_started_at').eq('account_id', profile.id).single()
  return <PlanLadder together={entitlement?.category === 'dyad'} fromSettings={query.from === 'settings'}
    trialAvailable={!entitlement?.trial_started_at} />
}
