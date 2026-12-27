'use client'

import type { ReactNode } from 'react'
import designTokens from '../../../docs/handoff/design-tokens.json'
import { BandCard } from './BandCard'
import type { BandTone } from './Band'

const { color, space, type } = designTokens

export function EmptyBand({ tone, children }: { tone: BandTone; children: ReactNode }) {
  return <BandCard tone={tone}><div style={{ padding: space.rowGap, fontSize: type.scale.bodyText.size, lineHeight: type.scale.bodyText.lineHeight, color: color.text.muted.value }}>{children}</div></BandCard>
}
