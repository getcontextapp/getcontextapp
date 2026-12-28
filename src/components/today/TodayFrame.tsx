import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

const { color, space, type, layout } = tokens

export function TodayFrame({ date, time, timeZone, nowBand, updates, children }: {
  date: string; time: string; timeZone: string; nowBand?: ReactNode; updates?: ReactNode; children: ReactNode
}) {
  return <main style={{ marginInline: 'auto', maxInlineSize: layout.screenWidth, minBlockSize: 'calc(100svh - var(--participant-nav-clearance, 0px))',
    background: color.surface.page.value, color: color.text.ink.value,
    fontFamily: `${type.body.family}, ${type.body.fallback}`, fontSize: type.scale.bodyText.size }}>
    <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: space.gap.default,
      padding: space.pageGutter, paddingBlockEnd: space.gap.loose, color: color.text.secondary.value }}>
      <h1 className="sr-only">Today</h1>
      <span>{date}</span>
      <strong aria-label={`${time}, ${timeZone}`} style={{ color: color.text.ink.value, textAlign: 'end' }}>{time}</strong>
    </header>
    {nowBand}
    {children}
    {updates && <div style={{ padding: space.pageGutter }}>{updates}</div>}
  </main>
}
