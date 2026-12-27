'use client'

import tokens from '../../../docs/handoff/design-tokens.json'
import { Control } from './Control'

const { space } = tokens
const grid = { display: 'grid', gap: space.buttonGap }
export function Capture({ onOpen }: { onOpen: () => void }) {
  return <div style={grid}><Control onClick={onOpen} label={<>
    <span aria-hidden="true">＋ </span>Tell Context your plans…<span aria-hidden="true"> →</span>
  </>} /></div>
}
