'use client'

import { useRouter } from 'next/navigation'
import { Control } from '@/components/today/primitives'

export function IntroContinue() {
  const router = useRouter()
  return <Control label="Next" variant="hero" onClick={() => router.push('/onboarding/first')} />
}
