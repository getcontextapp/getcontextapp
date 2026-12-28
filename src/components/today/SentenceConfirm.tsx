'use client'

import { useEffect } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'
import ActionPair from './ActionPair'
import { Control } from './Control'

const { space, type } = tokens
const grid = { display: 'grid', gap: space.gap.default }
export type ConfirmationSentence = {
  id: string
  parts: readonly (string | { field: string; text: string })[]
  reason?: string
}

export function SentenceConfirm({ sentences, onEdit, onConfirm, onChange, onReadAloud }: {
  sentences: readonly [ConfirmationSentence, ConfirmationSentence?]
  onEdit: (sentenceId: string, field: string) => void
  onConfirm: (sentenceId: string) => void
  onChange: (sentenceId: string) => void
  onReadAloud?: (text: string) => void
}) {
  const scale = type.scale.sentence
  const voiceText = sentences.flatMap(sentence => sentence ? [
    sentence.parts.map(part => typeof part === 'string' ? part : part.text).join(''),
    ...(sentence.reason ? [sentence.reason] : []),
  ] : []).join(' ')
  useEffect(() => {
    onReadAloud?.(voiceText)
  }, [onReadAloud, voiceText])
  return <div style={grid}>{sentences.map(sentence => sentence && <section key={sentence.id} style={grid}>
    <div style={{ fontSize: scale.size, fontWeight: scale.weight, lineHeight: scale.lineHeight }}>
      {sentence.parts.map((part, index) => typeof part === 'string' ? part :
        <Control key={index} label={part.text} variant="phrase" wrap onClick={() => onEdit(sentence.id, part.field)} />)}
    </div>
    {sentence.reason && <p>{sentence.reason}</p>}
    <ActionPair primary={{ label: "Yes, that's right", onClick: () => onConfirm(sentence.id) }}
      secondary={{ label: 'Change', onClick: () => onChange(sentence.id) }} />
  </section>)}</div>
}
