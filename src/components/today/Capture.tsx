'use client'

import tokens from '../../../docs/handoff/design-tokens.json'
import { Control } from './Control'
import { outline } from './component-styles'

export const captureLabel = 'Tell Context your plans…'

export function Capture({ onOpen, onMicrophone }: { onOpen: () => void; onMicrophone?: () => void }) {
  const { icon, radius, space } = tokens
  return <div style={{ display: 'grid', gridTemplateColumns: onMicrophone ? 'minmax(0, 1fr) auto' : undefined,
    border: outline, borderRadius: radius.control, padding: space.gap.default }}>
    <Control onClick={onOpen} label={<><span aria-hidden="true">＋ </span>{captureLabel}</>} wrap variant="bare" />
    {onMicrophone && <Control onClick={onMicrophone} name="Speak to Context" variant="bare" compact label={
      <svg aria-hidden="true" viewBox="0 0 24 24" width={icon.sizes.mic} height={icon.sizes.mic}
        fill="none" stroke="currentColor" strokeWidth={icon.strokeWidth.default} strokeLinecap="round">
        <rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0m-7 7v3" />
      </svg>} />}
  </div>
}
