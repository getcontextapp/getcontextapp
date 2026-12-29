'use client'

import tokens from '../../../docs/handoff/design-tokens.json'

const { button, color, space, target, layout } = tokens

export function SwitchControl({ label, checked, disabled, onChange, id, describedBy }: {
  label: string; checked: boolean; disabled?: boolean; onChange: (value: boolean) => void; id?: string; describedBy?: string
}) {
  return <button id={id} type="button" role="switch" aria-label={label} aria-describedby={describedBy}
    aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
    style={{ minBlockSize: target.standard, minInlineSize: target.standard, display: 'inline-flex', alignItems: 'center',
      justifyContent: 'center', gap: space.gap.related, paddingInline: space.gap.default, whiteSpace: 'nowrap',
      borderRadius: button.scale.standard.radius, border: `${layout.dayGrid.columns.rail.width}px solid ${color.line.rail.value}`,
      color: color.text.ink.value, background: color.surface.card.value,
      fontSize: button.scale.standard.fontSize, fontWeight: button.scale.standard.weight }}>
    <span aria-hidden="true" style={{ order: checked ? 0 : 1, borderRadius: tokens.radius.pill,
      inlineSize: space.cardPadding, blockSize: space.cardPadding,
      background: checked ? color.text.ink.value : color.line.faint.value }} />
    <span style={{ order: checked ? 1 : 0 }}>{checked ? 'On' : 'Off'}</span>
  </button>
}
