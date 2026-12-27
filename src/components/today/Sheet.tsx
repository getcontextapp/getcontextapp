'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'
import ActionPair from './ActionPair'
import { Control, type Action } from './Control'

const { color, space, type } = tokens

export function Sheet({ open, title, description, children, action, onCancel, cancelLabel = 'Cancel' }: {
  open: boolean; title: string; description: string; children: ReactNode; action?: Action; cancelLabel?: string; onCancel: () => void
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
    {action ? <ActionPair primary={{ label: cancelLabel, variant: 'secondary', onClick: onCancel }} secondary={{ variant: 'primary', ...action }} />
      : <Control label={cancelLabel} onClick={onCancel} />}
  </dialog>
}
