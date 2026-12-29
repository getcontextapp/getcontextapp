'use client'

import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'
import type { BandTone } from './Band'

export function BandCard({ id, answered = false, children }: { tone: BandTone; id?: string; answered?: boolean; children: ReactNode }) {
  const { gutter, time, rail } = tokens.layout.dayGrid.columns
  return <div id={id} style={id || answered ? { display: 'grid', gridColumn: '1 / -1',
    gridTemplateColumns: 'subgrid', minWidth: 0, position: 'relative' } : { display: 'contents' }} data-answered={answered || undefined}>
    {answered && <span aria-hidden="true" data-answered-rail="" style={{
      position: 'absolute', insetBlock: 0, insetInlineStart: gutter + time.width,
      inlineSize: rail.width, background: tokens.color.line.border.value,
    }} />}
    {children}
  </div>
}
