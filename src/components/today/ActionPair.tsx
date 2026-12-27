'use client'

import type { CSSProperties, ReactNode } from 'react'
import { useEffect, useId, useRef } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

const { button, color, space, type } = tokens

export type Action = {
  label: ReactNode
  onClick: () => void
  pressed?: boolean
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'state' | 'selected' | 'hero' | 'phrase'
  name?: string
  wrap?: boolean
}

export function Control({ label, onClick, pressed, disabled, variant = 'secondary', name, wrap = false }: Action) {
  const scale = variant === 'hero' ? button.scale.hero : button.scale.standard
  const level = button.levels[variant === 'primary' ? '1' : variant === 'state' ? '2' : '3']
  const green = variant === 'hero' || variant === 'selected'
  const phrase = variant === 'phrase'
  return <button type="button" onClick={onClick} aria-pressed={pressed} aria-label={name}
    disabled={disabled}
    style={{
      fontFamily: `${type.body.family}, ${type.body.fallback}`,
      fontSize: scale.fontSize, fontWeight: scale.weight, lineHeight: scale.lineHeight,
      minBlockSize: Math.max(scale.minHeight, button.control.minHeight), minInlineSize: tokens.target.standard,
      borderRadius: scale.radius, paddingInline: button.control.paddingX,
      border: level.border && !green && !phrase ? `${button.variants.secondary.border.split(' solid')[0]} solid ${level.border}` : 'none',
      background: green ? color.affirm.green.value : phrase ? 'transparent' : pressed && variant === 'state' ? color.affirm.greenSoft.value : level.fill,
      color: green ? color.surface.page.value : phrase ? color.text.link.value : pressed && variant === 'state' ? color.affirm.greenInk.value : level.ink,
      textDecoration: phrase ? 'underline' : undefined,
      whiteSpace: wrap ? 'normal' : 'nowrap',
      overflowWrap: wrap ? 'anywhere' : undefined,
    }}>{label}</button>
}

const grid: CSSProperties = { display: 'grid', gap: space.buttonGap }

export default function ActionPair({ primary, secondary }: { primary: Action; secondary: Action }) {
  return <div style={{ ...grid, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
    <Control variant="primary" {...primary} />
    <Control {...secondary} />
  </div>
}

export type CardAction = 'done' | 'start' | 'stop' | 'move' | 'move_reminder' | 'more' | 'attended' | 'did_not_attend'

export type CardActionItem =
  | { type: 'task'; in_progress: boolean }
  | { type: 'appointment'; owned_by_context: boolean; time_has_passed: boolean }

export function CardActions({ item, onAction, pending = false }: {
  item: CardActionItem
  onAction: (action: CardAction) => void
  pending?: boolean
}) {
  const action = (label: string, kind: CardAction): Action => ({ label, onClick: () => onAction(kind), disabled: pending })
  const more = action('More options', 'more')
  return <div style={grid}>
    {item.type === 'task' ? <>
      <ActionPair primary={action('Done', 'done')} secondary={{
        ...action(item.in_progress ? 'Stop' : 'In progress', item.in_progress ? 'stop' : 'start'),
        variant: 'state', pressed: item.in_progress,
      }} />
      <ActionPair primary={{ ...action('Move', 'move'), variant: 'secondary' }} secondary={more} />
    </> : item.time_has_passed ? <>
      <strong style={{ fontSize: type.scale.bodyText.size, fontWeight: button.scale.standard.weight }}>Did this happen?</strong>
      <ActionPair primary={action('Yes', 'attended')} secondary={action('No', 'did_not_attend')} />
      <Control {...more} />
    </> : <>
      <Control {...(item.owned_by_context ? action('Move', 'move') : action('Move reminder', 'move_reminder'))} />
      <Control {...more} />
    </>}
  </div>
}

export function Capture({ onOpen }: { onOpen: () => void }) {
  return <div style={grid}><Control onClick={onOpen} label={<>
    <span aria-hidden="true">＋ </span>Tell Context your plans…<span aria-hidden="true"> →</span>
  </>} /></div>
}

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

export function Toggle({ label, description, checked, onChange }: {
  label: string; description: string; checked: boolean; onChange: (checked: boolean) => void
}) {
  const id = useId()
  return <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'center', gap: space.buttonGap }}>
    <div><label htmlFor={id}>{label}</label><p id={`${id}-description`}>{description}</p></div>
    <button id={id} type="button" role="switch" aria-label={label} aria-describedby={`${id}-description`}
      aria-checked={checked} onClick={() => onChange(!checked)}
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

export function Sheet({ open, title, description, children, action, onCancel }: {
  open: boolean; title: string; description: string; children: ReactNode; action: Action; onCancel: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog?.open) dialog?.showModal()
    if (!open && dialog?.open) dialog.close()
    return () => { if (dialog?.open) dialog.close() }
  }, [open])

  return <dialog ref={ref} className="context-component-sheet" aria-labelledby={id} aria-describedby={`${id}-description`}
    onCancel={event => { event.preventDefault(); onCancel() }}
    style={{
      position: 'fixed', insetBlockStart: 'auto', insetBlockEnd: '0', marginBlockEnd: '0',
      inlineSize: '100%', boxSizing: 'border-box', maxBlockSize: '100dvh',
      border: `${tokens.nav.borderWidth}px solid ${color.line.border.value}`,
      borderRadius: tokens.radius.sheet.split(' ').map(size => `${size}px`).join(' '),
      backgroundColor: color.surface.card.value, color: color.text.body.value, padding: space.cardPadding,
    }}>
    <style>{`.context-component-sheet::backdrop { background: ${color.text.ink.value}; opacity: .5; }`}</style>
    <div aria-hidden="true" style={{ inlineSize: tokens.target.standard, blockSize: tokens.nav.gap, marginInline: 'auto', borderRadius: tokens.radius.chip, background: color.line.control.value }} />
    <h2 id={id} style={{ fontFamily: `${type.display.family}, ${type.display.fallback}`, fontSize: type.scale.screen.size, fontWeight: type.scale.screen.weight }}>{title}</h2>
    <p id={`${id}-description`}>{description}</p>
    {children}
    <ActionPair primary={{ label: 'Cancel', variant: 'secondary', onClick: onCancel }} secondary={{ variant: 'primary', ...action }} />
  </dialog>
}

