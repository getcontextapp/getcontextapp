'use client'

import { useId } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'
import { SwitchControl } from './SwitchControl'

export function Toggle({ label, description, checked, disabled, onChange }: {
  label: string; description: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void
}) {
  const id = useId()
  return <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'center', gap: tokens.space.gap.default }}>
    <div><label htmlFor={id}>{label}</label><p id={`${id}-description`}>{description}</p></div>
    <SwitchControl id={id} describedBy={`${id}-description`} label={label} checked={checked} disabled={disabled} onChange={onChange} />
  </div>
}
