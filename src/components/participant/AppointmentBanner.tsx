'use client'

import { useEffect, useState } from 'react'
import { Advisory, Control } from '@/components/today/primitives'
import { todayItemDomId } from '@/lib/today-view'
import type { CalendarEvent } from '@/types'

export function AppointmentBanner({ events, now }: { events: CalendarEvent[]; now: number }) {
  const [dismissed, setDismissed] = useState<string[]>([])
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    const update = () => {
      const focus = document.activeElement
      setTyping(Boolean(focus?.matches('textarea,input,[contenteditable=true]')))
    }
    document.addEventListener('focusin', update)
    const onBlur = () => queueMicrotask(update)
    document.addEventListener('focusout', onBlur)
    return () => {
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', onBlur)
    }
  }, [])
  const event = events.filter(item => {
    if (item.all_day || !item.location || item.reminder_offset_minutes == null || item.mark_state || dismissed.includes(item.id)) return false
    const elapsed = now - (Date.parse(item.starts_at) - item.reminder_offset_minutes * 60_000)
    return elapsed >= 0 && elapsed < 5 * 60_000
  }).sort((a, b) => (Date.parse(a.starts_at) - (a.reminder_offset_minutes ?? 0) * 60_000) -
    (Date.parse(b.starts_at) - (b.reminder_offset_minutes ?? 0) * 60_000))[0]
  if (!event || typing) return null
  return <Advisory message={`Reminder for ${event.title}.`} limit={event.location ?? ''}
    actions={<>
      <Control label="See appointment on Today" onClick={() => {
        const row = document.getElementById(todayItemDomId('appointment', event.id))
        row?.scrollIntoView({ block: 'center' })
        row?.querySelector<HTMLElement>('a,button')?.focus({ preventScroll: true })
      }} />
      <Control label="Dismiss reminder" onClick={() => setDismissed(current => [...current, event.id])} />
    </>} />
}
