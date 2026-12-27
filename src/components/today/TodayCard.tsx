'use client'

import { useState } from 'react'
import type { CalendarEvent, PlannedActivity } from '@/types'
import { buildTodayBands, todayItemDomId, type TodayItem } from '@/lib/today-view'
import { getUtcRangeForLocalDateKey } from '@/lib/dates'
import { controlsFor } from '@/lib/card-controls'
import { Band, BandCard, Card, CardActions, ChoiceGrid, Control, EmptyBand, MarkAttribution, Row, appointmentMarkAuthor, taskMarkAuthor, type BandTone, type CardAction } from './primitives'

type BandKey = BandTone
type TodayCardProps = {
  tasks: PlannedActivity[]
  events: CalendarEvent[]
  timeZone: string
  onTaskAction: (task: PlannedActivity, action: 'confirm' | 'not_now' | 'reopen' | 'in_progress' | 'stop_in_progress') => void
  onAppointmentMark: (eventId: string, state: 'attended' | 'did_not_attend' | null) => void
  onAppointmentReminder: (eventId: string, offsetMinutes: number) => void
  onAppointmentAddToContext: (eventId: string) => void
  onAppointmentHide: (eventId: string) => void
  onMove: (task: PlannedActivity) => void
  onMore: (task: PlannedActivity) => void
  openMoreId?: string | null
  onToggleMore?: (task: PlannedActivity) => void
  busyTaskIds?: string[]
  busyEventIds?: string[]
  openAppointmentActionId?: string | null
  onToggleAppointmentAction?: (eventId: string, action: 'reminder' | 'more') => void
  appointmentError?: string | null
  planError?: string | null
  hiddenAppointmentTitle?: string | null
  onUndoAppointmentHide?: () => void
}

const bandMeta: Record<BandKey, { label: string; count: (items: TodayItem[]) => string; note?: (items: TodayItem[]) => string }> = {
  progress: { label: 'In progress', count: items => String(items.length) },
  attention: { label: 'Needs attention', count: items => String(items.length), note: () => 'Still waiting from earlier. Nothing was lost.' },
  upcoming: { label: 'Upcoming', count: items => items.length ? `next ${items.length}` : '0' },
  later: { label: 'Later today', count: items => String(items.length) },
  completed: { label: 'Completed today', count: items => String(items.length) },
}

function localTime(value: string, timeZone: string) {
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone })
}

