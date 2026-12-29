import Link from 'next/link'
import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

const { color, layout, space, target, type } = tokens

export function FlatGroup({ title, children }: { title: string; children: ReactNode }) {
  return <section aria-label={title}>
    <h2 style={{ color: color.text.muted.value, fontSize: type.scale.rowTitle.size, fontWeight: type.scale.rowTitle.weight,
      padding: `${space.scale[5]}px ${space.pageGutter}px ${space.gap.related}px`,
      borderBlockEnd: `${layout.dayGrid.columns.rail.width}px solid ${color.line.rail.value}` }}>{title}</h2>
    {children}
  </section>
}

export function FlatRow({ title, description, href, action, children }: {
  title: string; description?: string; href?: string; action?: ReactNode; children?: ReactNode
}) {
  const style = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'center',
    gap: space.gap.related, minBlockSize: target.comfortable, padding: `${space.gap.loose}px ${space.pageGutter}px`,
    borderBlockEnd: `1px solid ${color.line.border.value}`, color: color.text.ink.value }
  const copy = <div style={{ minInlineSize: 0 }}>
    <p style={{ fontSize: type.scale.sentence.size, fontWeight: type.scale.sentence.weight, lineHeight: type.scale.sentence.lineHeight,
      overflowWrap: 'anywhere' }}>{title}</p>
    {description && <p style={{ marginBlockStart: space.gap.tight, color: color.text.secondary.value }}>{description}</p>}
    {children}
  </div>
  return href ? <Link href={href} aria-label={`Open ${title}`} style={{ ...style, textDecoration: 'none' }}>
    {copy}<strong aria-hidden="true" style={{ color: color.text.secondary.value }}>Open</strong>
  </Link> : <div style={style}>{copy}{action}</div>
}
