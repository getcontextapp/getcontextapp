'use client'

import { useId } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

const { button, color, space } = tokens

export function Toggle({ label, description, checked, disabled, onChange }: {
  label: string; description: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void
}) {
  const id = useId()
  return <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'center', gap: space.buttonGap }}>
    <div><label htmlFor={id}>{label}</label><p id={`${id}-description`}>{description}</p></div>
    <button id={id} type="button" role="switch" aria-label={label} aria-describedby={`${id}-description`}
      aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
      style={{
        minBlockSize: tokens.target.standard, minInlineSize: tokens.target.standard,
        paddingInline: button.control.paddingX, borderRadius: tokens.radius.chip,
        border: `${tokens.nav.borderWidth}px solid ${color.line.control.value}`,
        color: checked ? color.surface.page.value : color.text.body.value,
        background: checked ? color.affirm.green.value : color.surface.card.value,
        fontSize: button.scale.standard.fontSize, fontWeight: button.scale.standard.weight,
      }}>{checked ? 'On' : 'Off'}</button>
  </div>
}
