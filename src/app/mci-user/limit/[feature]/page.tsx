import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Frame } from '@/components/daily-loop/Frame'
import { createServerClient } from '@/lib/supabase-server'
import { effectiveTier, usagePeriod, type Entitlement } from '@/lib/entitlements'
import { Open } from '@/components/participant/Navigation'
import { FlatGroup, FlatRow } from '@/components/participant/FlatList'

export default async function LimitPage({ params, searchParams }: { params: Promise<{ feature: string }>; searchParams: Promise<{ kept?: string }> }) {
  const [{ feature }, { kept }] = await Promise.all([params, searchParams])
  if (!['photos', 'spoken', 'texts'].includes(feature)) notFound()
  const db = await createServerClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await db.from('profiles').select('id,timezone,role').eq('user_id', user.id).single()
  if (!profile || profile.role !== 'mci_user') redirect('/')
  const key = feature as 'photos' | 'spoken' | 'texts'
  const { data: usage } = await db.from('account_usage').select('used')
    .eq('account_id', profile.id).eq('feature', key).eq('period_start', usagePeriod(key, profile.timezone)).maybeSingle()
  const { data: entitlement } = await db.from('account_entitlement').select('*').eq('account_id', profile.id).maybeSingle()
  if (!entitlement) return <Frame title="Your plan" back="/mci-user/add"><p>Your plan is unavailable. Please try again.</p></Frame>
  const tier = effectiveTier(entitlement as Entitlement)
  const cap = key === 'texts' ? (tier === 'free' ? 2 : 3) : tier === 'free' ? (key === 'photos' ? 5 : 3) : null
  if (cap === null || !usage || usage.used < cap) redirect('/mci-user/settings/plan')
  const { data: spoken } = await db.from('account_usage').select('used')
    .eq('account_id', profile.id).eq('feature', 'spoken').eq('period_start', usagePeriod('spoken', profile.timezone)).maybeSingle()
  const reset = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', day: 'numeric' })
    .format(new Date(Date.UTC(...nextMonth(profile.timezone))))
  const title = key === 'photos' ? 'Photograph a note' : key === 'spoken' ? 'Speak something in' : 'Text messages'
  const reason = key === 'photos'
    ? `Reading handwriting costs Context money each time, so the free plan has five a month. Yours start again on ${reset}.`
    : 'Yours start again tomorrow.'
  return <Frame title={title} back="/mci-user">
    <h2>{key === 'photos' ? 'That is the fifth photo this month' : key === 'spoken' ? 'That is the third spoken entry today' : `You have used ${cap} text messages today`}</h2>
    <p>{reason}</p>
    <FlatGroup title="You can still">
      <FlatRow title="Type it instead" description="No limit on this, ever" action={<Open href="/mci-user/add" label="Type" />} />
      {key !== 'spoken' && <FlatRow title="Speak it" description={`${Math.max(0, 3 - (spoken?.used ?? 0))} left today`} action={<Open href="/mci-user/add/listening" label="Speak" />} />}
      {key === 'photos' && <FlatRow title="Keep the photo as a note" description="Context will not read it" action={<Open href={kept === '1' ? '/mci-user/settings/photos' : '/mci-user/add/photo'} label="Keep" />} />}
    </FlatGroup>
    <p>{key === 'photos' ? 'Or move to Context Plus for $4.99 a month and photograph as much as you like. Thirty days free, no card to start.'
      : 'Or move to Context Plus for $4.99 a month. Thirty days free, no card to start.'}</p>
    {tier === 'free' && <Link href="/onboarding/plan?from=settings">See Context Plus</Link>}
    <p>Nothing you have already saved is affected by this.</p>
  </Frame>
}

function nextMonth(timezone: string): [number, number, number, number] {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: 'numeric' }).formatToParts(new Date())
  const year = Number(parts.find(p => p.type === 'year')?.value)
  const month = Number(parts.find(p => p.type === 'month')?.value)
  return [year, month, 1, 12]
}
