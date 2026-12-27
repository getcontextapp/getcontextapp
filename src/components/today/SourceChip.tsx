'use client'

import designTokens from '../../../docs/handoff/design-tokens.json'
import { bodyFont } from './component-styles'

const { card, color, radius } = designTokens

const chipTones = {
  appointment: [color.affirm.greenSoft.value, color.affirm.greenInk.value],
  linked: [color.affirm.greenSoft.value, color.affirm.greenInk.value],
  partner: [color.caution.claySoft.value, color.caution.clayInk.value],
  assistant: [color.surface.band.value, color.text.body.value],
  medication: [color.surface.band.value, color.text.body.value],
} satisfies Record<string, [string, string]>
export type Source = { kind: keyof typeof chipTones; label: string }

export function SourceChip({ kind, label }: Source) {
  const [backgroundColor, ink] = chipTones[kind]
  return <span style={{ backgroundColor, color: ink, borderRadius: radius.chip, padding: card.pillPadding,
    fontFamily: bodyFont, fontSize: card.type.provenance.size, fontWeight: card.type.provenance.weight }}>{label}</span>
}
