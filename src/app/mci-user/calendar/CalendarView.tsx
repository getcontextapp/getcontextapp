'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { addDays, buildUnifiedCalendarItems, startOfWeek } from '@/lib/unified-calendar'
import type { CalendarEvent, PlannedActivity } from '@/types'
import { ActionPair, Card, ChoiceGrid, Control } from '@/components/today/primitives'
import { Frame } from '@/components/daily-loop/Frame'
import { inset, writtenDate } from '@/components/daily-loop/frame-style'
import { DaySchedule } from '@/components/participant/DaySchedule'
import { Open } from '@/components/participant/Navigation'
import tokens from '../../../../docs/handoff/design-tokens.json'

import { useRouter } from 'next/navigation'
import { getLocalDateKey } from '@/lib/dates'
import { todayItems, todayItemDomId } from '@/lib/today-view'
import { Band, BandCard, DayTimeline } from '@/components/today/primitives'
import EditTaskSheet from '@/components/mci/EditTaskSheet'
import { TodayItemRow } from '@/components/today/TodayCard'
import { useDeviceTimeZone } from '@/components/participant/DeviceTimeZone'

type Props = {
  todayKey: string; timeZone: string; events: CalendarEvent[]; plans: PlannedActivity[];
  linkedPlanIds: string[]; connected: boolean; canManage: boolean; ownerProfileId: string;
  homeHref?: string; viewLabel?: string; futureCalendarEnabled?: boolean;
}

function SharedCalendarView({ todayKey, timeZone, events, plans, linkedPlanIds, connected,
  canManage, ownerProfileId, homeHref = '/mci-user', viewLabel, futureCalendarEnabled = false }: Props) {
  const [view, setView] = useState<'week' | 'month'>('month')
  const [pickedDay, setSelected] = useState<string | null>(null)
  const selected = pickedDay ?? todayKey
  const [freshEvents, setFreshEvents] = useState<CalendarEvent[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const localEvents = freshEvents ?? events
  const items = useMemo(() => buildUnifiedCalendarItems({
    events: localEvents, plans: plans.filter(plan => plan.status !== 'skipped'), linkedPlanIds, timeZone,
  }), [localEvents, plans, linkedPlanIds, timeZone])
  const selectedItems = items.filter(item => item.dateKey === selected)
  const weekStart = (date: string) => addDays(startOfWeek(addDays(date, -1)), 1)
  const monthStart = `${selected.slice(0, 7)}-01`
  const first = view === 'month' ? weekStart(monthStart) : weekStart(selected)
  const lastDay = new Date(`${monthStart}T12:00:00Z`)
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0)
  const leadingDays = new Date(`${addDays(monthStart, -1)}T12:00:00Z`).getUTCDay()
  const dayCount = view === 'month' ? Math.ceil((lastDay.getUTCDate() + leadingDays) / 7) * 7 : 7
  const days = Array.from({ length: dayCount }, (_, index) => addDays(first, index))
  const month = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${selected}T12:00:00Z`))
  const shared = homeHref === '/care-partner'

  useEffect(() => {
    if (!connected) return
    const controller = new AbortController()
    void fetch('/api/calendar/sync', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
      body: JSON.stringify({ owner_profile_id: ownerProfileId, future_days: futureCalendarEnabled ? 365 : 70 }),
    }).then(async response => {
      if (response.ok) {
        const result = await response.json()
        if (!controller.signal.aborted && result.events) setFreshEvents(result.events)
      }
    }).catch(() => undefined)
    return () => controller.abort()
  }, [connected, futureCalendarEnabled, ownerProfileId])

  function shift(direction: -1 | 1) {
    if (view === 'week') {
      setSelected(addDays(selected, direction * 7))
      return
    }
    const date = new Date(`${selected.slice(0, 7)}-01T12:00:00Z`)
    date.setUTCMonth(date.getUTCMonth() + direction)
    setSelected(date.toISOString().slice(0, 10))
  }

  async function connection(action: 'google/start' | 'disconnect' | 'sync') {
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/calendar/${action}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner_profile_id: ownerProfileId, future_days: futureCalendarEnabled ? 365 : 70 }),
      })
      if (!response.ok) throw new Error()
      if (action === 'disconnect') window.location.reload()
      else {
        const result = await response.json()
        if (action === 'google/start' && result.url) window.location.assign(result.url)
        if (action === 'sync' && result.events) setFreshEvents(result.events)
      }
    } catch {
      setError('Context could not update the connection. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <Frame title={month} back={shared ? homeHref : '/mci-user/find'}
    headerAction={<Open href={homeHref} label="Go to today" />}>
    {viewLabel && <p>{viewLabel}</p>}
    <ChoiceGrid label="Calendar view" selected={view}
      options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }] as const} onSelect={setView} />
    <section aria-label="Calendar" style={{ marginInline: -tokens.space.pageGutter }}>
      <div style={inset}>
        <ActionPair primary={{ label: `Previous ${view}`, wrap: true, onClick: () => shift(-1) }}
          secondary={{ label: `Next ${view}`, wrap: true, onClick: () => shift(1) }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(7, minmax(${tokens.target.standard}px, 1fr))`, overflowX: 'auto', minWidth: 0 }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span key={day} style={{ textAlign: 'center' }}>{day}</span>)}
        {days.map(date => {
          if (view === 'month' && !date.startsWith(selected.slice(0, 7))) return <span key={date} aria-hidden="true" />
          const hasPlans = items.some(item => item.dateKey === date)
          return <Control key={date} name={`${writtenDate(date)}${hasPlans ? ', has plans' : ''}`}
            label={<>{Number(date.slice(-2))}{hasPlans && <span aria-hidden="true" style={{ display: 'block' }}>▪</span>}</>}
            variant={selected === date ? 'selected' : 'secondary'} pressed={selected === date} compact onClick={() => setSelected(date)} />
        })}
      </div>
      <p style={{ padding: tokens.space.cardPadding }}>▪ A square shows a day with plans.</p>
    </section>
    <DaySchedule title={writtenDate(selected)} items={selectedItems} events={localEvents} past={selected < todayKey} />
    {!shared && <Open href={`/mci-user/day?date=${selected}`} label="Open this day" />}
    <details>
      <summary style={{ minBlockSize: tokens.target.standard }}>Google Calendar</summary>
      <Card title="Google Calendar" description={connected ? 'Connected. Your Google calendar stays the same.' : 'Connect to see your Google calendar here.'}>
        <div style={inset}>
          {canManage && <Control label={connected ? 'Change Google account' : 'Connect Google Calendar'} disabled={busy}
            onClick={() => void connection('google/start')} />}
          {canManage && connected && <Control label="Disconnect calendar" disabled={busy} onClick={() => void connection('disconnect')} />}
          {connected && <Control label="Check for new events" disabled={busy} onClick={() => void connection('sync')} />}
          {error && <p role="alert">{error}</p>}
        </div>
      </Card>
    </details>
  </Frame>
}

