'use client'

import { useId, type ReactNode } from 'react'
import designTokens from '../../../docs/handoff/design-tokens.json'
import { bodyFont, detail } from './component-styles'

const { card, color, radius, space, type } = designTokens
const displayFont = `${type.display.family}, ${type.display.fallback}`

export function Card({ id, title, right, description, hint, children }: {
  id?: string; title: string; right?: ReactNode; description?: string; hint?: string; children: ReactNode
}) {
  const label = useId()
  return <section id={id} tabIndex={id ? -1 : undefined} aria-labelledby={label} style={{
    fontFamily: bodyFont, backgroundColor: color.surface.card.value, border: `${designTokens.nav.borderWidth}px solid ${color.line.border.value}`,
    borderRadius: radius.card, color: color.text.body.value,
  }}>
    <header style={{ padding: space.cardPadding }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: space.buttonGap }}>
        <h2 id={label} style={{ margin: '0', fontFamily: displayFont, fontSize: type.scale.screen.size,
          lineHeight: type.scale.screen.lineHeight, fontWeight: type.scale.screen.weight }}>{title}</h2>
        {right && <span style={{ color: color.text.muted.value, fontSize: type.scale.meta.size }}>{right}</span>}
      </div>
      {description && <p style={{ ...detail, marginBlockStart: card.gapDetail }}>{description}</p>}
    </header>
    {children}
    {hint && <p style={{ ...detail, padding: space.cardPadding }}>{hint}</p>}
  </section>
}
