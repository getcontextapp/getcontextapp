'use client'

import { useRouter } from 'next/navigation'
import { ActionPair } from '@/components/today/primitives'

export function AcceptInvite({ code, signedIn }: { code: string; signedIn: boolean }) {
  const router = useRouter()
  const next = `/onboarding/household?setup=care-partner&code=${encodeURIComponent(code)}`
  return <ActionPair primary={{ label: 'Yes, I will help', wrap: true,
    onClick: () => router.push(signedIn ? next : `/auth/login?next=${encodeURIComponent(next)}`) }}
    secondary={{ label: 'No thanks', onClick: () => router.push('/') }} />
}
