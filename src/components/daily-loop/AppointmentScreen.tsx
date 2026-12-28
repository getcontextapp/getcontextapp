'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { controlsFor } from '@/lib/card-controls'
import { Advisory, Card, CardActions, Control, SourceChip, type CardAction } from '@/components/today/primitives'
import { useDeviceTimeZone } from '@/components/participant/DeviceTimeZone'
import type { CalendarEvent } from '@/types'
import { Frame, detailRow, inset, writtenClock } from './Frame'

export function AppointmentScreen({ event, timeZone: storedZone, now, changingAppointment = false }: { event: CalendarEvent; timeZone: string; now: number; changingAppointment?: boolean }) {
  const router = useRouter()
  const timeZone = useDeviceTimeZone(storedZone)
  const [mark, setMark] = useState(event.mark_state)
  const [more, setMore] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const date = new Date(event.starts_at)
  const day = new Intl.DateTimeFormat('en', { dateStyle: 'full', timeZone }).format(date)
  function time(when: Date) {
    const parts = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', hourCycle: 'h23', timeZone }).formatToParts(when)
    return writtenClock(Number(parts.find(part => part.type === 'hour')?.value), Number(parts.find(part => part.type === 'minute')?.value))
  }
  // calendar_events rows currently always come from a provider.
  // TODO(write-sync): Determine ownership from the synced record when Context's own events can return through sync.
  const ownedByContext = false
  const layout = controlsFor({ kind: 'appointment', ...event, owned_by_context: ownedByContext, mark_state: mark }, now).layout

  async function saveMark(markState: 'attended' | 'did_not_attend' | null) {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/calendar/mark', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: event.id, mark_state: markState }) })
      if (!response.ok) throw new Error()
      setMark(markState)
      router.refresh()
    } catch {
      setError('Context could not save that answer. Please try again.')
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  function act(action: CardAction) {
    if (action === 'more') setMore(!more)
    if (action === 'move_reminder') router.push(`/mci-user/move?event=${encodeURIComponent(event.id)}`)
    if (action === 'attended' || action === 'did_not_attend') void saveMark(action)
  }

  return <Frame title={event.title} back="/mci-user">
    <Card title={event.title} description={event.all_day ? `${day} · All day` : `${day} at ${time(date)}`}>
      <div style={inset}>
        {event.location && <dl style={detailRow}><dt>Where</dt><dd>{event.location}</dd></dl>}
        {event.reminder_offset_minutes != null && <dl style={detailRow}>
          <dt>Reminder</dt>
          <dd>{event.reminder_offset_minutes === 0 ? 'At the time' : `${event.reminder_offset_minutes} minutes before`}</dd>
        </dl>}
        <div><SourceChip kind="appointment" label="Your Google calendar" /></div>
        {layout === 'none' ? <>
          <p>{mark === 'attended' ? 'Marked yes' : 'Marked no'}</p>
          <Control label="Undo" disabled={pending} onClick={() => void saveMark(null)} />
        </> : <CardActions item={{ type: 'appointment', owned_by_context: ownedByContext, time_has_passed: layout === 'appt_past' }}
          onAction={act} pending={pending} />}
        {(more || changingAppointment) && <Advisory message={changingAppointment ? 'To change this appointment, open it in Google Calendar.' : 'This appointment came from Google Calendar.'} limit="Your Google calendar stays the same."
          actions={event.html_link && /^https:\/\/calendar\.google\.com\//.test(event.html_link)
            ? <Control label="Open Google Calendar" onClick={() => window.open(event.html_link!, '_blank', 'noopener,noreferrer')} /> : undefined} />}
        {error && <p role="alert">{error}</p>}
      </div>
    </Card>
  </Frame>
}
