import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

export function DayTimeline({ children }: { children: ReactNode }) {
  const { gridTemplateColumns, columns } = tokens.layout.dayGrid
  return <div style={{ display: 'grid', gridTemplateColumns, position: 'relative', isolation: 'isolate' }}>
    <div aria-hidden="true" data-day-rail="" style={{
      position: 'absolute', insetBlock: 0, insetInlineStart: columns.gutter + columns.time.width,
      inlineSize: columns.rail.width, background: columns.rail.color, zIndex: -1,
    }} />
    {children}
  </div>
}

export function NowMarker({ time }: { time: string }) {
  const { color, space, type } = tokens
  return <div style={{ display: 'grid', gridTemplateColumns: 'subgrid', gridColumn: '1 / -1',
    position: 'relative', color: color.affirm.green.value, fontWeight: type.scale.rowTitle.weight }}>
    <span style={{ gridColumn: 2, textAlign: 'end', paddingInlineEnd: space.gap.related }}>{time}</span>
    <span aria-hidden="true" style={{ position: 'absolute', insetInlineStart: tokens.layout.dayGrid.columns.gutter + tokens.layout.dayGrid.columns.time.width + tokens.layout.dayGrid.columns.rail.width / 2,
      top: '50%', transform: 'translate(-50%, -50%)', background: color.affirm.green.value,
      width: space.gap.related, height: space.gap.related }} />
    <span style={{ gridColumn: 4, paddingInlineStart: space.gap.loose }}>Now</span>
  </div>
}
