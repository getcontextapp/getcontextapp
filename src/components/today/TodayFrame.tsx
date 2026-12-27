import type { ReactNode } from 'react'
import { Open } from '@/components/participant/Navigation'
import tokens from '../../../docs/handoff/design-tokens.json'

const { color, space, type, radius, target } = tokens
const grid = { display: 'grid', gap: space.sectionGap }

export function TodayFrame({ date, time, timeZone, greeting, navigation, updates, children }: {
  date: string; time: string; timeZone: string; greeting?: string; navigation: ReactNode; updates?: ReactNode; children: ReactNode
}) {
  const zone = timeZone.split('/').at(-1)?.replaceAll('_', ' ') ?? timeZone
  return <div style={{ background: color.surface.page.value, color: color.text.body.value, minHeight: '100svh',
    fontFamily: `${type.body.family}, ${type.body.fallback}`, fontSize: type.scale.bodyText.size, lineHeight: type.scale.bodyText.lineHeight }}>
    <main className="mx-auto max-w-lg" style={{ ...grid, padding: space.pageGutter,
      paddingBlockEnd: target.mic + tokens.nav.height + space.sectionGap * 2 }}>
      <header style={grid}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.buttonGap }}>
          <h1 style={{ fontFamily: `${type.display.family}, ${type.display.fallback}`, fontSize: type.scale.screen.size,
            lineHeight: type.scale.screen.lineHeight, fontWeight: type.scale.screen.weight }}>Today</h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: space.buttonGap }}>
            {updates}
            <Open href="/mci-user/settings#people" label="Household" />
            <Open href="/mci-user/settings" label="Settings" />
          </div>
        </div>
        <div style={{ ...grid, gap: space.buttonGap }}>
          <p>{date}</p>
          {greeting && <p>{greeting}</p>}
          <p style={{ fontFamily: `${type.display.family}, ${type.display.fallback}`, fontSize: type.scale.hero.size,
            lineHeight: type.scale.hero.lineHeight, fontWeight: type.scale.hero.weight }}>{time}</p>
          <p style={{ justifySelf: 'start', background: color.surface.band.value, borderRadius: radius.chip,
            paddingInline: space.rowGap, fontSize: type.scale.caption.size }}>Your time · {zone}</p>
        </div>
      </header>
      {children}
    </main>
    <div className="fixed inset-x-0 bottom-0 z-30 safe-bottom" style={{ background: color.surface.card.value }}>
      <div className="mx-auto max-w-lg">{navigation}</div>
    </div>
  </div>
}
