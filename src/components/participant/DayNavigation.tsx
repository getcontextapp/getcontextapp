'use client'

import { useRouter } from 'next/navigation'
import { ActionPair } from '@/components/today/primitives'

export function DayNavigation({ previous, next }: { previous: string; next: string }) {
  const router = useRouter()
  return <ActionPair primary={{ label: 'Previous day', variant: 'secondary', onClick: () => router.push(`/mci-user/day?date=${previous}`) }}
    secondary={{ label: 'Next day', onClick: () => router.push(`/mci-user/day?date=${next}`) }} />
}
