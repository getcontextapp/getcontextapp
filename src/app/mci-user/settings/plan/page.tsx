import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Frame } from '@/components/daily-loop/Frame'
import { FlatGroup, FlatRow } from '@/components/participant/FlatList'
import { createServerClient } from '@/lib/supabase-server'
import { effectiveTier, usagePeriod, type Entitlement } from '@/lib/entitlements'

export default async function YourPlan() {
  const db = await createServerClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await db.from('profiles').select('id,timezone,role').eq('user_id', user.id).single()
  if (!profile || profile.role !== 'mci_user') redirect('/')
  const { data: row } = await db.from('account_entitlement').select('*').eq('account_id', profile.id).single()
  if (!row) return <Frame title="Your plan" back="/mci-user/settings"><p>Your plan is unavailable. Please try again.</p></Frame>
  const entitlement = row as Entitlement
  const tier = effectiveTier(entitlement)
  const { data: usage, error: usageError } = await db.from('account_usage').select('feature,period_start,used').eq('account_id', profile.id)
    .in('period_start', [usagePeriod('texts', profile.timezone), usagePeriod('photos', profile.timezone)])
  if (usageError) return <Frame title="Your plan" back="/mci-user/settings"><p>Your usage is unavailable. Please try again.</p></Frame>
  const count = (feature: 'texts' | 'spoken' | 'photos') =>
    usage?.find(u => u.feature === feature && u.period_start === usagePeriod(feature, profile.timezone))?.used ?? 0
  return <Frame title="Your plan" back="/mci-user/settings">
    <section><p>You are on</p><h2>{tier === 'free' ? 'Free' : tier === 'plus' ? 'Context Plus' : 'Context Together'}</h2></section>
    <FlatGroup title="Today">
      <FlatRow title="Text messages" description={`${count('texts')} of ${tier === 'free' ? 2 : 3} used`} />
      <FlatRow title="Spoken" description={tier === 'free' ? `${count('spoken')} of 3 used` : `${count('spoken')} used`} />
    </FlatGroup>
    <FlatGroup title="This month">
      <FlatRow title="Photographs read" description={tier === 'free' ? `${count('photos')} of 5 used` : `${count('photos')} used`} />
    </FlatGroup>
    <p>These start again tomorrow, and photographs on the first of the month.</p>
    {tier === 'free' && <Link href="/onboarding/plan?from=settings">See Context Plus</Link>}
    <p>Context never deletes your days because a payment stopped.</p>
  </Frame>
}
