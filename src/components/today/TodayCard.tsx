'use client'

import { useState } from 'react'
import type { CalendarEvent, PlannedActivity } from '@/types'
import { buildTodayBands, todayItemDomId, type TodayItem } from '@/lib/today-view'
import { getUtcRangeForLocalDateKey } from '@/lib/dates'
import { controlsFor } from '@/lib/card-controls'
import ActionBlock from './ActionBlock'
import { Band, BandCard, EmptyBand, type BandTone } from './Band'
import designTokens from '../../../docs/handoff/design-tokens.json'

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
  attention: { label: 'Needs attention', count: items => String(items.length), note: items => `${items.length === 1 ? 'One thing is' : `${items.length} things are`} waiting on an answer. Nothing was lost.` },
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

function CheckIcon() {
  return <svg aria-hidden="true" width={designTokens.button.control.iconSize} height={designTokens.button.control.iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="m8.2 12.2 2.6 2.6 5-5.4" /></svg>
}

function BellIcon() {
  return <svg aria-hidden="true" width={designTokens.button.control.iconSize} height={designTokens.button.control.iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
}

function XIcon() {
  return <svg aria-hidden="true" width={designTokens.button.control.iconSize} height={designTokens.button.control.iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></svg>
}

function AppointmentButton({ label, onClick, icon, level = '3', disabled = false }: { label: string; onClick: () => void; icon?: React.ReactNode; level?: '1' | '2' | '3'; disabled?: boolean }) {
  const { control, scale, levels } = designTokens.button
  const buttonLevel = levels[level]
  return <button type="button" onClick={onClick} disabled={disabled} style={{ minHeight: control.minHeight, padding: `0 ${control.paddingX}px`, borderRadius: control.radius, border: level === '1' ? 'none' : `1.5px solid ${buttonLevel.border}`, backgroundColor: buttonLevel.fill, color: buttonLevel.ink, fontSize: scale.standard.fontSize, fontWeight: scale.standard.weight, lineHeight: scale.standard.lineHeight, gap: control.gap }} className="flex w-full items-center justify-center whitespace-nowrap disabled:opacity-60 focus:outline-none focus:ring-4 focus:ring-sage-300/60">{icon}{label}</button>
}

function ItemRow({ item, timeZone, onTaskAction, onAppointmentMark, onAppointmentReminder, onAppointmentAddToContext, onAppointmentHide, onMove, onMore, openMoreId, onToggleMore, busyTaskIds, busyEventIds, openAppointmentActionId, onToggleAppointmentAction, now }: Omit<TodayCardProps, 'tasks' | 'events' | 'appointmentError' | 'planError' | 'hiddenAppointmentTitle' | 'onUndoAppointmentHide'> & { item: TodayItem; now: number }) {
  if (item.kind === 'appointment') {
    const event = item.event
    const busy = busyEventIds?.includes(event.id)
    const controls = controlsFor({ kind: 'appointment', owned_by_context: false, mark_state: event.mark_state, starts_at: event.starts_at, ends_at: event.ends_at, all_day: event.all_day }, now)
    const marked = event.mark_state === 'attended' || event.mark_state === 'did_not_attend'
    const card = designTokens.card
    const type = designTokens.card.type
    const pill = { fontSize: type.provenance.size, fontWeight: type.provenance.weight, color: designTokens.color.affirm.greenInk.value, backgroundColor: designTokens.color.affirm.greenSoft.value, border: `1px solid ${designTokens.color.affirm.greenBorder.value}`, borderRadius: designTokens.radius.chip, padding: card.pillPadding, whiteSpace: 'nowrap' as const }
    const arrangement = { minHeight: designTokens.button.control.minHeight, padding: `0 ${designTokens.button.control.paddingX}px`, borderRadius: designTokens.button.control.radius, border: `1.5px solid ${designTokens.button.levels['3'].border}`, backgroundColor: designTokens.button.levels['3'].fill, color: designTokens.button.levels['3'].ink, fontSize: designTokens.button.scale.standard.fontSize, fontWeight: designTokens.button.scale.standard.weight, lineHeight: designTokens.button.scale.standard.lineHeight, gap: designTokens.button.control.gap }
    const reminderOpen = openAppointmentActionId === `reminder:${event.id}`
    const moreOpen = openAppointmentActionId === `more:${event.id}`
    const toggle = (action: 'reminder' | 'more') => onToggleAppointmentAction?.(event.id, action)
    return <div style={{ padding: card.padding, borderRadius: card.radius }}>
      <div className="flex min-w-0 items-center justify-between" style={{ gap: designTokens.space.bandHeaderGap }}><span style={{ fontSize: event.all_day ? type.timeAny.size : type.timeFixed.size, fontWeight: event.all_day ? type.timeAny.weight : type.timeFixed.weight, color: event.all_day ? type.timeAny.color : type.timeFixed.color, whiteSpace: 'nowrap', flexShrink: 0 }}>{event.all_day ? 'Any time' : localTime(event.starts_at, timeZone)}</span><span style={pill}>Appointment · from Google Calendar</span></div>
      <div className="flex items-start" style={{ gap: designTokens.space.bandHeaderGap, marginTop: card.gapTitle }}><p className="min-w-0 flex-1 break-words" style={{ fontSize: type.title.size, fontWeight: type.title.weight, lineHeight: type.title.lineHeight, letterSpacing: type.title.tracking, color: type.title.color }}>{event.title}</p><span aria-hidden="true" className="shrink-0 text-warm-400">›</span></div>
      {event.location && <p style={{ marginTop: card.gapDetail, fontSize: type.detail.size, fontWeight: type.detail.weight, lineHeight: type.detail.lineHeight, color: type.detail.color }}>{event.location}</p>}
      {marked ? <div className="flex items-center justify-between" style={{ gap: designTokens.space.rowGap, marginTop: card.gapActions }}><p style={{ fontSize: type.detail.size, fontWeight: 600, color: type.detail.color }}>Answered</p><button type="button" onClick={() => onAppointmentMark(event.id, null)} style={arrangement} className="flex items-center justify-center whitespace-nowrap">Undo</button></div> : controls.layout === 'appt_past' ? <><p style={{ marginTop: card.gapActions, fontSize: type.detail.size, fontWeight: 600, color: type.title.color }}>Did this happen?</p><div className="grid grid-cols-2" style={{ gap: designTokens.space.rowGap, marginTop: card.gapTitle }}><AppointmentButton label="Yes" icon={<CheckIcon />} level="1" disabled={busy} onClick={() => onAppointmentMark(event.id, 'attended')} /><AppointmentButton label="No" icon={<XIcon />} disabled={busy} onClick={() => onAppointmentMark(event.id, 'did_not_attend')} /></div><button type="button" onClick={() => toggle('more')} style={{ ...arrangement, marginTop: designTokens.space.rowGap }} className="flex w-full items-center justify-center whitespace-nowrap">More options</button></> : <div className="grid grid-cols-2" style={{ gap: designTokens.space.rowGap, marginTop: card.gapActions }}><AppointmentButton label="Move reminder" icon={<BellIcon />} disabled={busy} onClick={() => toggle('reminder')} /><AppointmentButton label="More options" disabled={busy} onClick={() => toggle('more')} /></div>}
      {reminderOpen && <div className="mt-2 rounded-[14px] bg-cream-100 p-3" aria-label="Move reminder options"><p className="text-sm font-semibold text-warm-800">When should Context remind you?</p><p className="mt-1 text-xs text-warm-500">The Google Calendar event will not change.</p><div className="mt-2 grid grid-cols-2 gap-2">{[[15, '15 minutes before'], [30, '30 minutes before'], [60, '1 hour before'], [120, '2 hours before'], [1440, 'The night before']].map(([minutes, label]) => <button key={minutes} type="button" onClick={() => onAppointmentReminder(event.id, Number(minutes))} className="min-h-11 rounded-[14px] bg-white px-2 text-sm font-semibold text-warm-700">{label}</button>)}</div></div>}
      {moreOpen && <div className="mt-2 grid gap-2 rounded-[14px] bg-cream-100 p-3" aria-label="Calendar event options"><p className="text-sm font-semibold text-warm-800">Calendar event options</p>{event.html_link && <a href={event.html_link} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center rounded-[14px] bg-white px-3 text-sm font-semibold text-warm-700">Open in Google Calendar</a>}<button type="button" onClick={() => onAppointmentAddToContext(event.id)} className="min-h-11 rounded-[14px] bg-white px-3 text-sm font-semibold text-warm-700">Add a Context reminder</button><button type="button" onClick={() => onAppointmentHide(event.id)} className="min-h-11 rounded-[14px] bg-white px-3 text-sm font-semibold text-terracotta-700">Hide this event</button></div>}
    </div>
  }

  const task = item.task
  const busy = busyTaskIds?.includes(task.id)
  const card = designTokens.card
  const type = designTokens.card.type
  const done = task.status === 'confirmed' || task.mark_state === 'done'
  if (done) return <div style={{ padding: card.padding, borderRadius: card.radius }}>
    <div className="flex items-start" style={{ gap: designTokens.space.bandHeaderGap }}><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage-50 text-sage-700" aria-hidden="true">✓</span><div className="min-w-0 flex-1"><p className="break-words" style={{ fontSize: type.title.size, fontWeight: type.title.weight, lineHeight: type.title.lineHeight, letterSpacing: type.title.tracking, color: type.title.color }}>{task.note?.trim() || task.label}</p><p style={{ marginTop: card.gapDetail, fontSize: type.detail.size, fontWeight: type.detail.weight, lineHeight: type.detail.lineHeight, color: type.detail.color }}>Marked done{task.confirmed_at ? ` at ${localTime(task.confirmed_at, timeZone)}` : ''}</p></div><button type="button" onClick={() => onTaskAction(task, 'reopen')} style={{ minHeight: designTokens.button.control.minHeight, padding: `0 ${designTokens.button.control.paddingX}px`, borderRadius: designTokens.button.control.radius, border: `1.5px solid ${designTokens.button.levels['3'].border}`, backgroundColor: designTokens.button.levels['3'].fill, color: designTokens.button.levels['3'].ink, fontSize: designTokens.button.scale.standard.fontSize, fontWeight: designTokens.button.scale.standard.weight, lineHeight: designTokens.button.scale.standard.lineHeight }} className="flex shrink-0 items-center justify-center whitespace-nowrap">Undo</button>
    </div>
  </div>

  return <div style={{ padding: card.padding, borderRadius: card.radius }}>
    <div className="flex min-w-0 items-center" style={{ gap: designTokens.space.bandHeaderGap }}><span style={{ fontSize: task.expected_time ? type.timeFixed.size : type.timeAny.size, fontWeight: task.expected_time ? type.timeFixed.weight : type.timeAny.weight, color: task.expected_time ? type.timeFixed.color : type.timeAny.color, whiteSpace: 'nowrap', flexShrink: 0 }}>{taskTime(task, timeZone)}</span></div>
    <div className="flex items-start" style={{ gap: designTokens.space.bandHeaderGap, marginTop: card.gapTitle }}><p className="min-w-0 flex-1 break-words" style={{ fontSize: type.title.size, fontWeight: type.title.weight, lineHeight: type.title.lineHeight, letterSpacing: type.title.tracking, color: type.title.color }}><span className="sr-only">Your own task: </span>{task.note?.trim() || task.label}</p><span aria-hidden="true" className="shrink-0 text-warm-400">›</span></div>
    {task.repeat_rule !== 'none' && <p className="flex items-center" style={{ gap: card.propertyGap, marginTop: card.gapFlags, fontSize: type.property.size, fontWeight: type.property.weight, color: type.property.color }} aria-label={`Repeats ${task.repeat_rule}`}><span aria-hidden="true">↻</span>Repeats {task.repeat_rule === 'daily' ? 'every day' : task.repeat_rule}</p>}
    <><ActionBlock busy={busy} onDone={() => onTaskAction(task, 'confirm')} onProgress={() => onTaskAction(task, task.mark_state === 'in_progress' ? 'stop_in_progress' : 'in_progress')} progressActive={task.mark_state === 'in_progress'} onMove={() => onMove(task)} onMore={() => onToggleMore?.(task) ?? onMore(task)} />
      {openMoreId === task.id && <div className="mt-2 grid gap-2 rounded-[14px] bg-cream-100 p-2"><button type="button" onClick={() => onMore(task)} className="min-h-11 rounded-[14px] bg-white text-[17px] font-semibold text-warm-700">Edit</button><button type="button" onClick={() => onMore(task)} className="min-h-11 rounded-[14px] bg-white text-[17px] font-semibold text-warm-700">Add a note</button></div>}
    </>
  </div>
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
  return <section id="todays-plan" tabIndex={-1} className="rounded-[22px] border-2 border-cream-300 bg-white shadow-card focus:outline-none" aria-label="Today">
    <div className="border-b border-cream-200 px-[18px] pb-3 pt-[18px]"><div className="flex items-baseline gap-2"><h2 className="flex-1 font-serif text-[26px] font-bold text-warm-900">Today</h2><span className="text-[14px] font-semibold text-warm-500">{total} items</span></div><p className="mt-1 text-[13px] text-warm-500">One list. Appointments and your own plans together.</p></div>
    {(['progress', 'attention', 'upcoming', 'later', 'completed'] as BandKey[]).map(renderBand)}
    {appointmentError && <p role="alert" className="border-t border-clay-200 bg-clay-50 px-[18px] py-3 text-[14px] text-clay-700">{appointmentError}</p>}
    {planError && <p role="alert" className="border-t border-clay-200 bg-clay-50 px-[18px] py-3 text-[14px] text-clay-700">{planError}</p>}
    {hiddenAppointmentTitle && onUndoAppointmentHide && <div className="flex items-center gap-3 border-t border-cream-200 px-[18px] py-3"><p className="flex-1 text-[14px] text-warm-600">{hiddenAppointmentTitle} was removed from Today. Your Google calendar was not changed.</p><button type="button" onClick={onUndoAppointmentHide} className="min-h-11 rounded-[14px] border border-cream-300 bg-white px-4 text-[17px] font-semibold text-warm-700">Undo</button></div>}
  </section>
}
