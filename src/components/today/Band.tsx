'use client'

import designTokens from '../../../docs/handoff/design-tokens.json'
import { useId, type ReactNode } from 'react'

const { color, card, radius, type } = designTokens
const bodyFont = `${type.body.family}, ${type.body.fallback}`
const displayFont = `${type.display.family}, ${type.display.fallback}`

export type BandTone = 'progress' | 'attention' | 'upcoming' | 'later' | 'completed'

type SectionTone = {
  band: string
  header: string
  border: string
  rail: string
  ink: string
  icon: string
}

const sectionTones = designTokens.color.section as unknown as Record<BandTone, SectionTone>
const cardFill = designTokens.color.surface.card.value
const space = designTokens.space
const layout = designTokens.sectionLayout

function iconFor(tone: BandTone, color: string) {
  const common = { width: layout.headerIconSize, height: layout.headerIconSize, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: layout.headerIconStroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  if (tone === 'progress') return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m10.2 8.6 5.2 3.4-5.2 3.4z" /></svg>
  if (tone === 'attention') return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
  if (tone === 'upcoming') return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m10 8 4 4-4 4" /></svg>
  if (tone === 'later') return <svg {...common}><path d="M3 15.5a9 9 0 0 1 18 0" /><path d="M12 6v9l4 2" /></svg>
  return <svg {...common}><path d="m5 12.5 5 5 9-10" /></svg>
}

export function Band({ tone, label, count, note, children }: { tone: BandTone; label: string; count?: string; note?: string; children: React.ReactNode }) {
  const colors = sectionTones[tone]
  const id = useId()
  const group = type.scale.groupHead
  return <section aria-labelledby={id} style={{ fontFamily: bodyFont, backgroundColor: colors.band, borderLeft: `${layout.railWidth}px solid ${colors.rail}`, borderBottom: `${designTokens.nav.borderWidth}px solid ${colors.border}`, color: colors.ink }}>
    <header id={id} className="sticky top-0 z-10" style={{ position: 'sticky', insetBlockStart: '0', backgroundColor: colors.header, borderBottom: `${designTokens.nav.borderWidth}px solid ${colors.border}`, color: colors.ink, padding: `${space.bandHeaderPaddingY}px ${space.bandHeaderPaddingX}px` }}>
      <div className="flex items-center" style={{ gap: space.bandHeaderGap }}>
        {iconFor(tone, colors.ink)}
        <span style={{ flex: '1', fontSize: group.size, fontWeight: group.weight, letterSpacing: group.letterSpacing, textTransform: 'uppercase' }}>{label}</span>
        {count && <span style={{ fontSize: group.size, fontWeight: group.weight }}>{count}</span>}
      </div>
      {note && <p style={{ marginBlockStart: card.gapTitle, fontSize: type.scale.caption.size, lineHeight: type.scale.caption.lineHeight }}>{note}</p>}
    </header>
    <div style={{ display: 'grid', gap: space.buttonGap, padding: `${space.bandContentPaddingTop}px ${space.bandContentPaddingX}px ${space.bandContentPaddingBottom}px` }}>
      {children}
    </div>
  </section>
}

export function BandCard({ tone, id, children }: { tone: BandTone; id?: string; children: React.ReactNode }) {
  const colors = sectionTones[tone]
  return <div id={id} style={{ minWidth: '0', backgroundColor: cardFill, border: `${designTokens.nav.borderWidth}px solid ${colors.border}`, borderRadius: radius.bandRow }}>
    {children}
  </div>
}

export function EmptyBand({ tone, children }: { tone: BandTone; children: React.ReactNode }) {
  return <BandCard tone={tone}><div style={{ padding: space.rowGap, fontSize: type.scale.bodyText.size, lineHeight: type.scale.bodyText.lineHeight, color: color.text.muted.value }}>{children}</div></BandCard>
}

export function Card({ id, title, right, description, hint, children }: {
  id?: string; title: string; right?: ReactNode; description?: string; hint?: string; children: ReactNode
}) {
  const label = useId()
  return <section id={id} tabIndex={id ? -1 : undefined} aria-labelledby={label} style={{
    fontFamily: bodyFont, backgroundColor: cardFill, border: `${designTokens.nav.borderWidth}px solid ${color.line.border.value}`,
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

const chipTones = {
  appointment: [color.affirm.greenSoft.value, color.affirm.greenInk.value],
  linked: [color.affirm.greenSoft.value, color.affirm.greenInk.value],
  partner: [color.caution.claySoft.value, color.caution.clayInk.value],
  assistant: [color.surface.band.value, color.text.body.value],
  medication: [color.surface.band.value, color.text.body.value],
} satisfies Record<string, [string, string]>
type Source = { kind: keyof typeof chipTones; label: string }

export function SourceChip({ kind, label }: Source) {
  const [backgroundColor, ink] = chipTones[kind]
  return <span style={{ backgroundColor, color: ink, borderRadius: radius.chip, padding: card.pillPadding,
    fontFamily: bodyFont, fontSize: card.type.provenance.size, fontWeight: card.type.provenance.weight }}>{label}</span>
}

const detail = { color: card.type.detail.color, fontSize: card.type.detail.size, fontWeight: card.type.detail.weight, lineHeight: card.type.detail.lineHeight }

export function Row({ title, time, timeFixed = false, source, description, property, important, actions }: {
  title: string; time: string; timeFixed?: boolean; source?: Source | readonly [Source, Source];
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
      {important && <><span aria-hidden="true">★ </span><span className="sr-only">Important: </span></>}{title}
      <span aria-hidden="true" style={{ float: 'inline-end', color: color.text.muted.value }}>›</span>
    </p>
    {description && <div style={{ ...detail, marginBlockStart: card.gapDetail }}>{description}</div>}
    {property && <p style={{ marginBlockStart: card.gapFlags, fontSize: card.type.property.size,
      fontWeight: card.type.property.weight, color: card.type.property.color }}><span aria-hidden="true">↻ </span>{property}</p>}
    {actions && <div style={{ marginBlockStart: card.gapActions }}>{actions}</div>}
  </article>
}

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

export type TimelineStop = { id: string; title: string; time: string; complete?: boolean; next?: {
  kind: 'travel' | 'assist'; text: string
} }

export function Timeline({ stops }: { stops: readonly TimelineStop[] }) {
  return <ol aria-label="Timeline" style={{ display: 'grid', gap: space.rowGap, listStyle: 'none', padding: '0', fontFamily: bodyFont }}>
    {stops.map((stop, index) => <li key={stop.id}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: space.buttonGap }}>
        <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', inlineSize: layout.headerIconSize,
          blockSize: layout.headerIconSize, borderRadius: radius.chip, backgroundColor: stop.complete ? color.affirm.green.value : color.surface.band.value,
          color: stop.complete ? color.surface.page.value : color.text.body.value }}>{index + 1}</span>
        <strong style={{ flex: '1', fontSize: card.type.title.size, fontWeight: card.type.title.weight }}>{stop.title}</strong>
        <span style={{ whiteSpace: 'nowrap', ...detail }}>{stop.time}</span>
      </div>
      {stop.complete && <span style={detail}>Completed</span>}
      {stop.next && <p style={{ ...detail, marginBlockStart: card.gapDetail, padding: space.bandHeaderGap,
        backgroundColor: stop.next.kind === 'assist' ? color.affirm.greenSoft.value : undefined,
        color: stop.next.kind === 'assist' ? color.affirm.greenInk.value : detail.color }}>
        {stop.next.text}{stop.next.kind === 'assist' && <> · Your saved time</>}
      </p>}
    </li>)}
  </ol>
}
