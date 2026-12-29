import { createServiceClient } from '@/lib/supabase-server'

export type UsageFeature = 'texts' | 'spoken' | 'photos'
export type Entitlement = {
  account_id: string
  category: 'solo' | 'dyad'
  tier: 'free' | 'plus' | 'together'
  billing: 'none' | 'monthly' | 'yearly'
  payer: 'participant' | 'care_partner' | null
  status: 'active' | 'trialing' | 'lapsed'
  trial_ends_at: string | null
  trial_started_at: string | null
}

export function effectiveTier(entitlement: Entitlement, now = Date.now()): Entitlement['tier'] {
  if (entitlement.status === 'lapsed' || (entitlement.status === 'trialing'
    && (!entitlement.trial_ends_at || Date.parse(entitlement.trial_ends_at) <= now))) return 'free'
  return entitlement.tier
}

export function usagePeriod(feature: UsageFeature, timezone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now)
  const part = (name: string) => parts.find(p => p.type === name)?.value ?? ''
  return `${part('year')}-${part('month')}-${feature === 'photos' ? '01' : part('day')}`
}

// Call only after authenticating the request and resolving the participant.
export async function reserveUsage(accountId: string, feature: UsageFeature) {
  const { data, error } = await createServiceClient().rpc('reserve_account_usage', {
    p_account: accountId, p_feature: feature,
  })
  if (error) throw new Error('Could not check the plan limit.')
  return typeof data === 'string' ? data : null
}

export async function releaseUsage(accountId: string, feature: UsageFeature, period: string) {
  try {
    const { error } = await createServiceClient().rpc('release_account_usage', {
      p_account: accountId, p_feature: feature, p_period: period,
    })
    if (error) console.error('[Entitlements] Could not release a usage reservation.')
  } catch {
    console.error('[Entitlements] Could not release a usage reservation.')
  }
}

export async function participantIdForUser(userId: string) {
  const { data, error } = await createServiceClient().from('profiles')
    .select('id').eq('user_id', userId).eq('role', 'mci_user').maybeSingle()
  if (error || !data) throw new Error('Participant account not found.')
  return data.id as string
}
