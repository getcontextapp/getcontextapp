'use client'

import { useState } from 'react'
import type { CalendarEvent, PlannedActivity } from '@/types'
import { buildTodayBands, todayItemDomId, type TodayItem } from '@/lib/today-view'
import { doseAnswerLabels, doseWindow, type DoseAnswer } from '@/lib/medication-answers'
import { localWallTime } from '@/lib/notification-scheduler'
import { controlsFor } from '@/lib/card-controls'
import { Band, BandCard, CardActions, ChoiceGrid, Control, EmptyBand, Row, type BandTone, type CardAction } from './primitives'

import { Open } from '@/components/participant/Navigation'
import tokens from '../../../docs/handoff/design-tokens.json'
import { DayTimeline, NowMarker } from './DayTimeline'

type BandKey = BandTone
type TodayCardProps = {
  tasks: PlannedActivity[]
  doseStatus?: Record<string, DoseAnswer>
  onDoseSkip?: (id: string) => void
  pendingDoseId?: string
  events: CalendarEvent[]
  timeZone: string
  now?: number
  recapHref?: string
  onTaskAction: (task: PlannedActivity, action: 'confirm' | 'not_now' | 'reopen' | 'in_progress' | 'stop_in_progress') => void
  appointmentDetailsHref?: (eventId: string) => string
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

const bandOrder = ['progress', 'attention', 'upcoming', 'later', 'completed'] as const
const bandLabels = tokens.color.section.order
const optionalBands = new Set<BandKey>(['progress', 'attention', 'later'])

function emptyBandText(key: BandKey, total: number, finished: number) {
  if (key === 'completed') return 'Nothing marked yet today.'
  if (!total) return 'Nothing planned for today. Add something you would like Context to remember.'
  if (finished === total) return 'Everything you planned has been marked.'
  return 'Nothing else planned for a specific time today.'
}

function localTime(value: string, timeZone: string) {
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone }).replace(' ', '').toLowerCase()
}

