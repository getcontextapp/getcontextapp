'use client'

import tokens from '../../../docs/handoff/design-tokens.json'
import { Control, type Action } from './Control'

const { space } = tokens
const grid = { display: 'grid', gap: space.gap.default }
export default function ActionPair({ primary, secondary }: { primary: Action; secondary: Action }) {
  return <div style={{ ...grid, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
    <Control variant="primary" {...primary} />
    <Control {...secondary} />
  </div>
}
