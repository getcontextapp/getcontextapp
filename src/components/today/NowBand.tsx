'use client'

import tokens from '../../../docs/handoff/design-tokens.json'
import ActionPair from './ActionPair'
import { Control, type Action } from './Control'
import type { ReactNode } from 'react'

const { color, icon, space, type } = tokens

import type { DoseAnswer } from '@/lib/medication-answers'

type NowControls =
  | { onAnswer: (answer: Exclude<DoseAnswer, 'not_needed'>) => void; actions?: never; question?: never }
  | { onAnswer?: never; actions: readonly [Action, Action, Action?]; question?: string }

export function NowBand({ id, title, time, period, pending, onAnswer, actions, question, extra }: {
  id?: string
  title: string
  time: string
  period: 'am' | 'pm'
  pending?: boolean
  extra?: ReactNode
} & NowControls) {
  return <section id={id} aria-label={onAnswer ? 'Medication reminder' : 'Happening now'} style={{
    display: 'grid', gap: space.cardPadding, background: color.surface.now.value,
    color: color.text.onDark.value, padding: space.pageGutter,
  }}>
    <p style={{ fontSize: type.scale.clock.size, fontWeight: type.scale.clock.weight,
      lineHeight: type.scale.clock.lineHeight, letterSpacing: type.scale.clock.letterSpacing }}>
      {time}<span style={{ fontSize: type.scale.sentence.size, letterSpacing: 'normal' }}>{period}</span>
    </p>
    <h2 style={{ fontSize: type.scale.screen.size, fontWeight: type.scale.screen.weight,
      lineHeight: type.scale.screen.lineHeight }}>{title}</h2>
    <div style={{ display: 'grid', minWidth: 0, gap: space.gap.related }}>
      {question && <p>{question}</p>}
      {onAnswer ? <>
      <ActionPair gap="related"
        primary={{ variant: 'hero', onGreen: true, disabled: pending, onClick: () => onAnswer('taken'), label:
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: space.gap.default }}>
            <svg aria-hidden="true" width={icon.sizes.standard} height={icon.sizes.standard} viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth={icon.strokeWidth.default}><path d="m5 12 4 4L19 6" /></svg>
            Mark taken
          </span> }}
        secondary={{ variant: 'large', label: 'Not sure', onGreen: true, disabled: pending, onClick: () => onAnswer('unsure') }} />
      <Control variant="large" label="I did not take it" onGreen disabled={pending} onClick={() => onAnswer('not_taken')} />
      </> : actions && <>
        <ActionPair gap="related"
          primary={{ variant: 'hero', onGreen: true, disabled: pending, ...actions[0] }}
          secondary={{ variant: 'large', onGreen: true, disabled: pending, ...actions[1] }} />
        {actions[2] && <Control variant="large" onGreen disabled={pending} {...actions[2]} />}
      </>}
      {extra}
    </div>
  </section>
}
