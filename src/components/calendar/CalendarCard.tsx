'use client'

import { useMemo, useState } from 'react'
import { ActionPair, Advisory, Card, Control, Row } from '@/components/today/primitives'
import { inset, writtenClock } from '@/components/daily-loop/frame-style'
import { calendarPlanAddedMessage } from '@/lib/calendar-plan'
import { getLocalDateKey } from '@/lib/dates'
import type { CalendarConnectionSummary, CalendarEvent, PlannedActivity } from '@/types'
import type { CalendarDashboardData } from '@/lib/calendar-sync'

type CalendarCardProps = {
  role: 'mci_user' | 'care_partner'
  ownerProfileId: string
  ownerName: string
  enabled: boolean
  canManage?: boolean
  connection: CalendarConnectionSummary | null
  events: CalendarEvent[]
  timeZone?: string | null
  onCalendarUpdated?: (data: CalendarDashboardData) => void
  onPlannedActivityAdded?: (activity: PlannedActivity) => void
}

type CalendarDisplayEvent = CalendarEvent & { displayContext: 'upcoming' | 'earlier' | 'tomorrow' }

function formatEventTime(event: CalendarEvent, timeZone?: string | null) {
  if (event.all_day) return 'All day'
  const parts = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric', minute: 'numeric', hourCycle: 'h23', timeZone: timeZone ?? undefined,
  }).formatToParts(new Date(event.starts_at))
  return writtenClock(Number(parts.find(part => part.type === 'hour')?.value),
    Number(parts.find(part => part.type === 'minute')?.value))
}

function formatEventDay(event: CalendarEvent, timeZone?: string | null) {
  return new Date(event.starts_at).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: timeZone ?? undefined,
  })
}

function localDateKey(date: Date, timeZone?: string | null) {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: timeZone ?? undefined,
  }).format(date)
}

