'use client'

import tokens from '../../../docs/handoff/design-tokens.json'
import { Control, type Action } from './Control'

const { space } = tokens
export default function ActionPair({ primary, secondary }: { primary: Action; secondary: Action }) {
  return <div className="context-action-pair" style={{ gap: space.gap.default }}>
    <Control variant="primary" {...primary} />
    <Control {...secondary} />
  </div>
}
