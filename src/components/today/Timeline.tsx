'use client'

import designTokens from '../../../docs/handoff/design-tokens.json'
import { bodyFont, detail } from './component-styles'

const { color, radius, space, type, icon } = designTokens

export type TimelineStop = { id: string; title: string; time: string; complete?: boolean; next?: {
  kind: 'travel' | 'assist'; text: string
} }

export function Timeline({ stops }: { stops: readonly TimelineStop[] }) {
  return <ol aria-label="Timeline" style={{ display: 'grid', gap: space.gap.related, listStyle: 'none', padding: '0', fontFamily: bodyFont }}>
    {stops.map((stop, index) => <li key={stop.id}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: space.gap.default }}>
        <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', inlineSize: icon.sizes.standard,
          blockSize: icon.sizes.standard, borderRadius: radius.chip, backgroundColor: stop.complete ? color.affirm.green.value : color.surface.card.value,
          color: stop.complete ? color.surface.page.value : color.text.ink.value }}>{index + 1}</span>
        <strong style={{ flex: '1', fontSize: type.scale.sentence.size, fontWeight: type.scale.sentence.weight }}>{stop.title}</strong>
        <span style={{ whiteSpace: 'nowrap', ...detail }}>{stop.time}</span>
      </div>
      {stop.complete && <span style={detail}>Finished today</span>}
      {stop.next && <p style={{ ...detail, marginBlockStart: space.gap.default, padding: space.gap.default,
        backgroundColor: stop.next.kind === 'assist' ? color.surface.card.value : undefined,
        color: stop.next.kind === 'assist' ? color.affirm.green.value : detail.color }}>
        {stop.next.text}{stop.next.kind === 'assist' && <> · Your saved time</>}
      </p>}
    </li>)}
  </ol>
}
