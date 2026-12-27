'use client'

import { useRouter } from 'next/navigation'
import { BottomNav, Control } from '@/components/today/primitives'

const destinations = { Today: '/mci-user', Add: '/mci-user/add', Find: '/mci-user/find', Help: '/mci-user/help' } as const

export function ParticipantNav({ active }: { active: keyof typeof destinations }) {
  return <BottomNav active={active} destinations={destinations} />
}

export function Open({ href, label = 'Open', name }: { href: string; label?: string; name?: string }) {
  const router = useRouter()
  return <Control label={label} name={name} wrap onClick={() => { if (href.startsWith('mailto:')) window.location.assign(href); else router.push(href) }} />
}
