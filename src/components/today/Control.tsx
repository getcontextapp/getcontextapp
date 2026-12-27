'use client'

import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

const { button, color, type } = tokens

export type Action = {
  label: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  pressed?: boolean
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'state' | 'selected' | 'hero' | 'phrase'
  name?: string
  wrap?: boolean
  compact?: boolean
}

export function Control({ label, onClick, pressed, disabled, variant = 'secondary', name, wrap = false, compact = false, type: buttonType = 'button' }: Action) {
  const scale = variant === 'hero' ? button.scale.hero : button.scale.standard
  const level = button.levels[variant === 'primary' ? '1' : variant === 'state' ? '2' : '3']
  const green = variant === 'hero' || variant === 'selected'
  const phrase = variant === 'phrase'
  return <button type={buttonType} onClick={onClick} aria-pressed={pressed} aria-label={name}
    disabled={disabled}
    style={{
      fontFamily: `${type.body.family}, ${type.body.fallback}`,
      fontSize: scale.fontSize, fontWeight: scale.weight, lineHeight: scale.lineHeight,
      minBlockSize: Math.max(scale.minHeight, button.control.minHeight), minInlineSize: tokens.target.standard,
      borderRadius: scale.radius, paddingInline: compact ? '0' : button.control.paddingX,
      border: level.border && !green && !phrase ? `${button.variants.secondary.border.split(' solid')[0]} solid ${level.border}` : 'none',
      background: green ? color.affirm.green.value : phrase ? 'transparent' : pressed && variant === 'state' ? color.affirm.greenSoft.value : level.fill,
      color: green ? color.surface.page.value : phrase ? color.text.link.value : pressed && variant === 'state' ? color.affirm.greenInk.value : level.ink,
      textDecoration: phrase ? 'underline' : undefined,
      whiteSpace: wrap ? 'normal' : 'nowrap',
      overflowWrap: wrap ? 'anywhere' : undefined,
    }}>{label}</button>
}