function nextDateKey(dateKey: string) {
  const date = new Date(`${dateKey}T12:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + 1)
  return date.toISOString().slice(0, 10)
}

function eventEndTime(event: CalendarEvent) {
  if (event.ends_at) return Date.parse(event.ends_at)
  const start = Date.parse(event.starts_at)
  return event.all_day ? start + 24 * 60 * 60 * 1000 : start + 60 * 60 * 1000
}

function displayCalendarEvents(events: CalendarEvent[], timeZone?: string | null): CalendarDisplayEvent[] {
  const now = Date.now()
  const todayKey = localDateKey(new Date(now), timeZone)
  const tomorrowKey = nextDateKey(todayKey)
  const visible = events
    .filter(event => !event.hidden_at)
    .slice()
    .sort((left, right) => {
      if (left.all_day !== right.all_day) return left.all_day ? 1 : -1
      return Date.parse(left.starts_at) - Date.parse(right.starts_at)
    })

  const timedUpcomingToday = visible
    .filter(event => localDateKey(new Date(event.starts_at), timeZone) === todayKey && eventEndTime(event) >= now)
    .filter(event => !event.all_day)
    .slice(0, 2)
    .map(event => ({ ...event, displayContext: 'upcoming' as const }))

  if (timedUpcomingToday.length > 0) return timedUpcomingToday

  const allDayToday = visible
    .filter(event => localDateKey(new Date(event.starts_at), timeZone) === todayKey && event.all_day && eventEndTime(event) >= now)
    .slice(0, 2)
    .map(event => ({ ...event, displayContext: 'upcoming' as const }))

  if (allDayToday.length > 0) return allDayToday

  const tomorrow = visible
    .filter(event => localDateKey(new Date(event.starts_at), timeZone) === tomorrowKey)
    .slice(0, 2)
    .map(event => ({ ...event, displayContext: 'tomorrow' as const }))

  if (tomorrow.length > 0) return tomorrow

  return visible
    .filter(event => localDateKey(new Date(event.starts_at), timeZone) === todayKey && eventEndTime(event) < now)
    .slice(-1)
    .map(event => ({ ...event, displayContext: 'earlier' as const }))
}

function sectionIntro(displayEvents: CalendarDisplayEvent[]) {
  if (displayEvents.length === 0) return 'No calendar events today or tomorrow.'
  if (displayEvents[0].displayContext === 'tomorrow') return 'No more calendar events today. Here is what is next tomorrow.'
  if (displayEvents[0].displayContext === 'earlier') return 'The last calendar item I see from today.'
  return displayEvents.length === 1 ? '1 thing from the calendar is coming up.' : `${displayEvents.length} things from the calendar are coming up.`
}

export default function CalendarCard({
  role,
  ownerProfileId,
  ownerName,
  enabled,
  canManage = true,
  connection,
  events,
  timeZone,
  onCalendarUpdated,
  onPlannedActivityAdded,
}: CalendarCardProps) {
  const [busy, setBusy] = useState(false)
  const [eventBusy, setEventBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [duplicateEvent, setDuplicateEvent] = useState<CalendarEvent | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const displayEvents = useMemo(() => displayCalendarEvents(events, timeZone), [events, timeZone])

  if (!enabled) return null

  async function connectGoogleCalendar() {
    setBusy(true)
    setError(null)
    const response = await fetch('/api/calendar/google/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner_profile_id: ownerProfileId }),
    })
    const result = await response.json().catch(() => ({})) as { url?: string; error?: string }
    if (!response.ok || !result.url) {
      setBusy(false)
      setError(result.error || 'Could not start calendar setup.')
      return
    }
    window.location.href = result.url
  }

  async function syncCalendar() {
    setBusy(true)
    setError(null)
    setMessage(null)
    const response = await fetch('/api/calendar/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner_profile_id: ownerProfileId }),
    })
    const result = await response.json().catch(() => ({})) as CalendarDashboardData & { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Could not refresh calendar.')
      return
    }
    onCalendarUpdated?.(result)
    setMessage('Calendar refreshed.')
  }

  async function hideCalendarEvent(event: CalendarEvent) {
    setEventBusy(`hide:${event.id}`)
    setError(null)
    setMessage(null)
    const response = await fetch('/api/calendar/hide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner_profile_id: ownerProfileId, event_id: event.id }),
    })
    const result = await response.json().catch(() => ({})) as CalendarDashboardData & { error?: string }
    setEventBusy(null)
    if (!response.ok) {
      setError(result.error || 'Could not hide this calendar event.')
      return
    }
    onCalendarUpdated?.(result)
    setMessage('Hidden from this calendar card.')
  }

  async function addCalendarEventToContext(event: CalendarEvent) {
    setEventBusy(`add:${event.id}`)
    setError(null)
    setMessage(null)
    const response = await fetch('/api/calendar/add-to-context', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner_profile_id: ownerProfileId, event_id: event.id, confirm_duplicates: duplicateEvent?.id === event.id }),
    })
    const result = await response.json().catch(() => ({})) as {
      calendar?: CalendarDashboardData
      plannedActivity?: PlannedActivity
      error?: string
    }
    setEventBusy(null)
    if (!response.ok || !result.calendar) {
      if (response.status === 409 && (result as { duplicate_warning?: boolean }).duplicate_warning) {
        setDuplicateEvent(event)
        setError(null)
        return
      }
      setError(result.error || 'Could not add this to Context.')
      return
    }
    onCalendarUpdated?.(result.calendar)
    setDuplicateEvent(null)
    if (result.plannedActivity) {
      onPlannedActivityAdded?.(result.plannedActivity)
      setMessage(calendarPlanAddedMessage(
        result.plannedActivity.planned_for,
        getLocalDateKey(new Date(), timeZone),
      ))
    } else {
      setMessage('Added to Context for the calendar event date.')
    }
  }

  async function disconnectCalendar() {
    setBusy(true)
    setError(null)
    setMessage(null)
    const response = await fetch('/api/calendar/disconnect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner_profile_id: ownerProfileId }),
    })
    const result = await response.json().catch(() => ({})) as CalendarDashboardData & { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(result.error || 'Could not disconnect calendar.')
      return
    }
    onCalendarUpdated?.(result)
  }

  if (!connection) {
    return <Card title={canManage ? role === 'care_partner' ? 'Connect their calendar' : 'Connect my calendar' : 'No linked calendar yet'}
      description={canManage ? 'Context can read calendar events. It does not change them.' : `${ownerName} can connect a calendar, or allow you to manage it from Settings.`}>
      {canManage && <div style={inset}>
        <Control label={busy ? 'Opening Google…' : 'Choose Google'} variant="primary" onClick={connectGoogleCalendar} disabled={busy} />
        {error && <p role="alert">{error}</p>}
      </div>}
    </Card>
  }

  return <Card title={role === 'care_partner' ? `${ownerName}’s calendar` : 'Calendar'}
    description="Google connected. Read only.">
    <div style={inset}>
      <p>{sectionIntro(displayEvents)}</p>
      <Control label={busy ? 'Syncing…' : 'Refresh'} onClick={syncCalendar} disabled={busy} />
      {displayEvents.length === 0 && <p>No calendar events today or tomorrow.</p>}
      {displayEvents.map(event => <div key={event.id}>
        <Row title={event.title} time={formatEventTime(event, timeZone)} timeFixed={!event.all_day}
          description={[formatEventDay(event, timeZone), event.location].filter(Boolean).join(' · ')}
          source={{ kind: 'appointment', label: 'Your Google calendar' }} />
        {duplicateEvent?.id === event.id && <Advisory tone="conflict" message="This looks like an existing Context task."
          limit="Keep one to avoid duplicate reminders, or keep both if they are separate."
          actions={<Control label="Keep both and add" wrap onClick={() => addCalendarEventToContext(event)} disabled={Boolean(eventBusy)} />} />}
        {canManage && <ActionPair
          primary={{ label: eventBusy === `add:${event.id}` ? 'Adding…' : 'Add to Context', wrap: true, disabled: Boolean(eventBusy), onClick: () => addCalendarEventToContext(event) }}
          secondary={{ label: eventBusy === `hide:${event.id}` ? 'Hiding…' : 'Hide', disabled: Boolean(eventBusy), onClick: () => hideCalendarEvent(event) }} />}
      </div>)}
      {canManage && <Control label="Calendar settings" pressed={settingsOpen} onClick={() => setSettingsOpen(current => !current)} />}
      {canManage && settingsOpen && <>
        <Control label="Change Google calendar" onClick={connectGoogleCalendar} disabled={busy} />
        <Control label="Disconnect calendar" onClick={disconnectCalendar} disabled={busy} />
      </>}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  </Card>
}
