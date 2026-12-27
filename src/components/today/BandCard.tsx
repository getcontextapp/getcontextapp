'use client'

import type { ReactNode } from 'react'
import designTokens from '../../../docs/handoff/design-tokens.json'
import type { BandTone } from './Band'

export function BandCard({ tone, id, children }: { tone: BandTone; id?: string; children: ReactNode }) {
  const colors = designTokens.color.section[tone]
  return <div id={id} style={{ minWidth: '0', backgroundColor: designTokens.color.surface.card.value, border: `${designTokens.nav.borderWidth}px solid ${colors.border}`, borderRadius: designTokens.radius.bandRow }}>
    {children}
  </div>
}
