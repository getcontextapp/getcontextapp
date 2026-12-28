'use client'

import type { ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { BottomNav, Control, type Action } from '@/components/today/primitives'

const destinations = { Today: '/mci-user', Add: '/mci-user/add', Find: '/mci-user/find', Help: '/mci-user/help' } as const

export function ParticipantNav() {
  const path = usePathname() ?? destinations.Today
  const active = path.startsWith(destinations.Add) ? 'Add' : path.startsWith(destinations.Help) || path === '/mci-user/calm' ? 'Help'
    : path === destinations.Today || path.startsWith('/mci-user/appointments') || path.startsWith('/mci-user/move')
      || path.startsWith('/mci-user/recap') || path.startsWith('/mci-user/offline') ? 'Today' : 'Find'
  return <BottomNav active={active} destinations={destinations} />
}

export function Open({ href, label = 'Open', name, height }: { href: string; label?: ReactNode; name?: string; height?: Action['height'] }) {
  const router = useRouter()
  return <Control label={label} name={name} height={height} wrap onClick={() => { if (href.startsWith('mailto:')) window.location.assign(href); else router.push(href) }} />
}
