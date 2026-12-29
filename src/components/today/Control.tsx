'use client'

import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

const { button, color, type, target } = tokens

export type Action = {
  label: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  pressed?: boolean
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'state' | 'selected' | 'hero' | 'large' | 'phrase' | 'bare'
  name?: string
  wrap?: boolean
  compact?: boolean
  onGreen?: boolean
  outline?: 'faint' | 'faint-full'
  inheritInk?: boolean
  height?: keyof Pick<typeof target, 'standard' | 'comfortable' | 'large'>
}

export function Control({ label, onClick, pressed, disabled, variant = 'secondary', name,
  compact = false, outline, onGreen = false, inheritInk = false, height, type: buttonType = 'button' }: Action) {
  const scale = variant === 'hero' ? button.scale.hero : variant === 'large' ? button.scale.large : button.scale.standard
  const filled = variant === 'primary' || variant === 'hero'
  const phrase = variant === 'phrase'
  const treatment = onGreen ? filled ? button.filledOnGreen : button.outlinedOnGreen : filled ? button.filled : button.outlined
  return <button type={buttonType} onClick={onClick} aria-pressed={pressed} aria-label={name}
    disabled={disabled} style={{
      fontFamily: `${type.body.family}, ${type.body.fallback}`, fontSize: scale.fontSize,
      fontWeight: scale.weight, lineHeight: scale.lineHeight, minBlockSize: height ? target[height] : scale.minHeight,
      minInlineSize: target.standard, borderRadius: scale.radius,
      paddingInline: compact ? 0 : button.scale.standard.paddingX,
      border: phrase || variant === 'bare' ? 'none' : outline
        ? `${tokens.calendar.outlineWidth}px solid ${color.line.faint.value}` : treatment.border,
      borderColor: variant === 'selected' || pressed ? color.text.ink.value : outline ? color.line.faint.value : undefined,
      background: phrase ? 'transparent' : outline ? color.surface.page.value : treatment.background,
      boxSizing: outline === 'faint' ? 'content-box' : 'border-box',
      inlineSize: outline === 'faint-full' ? '100%' : undefined,
      color: inheritInk ? 'inherit' : variant === 'bare' ? color.text.secondary.value : treatment.color, textDecoration: phrase ? 'underline' : undefined,
      whiteSpace: 'nowrap', maxInlineSize: '100%', overflow: 'hidden', textOverflow: 'ellipsis',
    }}>{label}</button>
}