export default function CalendarView(props: Props) {
  return props.homeHref === '/care-partner' ? <SharedCalendarView {...props} /> : <ParticipantCalendar {...props} />
}

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const { calendar, color, space, type, target } = tokens
const calendarViewKey = 'context-calendar-view'

function ParticipantCalendar({ todayKey, timeZone: fallback, events, plans, linkedPlanIds, connected, ownerProfileId, futureCalendarEnabled }: Props) {
  const router = useRouter()
  const timeZone = useDeviceTimeZone(fallback)
  const [view, setView] = useState<'month' | 'week'>('month')
  const [pickedDay, setPickedDay] = useState<string>()
  const [editing, setEditing] = useState<PlannedActivity | null>(null)
  const [moreId, setMoreId] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [now] = useState(() => Date.now())
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => {
    queueMicrotask(() => {
      try {
        if (sessionStorage.getItem(calendarViewKey) === 'week') setView('week')
      } catch {}
    })
  }, [])

  function switchView() {
    const next = view === 'month' ? 'week' : 'month'
    setView(next)
    try { sessionStorage.setItem(calendarViewKey, next) } catch {}
  }

  function selectDay(day: string) {
    setPickedDay(day)
    setMoreId(null)
  }

  const selected = pickedDay ?? todayKey
  const monday = addDays(startOfWeek(addDays(selected, -1)), 1)
  const monthStart = `${selected.slice(0, 7)}-01`
  const leading = (new Date(`${monthStart}T12:00:00Z`).getUTCDay() + 6) % 7
  const monthLength = new Date(Date.UTC(Number(selected.slice(0, 4)), Number(selected.slice(5, 7)), 0)).getUTCDate()
  const cells = Array.from({ length: view === 'week' ? 7 : Math.ceil((leading + monthLength) / 7) * 7 }, (_, index) => {
    if (view === 'week') return addDays(monday, index)
    const day = index - leading
    return day < 0 || day >= monthLength ? null : addDays(monthStart, day)
  })
  const activePlans = plans.filter(plan => ['planned', 'not_now', 'confirmed'].includes(plan.status)
    && !linkedPlanIds.includes(plan.id))
  useEffect(() => {
    if (!connected) return
    const controller = new AbortController()
    void fetch('/api/calendar/sync', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
      body: JSON.stringify({ owner_profile_id: ownerProfileId, future_days: futureCalendarEnabled ? 365 : 70 }),
    }).then(async response => {
      if (!response.ok) return
      const result = await response.json()
      if (!controller.signal.aborted && Array.isArray(result.events)) {
        router.refresh()
      }
    }).catch(() => undefined)
    return () => controller.abort()
  }, [connected, futureCalendarEnabled, ownerProfileId, router])
  const activeEvents = events.filter(event => !event.hidden_at && event.status === 'confirmed')
  const rows = todayItems(activePlans, activeEvents, timeZone)
  const dateOf = (item: typeof rows[number]) => item.time === null
    ? item.kind === 'task' ? item.task.planned_for : getLocalDateKey(new Date(item.event.starts_at), timeZone)
    : getLocalDateKey(new Date(item.time), timeZone)
  const daysWithPlans = new Set(rows.map(dateOf))
  const dayRows = rows.filter(item => dateOf(item) === selected)
    .sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity))
  const selectedDate = new Date(`${selected}T12:00:00Z`)
  const month = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(selectedDate)
  const weekLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${monday}T12:00:00Z`))
  const heading = view === 'week' ? `Week of ${weekLabel}` : month
  const dateLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(selectedDate)
  const appointmentHref = (id: string) => `/mci-user/appointments/${encodeURIComponent(id)}`
  const move = (id: string, kind: 'task' | 'event') => router.push(`/mci-user/move?${kind}=${encodeURIComponent(id)}`)

  function shiftPeriod(direction: -1 | 1) {
    if (view === 'week') {
      selectDay(addDays(selected, direction * 7))
      return
    }
    const date = new Date(`${monthStart}T12:00:00Z`)
    date.setUTCMonth(date.getUTCMonth() + direction)
    selectDay(date.toISOString().slice(0, 10))
  }

  async function mark(id: string, endpoint: string, payload: object, method: 'PATCH' | 'POST') {
    if (busy) return
    setBusy(id)
    setError('')
    try {
      const response = await fetch(endpoint, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (!response.ok) throw new Error()
      router.refresh()
    } catch {
      setError('Context could not save that answer. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  return <Frame layout="calendar" title={heading} back="/mci-user/find"
    headerAction={<Control label="Go to today" outline="faint" onClick={() => selectDay(todayKey)} />}>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: space.gap.related, marginBlockEnd: calendar.sectionGap }}>
      <Control label={`Previous ${view}`} outline="faint" height="comfortable" onClick={() => shiftPeriod(-1)} />
      <Control label={`Next ${view}`} outline="faint" height="comfortable" onClick={() => shiftPeriod(1)} />
    </div>
    <section aria-label="Calendar" onTouchStart={event => {
      const touch = event.touches[0]
      touchStart.current = { x: touch.clientX, y: touch.clientY }
    }} onTouchEnd={event => {
      const start = touchStart.current
      touchStart.current = null
      if (!start) return
      const end = event.changedTouches[0]
      const x = end.clientX - start.x
      const y = end.clientY - start.y
      if (Math.abs(x) >= target.standard && Math.abs(x) > Math.abs(y)) shiftPeriod(x < 0 ? 1 : -1)
    }} style={{ touchAction: 'pan-y' }}>
      <table aria-label={heading} style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'separate', borderSpacing: 0 }}>
        <thead><tr>{weekdays.map(day => <th key={day} scope="col" aria-label={day}
          style={{ color: color.text.muted.value, fontSize: type.scale.rowTitle.size, lineHeight: type.scale.rowTitle.lineHeight, paddingBlockEnd: space.gap.default }}>{day[0]}</th>)}</tr></thead>
        <tbody>{Array.from({ length: cells.length / 7 }, (_, row) => <tr key={row}>
          {cells.slice(row * 7, (row + 1) * 7).map((date, column) => {
            const hasPlans = Boolean(date && daysWithPlans.has(date))
            const chosen = date === selected
            return <td key={column} style={{ padding: 0, borderBlockEnd: `1px solid ${color.line.border.value}` }}>
              {date && <button type="button" aria-pressed={chosen} aria-label={`${writtenDate(date)}${hasPlans ? ', has plans' : ''}`}
                data-calendar-day={date} onClick={() => selectDay(date)}
                onKeyDown={event => {
                  if (event.key === 'PageUp' || event.key === 'PageDown') {
                    event.preventDefault()
                    const direction = event.key === 'PageUp' ? -1 : 1
                    shiftPeriod(direction)
                    requestAnimationFrame(() => document.querySelector<HTMLElement>('button[data-calendar-day][aria-pressed=true]')?.focus())
                  }
                }}
                style={{ display: 'grid', placeContent: 'center', justifyItems: 'center', minHeight: target.standard, width: '100%',
                  gap: space.gap.tight, lineHeight: type.scale.rowTitle.lineHeight, borderRadius: 0, borderInlineEnd: `1px solid ${color.line.border.value}`,
                  background: chosen ? color.affirm.green.value : color.surface.page.value,
                  color: chosen ? color.text.onDark.value : color.text.ink.value }}>
                <span style={{ textDecoration: 'underline' }}>{Number(date.slice(-2))}</span>
                <span aria-hidden="true" data-plan-marker={hasPlans || undefined} style={{ width: calendar.markerSize, height: calendar.markerSize,
                  background: hasPlans ? 'currentColor' : 'transparent' }} />
              </button>}
            </td>
          })}
        </tr>)}</tbody>
      </table>
    </section>
    <div style={{ paddingBlockStart: space.pageGutter }}>
      <p style={{ display: 'flex', alignItems: 'center', gap: space.gap.related, color: color.text.secondary.value,
        borderBlockStart: `1px solid ${color.line.border.value}`, paddingBlockStart: space.gap.loose, lineHeight: calendar.legendLineHeight }}>
        <span aria-hidden="true" style={{ width: calendar.markerSize, height: calendar.markerSize, flexShrink: 0, background: color.text.ink.value }} />
        A square shows a day with plans.
      </p>
      <div style={{ display: 'grid', paddingBlock: `${calendar.sectionGap}px ${space.gap.tight}px` }}>
        <Control label={view === 'month' ? 'Show one week at a time' : 'Show the whole month'} outline="faint-full"
          height="comfortable" onClick={switchView} />
      </div>
    </div>
    <section aria-label={dateLabel} style={{ marginInline: -space.pageGutter }}>
      <DayTimeline><Band tone="upcoming" label={dateLabel}>
        {dayRows.length ? dayRows.map(item => {
          const id = item.kind === 'task' ? item.task.id : item.event.id
          const answered = item.kind === 'task' ? item.task.status === 'confirmed' || item.task.mark_state === 'done'
            : item.event.mark_state === 'attended' || item.event.mark_state === 'did_not_attend'
          return <BandCard key={todayItemDomId(item.kind, id)} id={todayItemDomId(item.kind, id)} tone="upcoming" answered={answered}>
            <TodayItemRow item={item} now={now} timeZone={timeZone} openMoreId={moreId}
              busyTaskIds={busy ? [busy] : []} busyEventIds={busy ? [busy] : []}
              appointmentDetailsHref={appointmentHref}
              onTaskAction={(task, action) => void mark(task.id, '/api/planned-activities', { id: task.id, action }, 'PATCH')}
              onAppointmentMark={(eventId, state) => void mark(eventId, '/api/calendar/mark', { event_id: eventId, mark_state: state }, 'POST')}
              onToggleAppointmentAction={(eventId, action) => action === 'reminder' ? move(eventId, 'event') : router.push(appointmentHref(eventId))}
              onToggleMore={task => setMoreId(previous => previous === task.id ? null : task.id)}
              onMove={task => move(task.id, 'task')} onMore={task => { setEditing(task); setMoreId(null) }}
              onAppointmentReminder={(eventId, offset) => void mark(eventId, '/api/calendar/reminder', { event_id: eventId, offset_minutes: offset }, 'POST')}
              onAppointmentAddToContext={eventId => router.push(appointmentHref(eventId))}
              onAppointmentHide={eventId => router.push(appointmentHref(eventId))} />
          </BandCard>
        }) : <p style={{ gridColumn: 4, paddingInlineStart: space.gap.loose }}>Nothing planned for this day.</p>}
      </Band></DayTimeline>
      {error && <p role="alert" style={{ marginInline: space.pageGutter }}>{error}</p>}
    </section>
    {editing && <EditTaskSheet task={editing} onClose={() => setEditing(null)} onSaved={() => {
      setEditing(null)
      router.refresh()
    }} />}
  </Frame>
}