function taskTime(task: PlannedActivity, timeZone: string) {
  const clockLabel = (value: string) => new Date(`2000-01-01T${value}:00`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  if (task.reminder_window_start && task.reminder_window_end) return `${clockLabel(task.reminder_window_start)}–${clockLabel(task.reminder_window_end)}`
  const timestamp = taskTimestamp(task, timeZone)
  if (timestamp !== null) return localTime(new Date(timestamp).toISOString(), timeZone)
  return 'Any time'
}

function taskTimestamp(task: PlannedActivity, timeZone: string) {
  if (!task.expected_time) return null
  const [hour, minute] = task.expected_time.split(':').map(Number)
  const midnight = Date.parse(getUtcRangeForLocalDateKey(task.planned_for, timeZone).start)
  return midnight + (hour * 60 + minute) * 60 * 1000
}

function ItemRow({ item, timeZone, onTaskAction, onAppointmentMark, onAppointmentReminder,
  onAppointmentAddToContext, onAppointmentHide, onMove, onMore, openMoreId, onToggleMore,
  busyTaskIds, busyEventIds, openAppointmentActionId, onToggleAppointmentAction, now
}: Omit<TodayCardProps, 'tasks' | 'events' | 'appointmentError' | 'planError' | 'hiddenAppointmentTitle' | 'onUndoAppointmentHide'> & { item: TodayItem; now: number }) {
  if (item.kind === 'appointment') {
    const event = item.event
    const controls = controlsFor({ kind: 'appointment', owned_by_context: false, mark_state: event.mark_state,
      starts_at: event.starts_at, ends_at: event.ends_at, all_day: event.all_day }, now)
    const marked = event.mark_state === 'attended' || event.mark_state === 'did_not_attend'
    const toggle = (action: 'reminder' | 'more') => onToggleAppointmentAction?.(event.id, action)
    const onAction = (action: CardAction) => {
      if (action === 'attended' || action === 'did_not_attend') onAppointmentMark(event.id, action)
      if (action === 'move_reminder') toggle('reminder')
      if (action === 'more') toggle('more')
    }
    return <Row title={event.title} time={event.all_day ? 'Any time' : localTime(event.starts_at, timeZone)}
      timeFixed={!event.all_day} source={{ kind: 'appointment', label: 'Appointment · from Google Calendar' }}
      description={<>{event.location}{event.mark_state && <MarkAttribution author={appointmentMarkAuthor(event)} />}</>} actions={<>
        {marked ? <Control label="Undo" onClick={() => onAppointmentMark(event.id, null)} />
          : <CardActions item={{ type: 'appointment', owned_by_context: false, time_has_passed: controls.layout === 'appt_past' }}
            onAction={onAction} pending={busyEventIds?.includes(event.id)} />}
        {openAppointmentActionId === `reminder:${event.id}` && <div>
          <p>The Google Calendar event will not change.</p>
          <ChoiceGrid label="When should Context remind you?" selected={null} options={[
            { value: '15', label: '15 minutes before' }, { value: '30', label: '30 minutes before' },
            { value: '60', label: '1 hour before' }, { value: '120', label: '2 hours before' },
            { value: '1440', label: 'The night before' },
          ]} onSelect={value => onAppointmentReminder(event.id, Number(value))} />
        </div>}
        {openAppointmentActionId === `more:${event.id}` && <div>
          {event.html_link && <Control label="Open in Google Calendar" onClick={() => window.open(event.html_link!, '_blank', 'noopener,noreferrer')} />}
          <Control label="Add a Context reminder" onClick={() => onAppointmentAddToContext(event.id)} />
          <Control label="Hide this event" onClick={() => onAppointmentHide(event.id)} />
        </div>}
      </>} />
  }
  const task = item.task
  const done = task.status === 'confirmed' || task.mark_state === 'done'
  const onAction = (action: CardAction) => {
    switch (action) {
      case 'done': onTaskAction(task, 'confirm'); break
      case 'start': onTaskAction(task, 'in_progress'); break
      case 'stop': onTaskAction(task, 'stop_in_progress'); break
      case 'move': onMove(task); break
      case 'more': if (onToggleMore) onToggleMore(task); else onMore(task); break
    }
  }
  return <Row title={task.note?.trim() || task.label} time={taskTime(task, timeZone)} timeFixed={Boolean(task.expected_time)}
    description={done || task.mark_state ? <>
      {done && `Marked done${task.confirmed_at ? ` at ${localTime(task.confirmed_at, timeZone)}` : ''}`}
      <MarkAttribution author={taskMarkAuthor(task)} />
    </> : undefined}
    property={task.repeat_rule === 'none' ? undefined : `Repeats ${task.repeat_rule === 'daily' ? 'every day' : task.repeat_rule}`}
    actions={<>
      {done ? <Control label="Undo" onClick={() => onTaskAction(task, 'reopen')} />
        : <CardActions item={{ type: 'task', in_progress: task.mark_state === 'in_progress' }} onAction={onAction}
            pending={busyTaskIds?.includes(task.id)} />}
      {openMoreId === task.id && <div>
        <Control label="Edit" onClick={() => onMore(task)} />
        <Control label="Add a note" onClick={() => onMore(task)} />
      </div>}
    </>} />
}

export default function TodayCard({ tasks, events, timeZone, onTaskAction, onAppointmentMark, onAppointmentReminder, onAppointmentAddToContext, onAppointmentHide, onMove, onMore, openMoreId, onToggleMore, busyTaskIds, busyEventIds, openAppointmentActionId, onToggleAppointmentAction, appointmentError, planError, hiddenAppointmentTitle, onUndoAppointmentHide }: TodayCardProps) {
  const [now] = useState(() => Date.now())
  const items: TodayItem[] = [
    ...events.filter(event => !event.hidden_at).map(event => ({ kind: 'appointment' as const, event, time: event.all_day ? null : Date.parse(event.starts_at) })),
    ...tasks.map(task => ({ kind: 'task' as const, task, time: taskTimestamp(task, timeZone) })),
  ]
  const bands = buildTodayBands(items, now)
  const total = items.length
  const renderBand = (key: BandKey) => {
    const band = bands[key]
    if ((key === 'progress' || key === 'attention') && band.length === 0) return null
    const meta = bandMeta[key]
    return <Band key={key} tone={key} label={meta.label} count={meta.count(band)} note={meta.note?.(band)}>
      {band.length === 0 ? <EmptyBand tone={key}>{key === 'upcoming' ? <>Nothing in the next few hours.<br />The rest of your day is below.</> : key === 'later' ? (total === 0 ? <><strong>Nothing planned for today.</strong><br />Add something you would like Context to remember.</> : bands.completed.length === total ? <><strong>Today is complete.</strong><br />Everything you planned has been marked. Nothing is waiting.</> : 'Nothing else planned for today.') : key === 'completed' ? 'Nothing marked yet today.' : ''}</EmptyBand> : band.map(item => <BandCard id={todayItemDomId(item.kind, item.kind === 'task' ? item.task.id : item.event.id)} key={item.kind === 'task' ? `task-${item.task.id}` : `event-${item.event.id}`} tone={key}><ItemRow item={item} timeZone={timeZone} onTaskAction={onTaskAction} onAppointmentMark={onAppointmentMark} onAppointmentReminder={onAppointmentReminder} onAppointmentAddToContext={onAppointmentAddToContext} onAppointmentHide={onAppointmentHide} onMove={onMove} onMore={onMore} openMoreId={openMoreId} onToggleMore={onToggleMore} busyTaskIds={busyTaskIds} busyEventIds={busyEventIds} openAppointmentActionId={openAppointmentActionId} onToggleAppointmentAction={onToggleAppointmentAction} now={now} /></BandCard>)}
    </Band>
  }
  return <Card id="todays-plan" title="Today" right={`${total} items`} description="One list. Appointments and your own plans together.">
    {(['progress', 'attention', 'upcoming', 'later', 'completed'] as BandKey[]).map(renderBand)}
    {appointmentError && <p role="alert">{appointmentError}</p>}
    {planError && <p role="alert">{planError}</p>}
    {hiddenAppointmentTitle && onUndoAppointmentHide && <div>
      <p>{hiddenAppointmentTitle} was removed from Today. Your Google calendar was not changed.</p>
      <Control label="Undo" onClick={onUndoAppointmentHide} />
    </div>}
  </Card>
}
