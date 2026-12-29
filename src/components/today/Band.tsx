'use client'

import { useId, type ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

export type BandTone = 'progress' | 'attention' | 'upcoming' | 'later' | 'completed'

export function Band({ label, note, children }: { tone: BandTone; label: string; count?: string; note?: string; children: ReactNode }) {
  const id = useId()
  const style = tokens.color.section.label
  return <section aria-labelledby={id} style={{ display: 'contents' }}>
    <h2 id={id} style={{ gridColumn: 4, padding: style.padding, margin: 0, fontSize: style.size, fontWeight: style.weight, color: style.color }}>
      {label}
    </h2>
    {note && <p style={{ gridColumn: 4, paddingInlineStart: tokens.space.gap.loose, color: style.color }}>{note}</p>}
    {children}
  </section>
}
