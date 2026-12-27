'use client'

import designTokens from '../../../docs/handoff/design-tokens.json'
import { useId, type ReactNode } from 'react'

const { card, type } = designTokens
const bodyFont = `${type.body.family}, ${type.body.fallback}`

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
const { space, sectionLayout: layout } = designTokens

function iconFor(tone: BandTone, color: string) {
  const common = { width: layout.headerIconSize, height: layout.headerIconSize, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: layout.headerIconStroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  if (tone === 'progress') return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m10.2 8.6 5.2 3.4-5.2 3.4z" /></svg>
  if (tone === 'attention') return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
  if (tone === 'upcoming') return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m10 8 4 4-4 4" /></svg>
  if (tone === 'later') return <svg {...common}><path d="M3 15.5a9 9 0 0 1 18 0" /><path d="M12 6v9l4 2" /></svg>
  return <svg {...common}><path d="m5 12.5 5 5 9-10" /></svg>
}

export function Band({ tone, label, count, note, children }: { tone: BandTone; label: string; count?: string; note?: string; children: ReactNode }) {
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
