'use client'

import type { ReactNode } from 'react'
import designTokens from '../../../docs/handoff/design-tokens.json'
import { bodyFont, detail } from './component-styles'
import Link from 'next/link'
import { SourceChip, type Source } from './SourceChip'

const { card, color, space, target } = designTokens

export function Row({ title, href, time, timeFixed = false, source, description, property, important, actions }: {
  title: string; href?: string; time: string; timeFixed?: boolean; source?: Source | readonly [Source, Source];
  description?: ReactNode; property?: string; important?: boolean; actions?: ReactNode
}) {
  const timeStyle = timeFixed ? card.type.timeFixed : card.type.timeAny
  const sources = source ? ('kind' in source ? [source] : source) : []
  return <article style={{ fontFamily: bodyFont, padding: card.padding }}>
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.bandHeaderGap }}>
      <span style={{ whiteSpace: 'nowrap', fontSize: timeStyle.size, fontWeight: timeStyle.weight, color: timeStyle.color }}>{time}</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: card.propertyGap }}>
        {sources.map(chip => <SourceChip key={chip.kind} {...chip} />)}
      </div>
    </div>
    <p style={{ marginBlock: `${card.gapTitle}px 0`, fontSize: card.type.title.size, fontWeight: card.type.title.weight,
      letterSpacing: card.type.title.tracking, lineHeight: card.type.title.lineHeight, color: card.type.title.color,
      overflowWrap: 'anywhere' }}>
      {sources.length === 0 && <span className="sr-only">Your own task: </span>}
      {important && <><span aria-hidden="true">★ </span><span className="sr-only">Important: </span></>}{href ? <Link href={href} style={{ display: 'inline-flex', alignItems: 'center', minHeight: target.standard, minWidth: target.standard }}>{title}</Link> : title}
      <span aria-hidden="true" style={{ float: 'inline-end', color: color.text.muted.value }}>›</span>
    </p>
    {description && <div style={{ ...detail, marginBlockStart: card.gapDetail }}>{description}</div>}
    {property && <p style={{ marginBlockStart: card.gapFlags, fontSize: card.type.property.size,
      fontWeight: card.type.property.weight, color: card.type.property.color }}><span aria-hidden="true">↻ </span>{property}</p>}
    {actions && <div style={{ marginBlockStart: card.gapActions }}>{actions}</div>}
  </article>
}
