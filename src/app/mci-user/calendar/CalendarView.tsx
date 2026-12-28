'use client'

import { useEffect, useMemo, useState } from 'react'
import { addDays, buildUnifiedCalendarItems, startOfWeek } from '@/lib/unified-calendar'
import type { CalendarEvent, PlannedActivity } from '@/types'
import { ActionPair, Card, ChoiceGrid, Control } from '@/components/today/primitives'
import { Frame } from '@/components/daily-loop/Frame'
import { inset, writtenDate } from '@/components/daily-loop/frame-style'
import { DaySchedule } from '@/components/participant/DaySchedule'
import { Open, ParticipantNav } from '@/components/participant/Navigation'
import tokens from '../../../../docs/handoff/design-tokens.json'

type Props = {
  todayKey: string; timeZone: string; events: CalendarEvent[]; plans: PlannedActivity[];
  linkedPlanIds: string[]; connected: boolean; canManage: boolean; ownerProfileId: string;
  homeHref?: string; viewLabel?: string; futureCalendarEnabled?: boolean;
}

export default function CalendarView({ todayKey, timeZone, events, plans, linkedPlanIds, connected,
  canManage, ownerProfileId, homeHref = '/mci-user', viewLabel, futureCalendarEnabled = false }: Props) {
  const [view, setView] = useState<'week' | 'month'>('month')
  const [selected, setSelected] = useState(todayKey)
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
    {!shared && <ParticipantNav active="Find" />}
  </Frame>
}
