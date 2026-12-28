'use client'

import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'
import type { BandTone } from './Band'

export function EmptyBand({ children }: { tone: BandTone; children: ReactNode }) {
  return <p style={{ gridColumn: 4, paddingInlineStart: tokens.space.gap.loose,
    color: tokens.color.text.muted.value }}>{children}</p>
}
