import { detail } from './component-styles'

export type Source = { kind: 'appointment' | 'linked' | 'partner' | 'assistant' | 'medication'; label: string }

export function SourceChip({ label }: Source) {
  return <span style={detail}>{label}</span>
}
