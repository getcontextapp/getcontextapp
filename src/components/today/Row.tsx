'use client'

import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'
import { bodyFont, detail } from './component-styles'
import Link from 'next/link'
import { SourceChip, type Source } from './SourceChip'

const { color, space, type, target } = tokens

export function Row({ title, href, time, source, description, property, important, actions, timeline = false }: {
  title: string; href?: string; time: string; timeFixed?: boolean; source?: Source | readonly [Source, Source];
  description?: ReactNode; property?: string; important?: boolean; actions?: ReactNode; timeline?: boolean
}) {
  const sources = source ? ('kind' in source ? [source] : source) : []
  return <article style={timeline ? { display: 'grid', gridTemplateColumns: 'subgrid', gridColumn: '1 / -1',
    paddingBlock: space.gap.loose, minWidth: 0, fontFamily: bodyFont } : { fontFamily: bodyFont, padding: space.gap.loose }}>
    {time && <span style={{ gridColumn: timeline ? 2 : undefined, color: color.text.secondary.value,
      overflowWrap: 'anywhere', fontWeight: type.scale.rowTitle.weight, fontSize: type.scale.rowTitle.size,
      textAlign: timeline ? 'end' : undefined, paddingInlineEnd: timeline ? space.gap.related : undefined }}>{time}</span>}
    <div style={{ gridColumn: timeline ? 4 : undefined, paddingInlineStart: timeline ? space.gap.loose : undefined, minWidth: 0,
      display: 'grid', gap: space.gap.default }}>
      <p style={{ margin: 0, fontSize: type.scale.itemTitle.size, fontWeight: type.scale.itemTitle.weight,
        lineHeight: type.scale.itemTitle.lineHeight, color: color.text.ink.value, overflowWrap: 'anywhere' }}>
        {important && <><span aria-hidden="true">★ </span><span className="sr-only">Important: </span></>}
        {href ? <Link href={href} style={{ display: 'inline-flex', alignItems: 'center', minHeight: target.standard }}>{title}</Link> : title}
      </p>
      {description && <div style={detail}>{description}</div>}
      {sources.map(chip => <SourceChip key={chip.kind} {...chip} />)}
      {property && <p style={detail}>{property}</p>}
      {actions && <div style={{ display: 'grid', gap: space.gap.default }}>{actions}</div>}
    </div>
  </article>
}
