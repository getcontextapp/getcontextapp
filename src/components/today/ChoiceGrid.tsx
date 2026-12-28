'use client'

import tokens from '../../../docs/handoff/design-tokens.json'
import { Control } from './Control'

const { space } = tokens
const grid = { display: 'grid', gap: space.gap.default }
export function ChoiceGrid<T extends string>({ label, options, selected, onSelect, columns = 2 }: {
  label: string
  options: readonly { value: T; label: string }[]
  selected: T | null
  onSelect: (value: T) => void
  columns?: 2 | 3
}) {
  if (options.length > 6) throw new RangeError('ChoiceGrid supports at most six options.')
  return <div role="group" aria-label={label} style={{ ...grid, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
    {options.map(option => <Control key={option.value} label={option.label}
      variant={option.value === selected ? 'selected' : 'secondary'} pressed={option.value === selected} wrap
      onClick={() => onSelect(option.value)} />)}
  </div>
}