function taskTime(task: PlannedActivity, timeZone: string) {
  const clockLabel = (value: string) => {
    const [hour, minute] = value.split(':').map(Number)
    return `${hour % 12 || 12}:${String(minute).padStart(2, '0')}${hour < 12 ? 'am' : 'pm'}`
  }
  if (task.reminder_window_start && task.reminder_window_end) return `${clockLabel(task.reminder_window_start)}–${clockLabel(task.reminder_window_end)}`
  const timestamp = taskTimestamp(task, timeZone)
  if (timestamp !== null) return localTime(new Date(timestamp).toISOString(), timeZone)
  return { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', anytime: 'Any time' }[task.expected_period]
}

function taskTimestamp(task: PlannedActivity, timeZone: string) {
  if (!task.expected_time) return null
  return localWallTime(task.planned_for, task.expected_time, timeZone).getTime()
}

function ItemRow({ item, timeZone, onTaskAction, appointmentDetailsHref, onAppointmentMark, onAppointmentReminder,
  onAppointmentAddToContext, onAppointmentHide, onMove, onMore, openMoreId, onToggleMore,
  busyTaskIds, busyEventIds, openAppointmentActionId, onToggleAppointmentAction, now, doseStatus, onDoseSkip, pendingDoseId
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
      if (action === 'more' && appointmentDetailsHref) window.location.assign(appointmentDetailsHref(event.id))
      else if (action === 'more') toggle('more')
    }
    return <Row timeline title={event.title} href={appointmentDetailsHref?.(event.id)} time={event.all_day ? 'Any time' : localTime(event.starts_at, timeZone)}
      timeFixed={!event.all_day} source={{ kind: 'appointment', label: 'Appointment · from Google Calendar' }}
      description={event.location} actions={<>
        {marked ? <>
          <Control label="Undo" onClick={() => onAppointmentMark(event.id, null)} />
          {appointmentDetailsHref && <div style={{ justifySelf: 'end', color: tokens.color.affirm.green.value }}>
            <Control label="More options ›" variant="bare" inheritInk compact onClick={() => window.location.assign(appointmentDetailsHref(event.id))} />
          </div>}
        </>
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
  if (task.category === 'medication') {
    const answer = doseStatus?.[task.id]
    const window = doseWindow(task, timeZone)
    const canSkip = !answer && task.status !== 'confirmed' && onDoseSkip && window && now >= window.start && now < window.end
    return <Row timeline title={task.note?.trim() || task.label} time={taskTime(task, timeZone)}
      description={answer ? doseAnswerLabels[answer] : task.status === 'confirmed' ? 'Previously marked' : undefined}
      actions={canSkip && <Control label="More options ›" variant="bare" disabled={pendingDoseId === task.id}
        onClick={() => onDoseSkip?.(task.id)} />} />
  }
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
  return <Row timeline title={task.note?.trim() || task.label} time={taskTime(task, timeZone)} timeFixed={Boolean(task.expected_time)}
    description={done ? `Marked done${task.confirmed_at ? ` at ${localTime(task.confirmed_at, timeZone)}` : ''}` : undefined}
    property={task.repeat_rule === 'none' ? undefined : `Repeats ${task.repeat_rule === 'daily' ? 'every day' : task.repeat_rule}`}
    actions={<>
      {done ? <>
        <Control label="Undo" onClick={() => onTaskAction(task, 'reopen')} />
        <div style={{ justifySelf: 'end', color: tokens.color.affirm.green.value }}>
          <Control label="More options ›" variant="bare" inheritInk compact onClick={() => onAction('more')} />
        </div>
      </> : <CardActions item={{ type: 'task', in_progress: task.mark_state === 'in_progress' }} onAction={onAction}
            pending={busyTaskIds?.includes(task.id)} />}
      {openMoreId === task.id && <div>
        <Control label="Edit" onClick={() => onMore(task)} />
        <Control label="Move to another time" onClick={() => onMove(task)} />
      </div>}
    </>} />
}

export default function TodayCard({ recapHref, appointmentDetailsHref, tasks, doseStatus = {}, onDoseSkip, pendingDoseId, events, timeZone, now: currentTime, onTaskAction, onAppointmentMark, onAppointmentReminder, onAppointmentAddToContext, onAppointmentHide, onMove, onMore, openMoreId, onToggleMore, busyTaskIds, busyEventIds, openAppointmentActionId, onToggleAppointmentAction, appointmentError, planError, hiddenAppointmentTitle, onUndoAppointmentHide }: TodayCardProps) {
  const [initialTime] = useState(() => Date.now())
  const now = currentTime ?? initialTime
  const items: TodayItem[] = [
    ...events.filter(event => !event.hidden_at).map(event => ({ kind: 'appointment' as const, event, time: event.all_day ? null : Date.parse(event.starts_at) })),
    ...tasks.map(task => ({ kind: 'task' as const, task: doseStatus[task.id] ? { ...task, status: 'confirmed' as const } : task, time: taskTimestamp(task, timeZone) })),
  ]
  const scheduled = buildTodayBands(items, now)
  const bands = {
    progress: [...scheduled.progress].sort((a, b) => {
      const started = (item: TodayItem) => item.kind === 'task' ? Date.parse(item.task.started_at ?? item.task.updated_at) : 0
      return started(a) - started(b)
    }),
    attention: scheduled.attention,
    upcoming: [...scheduled.upcoming, ...scheduled.later.filter(item => item.time !== null)],
    later: scheduled.later.filter(item => item.time === null),
    completed: scheduled.completed,
  }
  const total = items.length
  const renderBand = (key: BandKey) => {
    const band = bands[key]
    if (optionalBands.has(key) && band.length === 0) return null
    return <Band key={key} tone={key} label={bandLabels[bandOrder.indexOf(key)]}>
      {key === 'upcoming' && <NowMarker time={localTime(new Date(now).toISOString(), timeZone)} />}
      {band.length === 0 ? <EmptyBand tone={key}>{emptyBandText(key, total, bands.completed.length)}</EmptyBand>
        : band.map(item => {
          const id = todayItemDomId(item.kind, item.kind === 'task' ? item.task.id : item.event.id)
          return <BandCard id={id} key={id} tone={key} answered={key === 'completed'}>
            <ItemRow doseStatus={doseStatus} onDoseSkip={onDoseSkip} pendingDoseId={pendingDoseId} item={item} timeZone={timeZone} onTaskAction={onTaskAction} appointmentDetailsHref={appointmentDetailsHref} onAppointmentMark={onAppointmentMark}
              onAppointmentReminder={onAppointmentReminder} onAppointmentAddToContext={onAppointmentAddToContext}
              onAppointmentHide={onAppointmentHide} onMove={onMove} onMore={onMore}
              openMoreId={openMoreId} onToggleMore={onToggleMore} busyTaskIds={busyTaskIds} busyEventIds={busyEventIds}
              openAppointmentActionId={openAppointmentActionId} onToggleAppointmentAction={onToggleAppointmentAction} now={now} />
          </BandCard>
        })}
    </Band>
  }
  return <section id="todays-plan" aria-label="Today’s timeline">
    <DayTimeline>
      {bandOrder.map(renderBand)}
      {recapHref && <Band tone="later" label="This evening">
        <BandCard tone="later" id="daily-reflection">
          <Row timeline title="Tell Context about your day" time="Evening" description="It saves your recap."
            actions={<Open href={recapHref} label="Write it" />} />
        </BandCard>
      </Band>}
    </DayTimeline>
    {appointmentError && <p role="alert">{appointmentError}</p>}
    {planError && <p role="alert">{planError}</p>}
    {hiddenAppointmentTitle && onUndoAppointmentHide && <div>
      <p>{hiddenAppointmentTitle} was removed from Today. Your Google calendar was not changed.</p>
      <Control label="Undo" onClick={onUndoAppointmentHide} />
    </div>}
  </section>
}
