'use client'

import { useId, type ReactNode } from 'react'
import designTokens from '../../../docs/handoff/design-tokens.json'
import { bodyFont, detail, outline } from './component-styles'

const { color, radius, space, type } = designTokens
const displayFont = `${type.display.family}, ${type.display.fallback}`

export function Card({ id, title, right, description, hint, children }: {
  id?: string; title: string; right?: ReactNode; description?: string; hint?: string; children: ReactNode
}) {
  const label = useId()
  return <section id={id} tabIndex={id ? -1 : undefined} aria-labelledby={label} style={{
    fontFamily: bodyFont, backgroundColor: color.surface.card.value, border: outline,
    borderRadius: radius.card, color: color.text.ink.value,
  }}>
    <header style={{ padding: space.cardPadding }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: space.gap.default }}>
        <h2 id={label} style={{ margin: '0', fontFamily: displayFont, fontSize: type.scale.screen.size,
          lineHeight: type.scale.screen.lineHeight, fontWeight: type.scale.screen.weight }}>{title}</h2>
        {right && <span style={{ color: color.text.muted.value, fontSize: type.scale.rowTitle.size }}>{right}</span>}
      </div>
      {description && <p style={{ ...detail, marginBlockStart: space.gap.default }}>{description}</p>}
    </header>
    {children}
    {hint && <p style={{ ...detail, padding: space.cardPadding }}>{hint}</p>}
  </section>
}
