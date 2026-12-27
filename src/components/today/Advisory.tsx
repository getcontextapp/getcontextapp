'use client'

import type { ReactNode } from 'react'
import designTokens from '../../../docs/handoff/design-tokens.json'
import { bodyFont, detail } from './component-styles'

const { color, radius, space } = designTokens

export function Advisory({ tone = 'info', message, limit, actions }: {
  tone?: 'info' | 'conflict'; message: string; limit: string; actions?: ReactNode
}) {
  const ink = tone === 'info' ? color.affirm.greenInk.value : color.caution.clayInk.value
  return <aside aria-label={tone === 'info' ? 'Information' : 'Conflict'} style={{
    fontFamily: bodyFont, backgroundColor: tone === 'info' ? color.affirm.greenSoft.value : color.caution.claySoft.value,
    padding: space.rowGap, borderRadius: radius.bandRow, color: ink,
  }}>
    <p style={{ ...detail, color: ink, marginBlockStart: '0' }}><span aria-hidden="true">{tone === 'info' ? 'ⓘ ' : '◇ '}</span>{message} {limit}</p>
    {actions}
  </aside>
}