const navLabels = ['Today', 'Add', 'Find', 'Help'] as const
type Destination = typeof navLabels[number]
const navPaths: Record<Destination, string> = {
  Today: 'M4 6h16v14H4z M4 10h16 M8 3v6 M16 3v6',
  Add: 'M12 5v14 M5 12h14',
  Find: 'M15 15l5 5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  Help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18 M9 9a3 3 0 1 1 4 3v2 M13 17h.01',
}

export function BottomNav({ active, destinations, onMicrophone }: {
  active: Destination; destinations: Record<Destination, string>; onMicrophone?: () => void
}) {
  return <nav aria-label="Main navigation" style={{ position: 'relative', background: color.surface.card.value }}>
    {onMicrophone && <div style={{ position: 'absolute', insetInline: '0', insetBlockEnd: '100%', display: 'grid', justifyContent: 'center', pointerEvents: 'none' }}>
      <div style={{ pointerEvents: 'auto', display: 'grid', minWidth: tokens.target.mic, minHeight: tokens.target.mic }}>
        <Control label={<svg aria-hidden="true" viewBox="0 0 24 24" width={tokens.icon.sizes.mic} height={tokens.icon.sizes.mic}
          fill="none" stroke="currentColor" strokeWidth={tokens.icon.strokeWidth.default} strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 10V6a3 3 0 0 1 6 0v4a3 3 0 0 1-6 0Z M5 10a7 7 0 0 0 14 0 M12 17v4 M9 21h6" />
        </svg>} name="Speak to Context" variant="hero" onClick={onMicrophone} />
      </div>
    </div>}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', padding: `${tokens.nav.paddingY}px ${tokens.nav.paddingX}px`,
      borderBlockStart: `${tokens.nav.borderWidth}px solid ${color.line.border.value}` }}>
      {navLabels.map(label => <a key={label} href={destinations[label]} aria-current={active === label ? 'page' : undefined}
        style={{ minHeight: tokens.nav.height, display: 'grid', justifyItems: 'center', alignContent: 'center',
          gap: tokens.nav.gap, color: active === label ? color.affirm.green.value : color.text.muted.value,
          fontSize: tokens.nav.labelSize, fontWeight: active === label ? button.scale.hero.weight : tokens.nav.labelWeight }}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width={tokens.icon.sizes.nav} height={tokens.icon.sizes.nav}
          fill="none" stroke="currentColor" strokeWidth={tokens.icon.strokeWidth.default} strokeLinecap="round" strokeLinejoin="round">
          <path d={navPaths[label]} />
        </svg>
        {label}
      </a>)}
    </div>
  </nav>
}
