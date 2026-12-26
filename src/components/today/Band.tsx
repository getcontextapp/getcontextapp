'use client'

import designTokens from '../../../docs/handoff/design-tokens.json'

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
  return <section aria-labelledby={`today-band-${tone}`} style={{ backgroundColor: colors.band, borderLeft: `${layout.railWidth}px solid ${colors.rail}`, borderBottom: `1px solid ${colors.border}`, color: colors.ink }}>
    <header id={`today-band-${tone}`} className="sticky top-0 z-10" style={{ backgroundColor: colors.header, borderBottom: `1px solid ${colors.border}`, color: colors.ink, padding: `${space.bandHeaderPaddingY}px ${space.bandHeaderPaddingX}px` }}>
      <div className="flex items-center" style={{ gap: space.bandHeaderGap }}>
        {iconFor(tone, colors.ink)}
        <span className="flex-1 text-[14px] font-bold uppercase tracking-[0.07em]">{label}</span>
        {count && <span className="text-[14px] font-bold">{count}</span>}
      </div>
      {note && <p className="mt-1 text-[13px] leading-[1.45]">{note}</p>}
    </header>
    <div className="flex flex-col" style={{ gap: space.rowGap - 2, padding: `${space.bandContentPaddingTop}px ${space.bandContentPaddingX}px ${space.bandContentPaddingBottom}px` }}>
      {children}
    </div>
  </section>
}

export function BandCard({ tone, id, children }: { tone: BandTone; id?: string; children: React.ReactNode }) {
  const colors = sectionTones[tone]
  return <div id={id} style={{ backgroundColor: cardFill, border: `1px solid ${colors.border}`, borderRadius: designTokens.card.radius, overflow: 'hidden' }}>
    {children}
  </div>
}

export function EmptyBand({ tone, children }: { tone: BandTone; children: React.ReactNode }) {
  return <BandCard tone={tone}><div className="text-[14px] leading-[1.5] text-warm-500" style={{ padding: `${space.rowGap}px ${space.pageGutter - 8}px` }}>{children}</div></BandCard>
}
