'use client'

import designTokens from '../../../docs/handoff/design-tokens.json'
import { bodyFont, detail } from './component-styles'

const { card, color, radius, space, sectionLayout: layout } = designTokens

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
