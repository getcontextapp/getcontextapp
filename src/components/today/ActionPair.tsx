'use client'

import tokens from '../../../docs/handoff/design-tokens.json'
import { Control, type Action } from './Control'

const { space } = tokens
export default function ActionPair({ primary, secondary, gap = 'default' }: { primary: Action; secondary: Action; gap?: keyof typeof space.gap }) {
  return <div className="context-action-pair" style={{ gap: space.gap[gap] }}>
    <Control variant="primary" {...primary} />
    <Control {...secondary} />
  </div>
}
