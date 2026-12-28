import type { CSSProperties, ReactNode } from 'react'
import { DeviceTimeZone } from '@/components/participant/DeviceTimeZone'
import { ParticipantNav } from '@/components/participant/Navigation'
import tokens from '../../../docs/handoff/design-tokens.json'

export default function ParticipantLayout({ children }: { children: ReactNode }) {
  // Reserve the navigation's target height plus its top border and device inset.
  const clearance = `calc(${tokens.nav.height + 1}px + env(safe-area-inset-bottom, 0px))`
  return <div style={{ '--participant-nav-clearance': clearance,
    paddingBlockEnd: 'var(--participant-nav-clearance)' } as CSSProperties}>
    <DeviceTimeZone>{children}</DeviceTimeZone>
    <ParticipantNav />
  </div>
}
