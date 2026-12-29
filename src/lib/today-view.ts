import type { CalendarEvent, PlannedActivity } from '@/types'
import { localWallTime } from './notification-scheduler'
import { validTimeZone } from './device-time-zone'
import { getLocalDateKey } from './dates'
import { doseWindow, type DoseAnswer } from './medication-answers'

export type TodayItem =
  | { kind: 'task'; task: PlannedActivity; time: number | null }
  | { kind: 'appointment'; event: CalendarEvent; time: number | null }

export function taskZone(task: Pick<PlannedActivity, 'scheduled_timezone'>, fallback: string) {
  return validTimeZone(task.scheduled_timezone) ?? fallback
}

export function taskTimeInZone(task: PlannedActivity, zone: string) {
  const clock = task.reminder_window_start ?? task.expected_time
  return clock ? localWallTime(task.planned_for, clock, taskZone(task, zone)).getTime() : null
}

export function taskDateInZone(task: PlannedActivity, zone: string) {
  const time = task.scheduled_timezone ? taskTimeInZone(task, zone) : null
  return time === null ? task.planned_for : getLocalDateKey(new Date(time), zone)
}

export function todayItems(tasks: PlannedActivity[], events: CalendarEvent[], zone: string, answers: Record<string, DoseAnswer> = {}): TodayItem[] {
  return [
    ...events.filter(event => !event.hidden_at).map(event => ({
      kind: 'appointment' as const, event, time: event.all_day ? null : Date.parse(event.starts_at),
    })),
    ...tasks.map(task => {
      return {
        kind: 'task' as const,
        task: answers[task.id] ? { ...task, status: 'confirmed' as const } : task,
        time: taskTimeInZone(task, zone),
      }
    }),
  ]
}

export function todayClock(time: number, zone: string) {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: zone })
    .format(time).replace(/\s/g, '').toLowerCase()
}

export function todayRowTime(item: TodayItem, zone: string) {
  return item.time === null ? '' : todayClock(item.time, zone)
}

const minute = 60_000
// Interim window from the preview review, pending Ibrahim's confirmation.
const nowLead = 15 * minute
const nowGrace = 60 * minute

export function chooseNowItem(items: TodayItem[], now: number, zone: string, ownerId: string, dosesLoaded: boolean) {
  const candidates = items.flatMap(item => {
    if (isCompleted(item) || isInProgress(item) || item.time === null) return []
    if (item.kind === 'task' && item.task.assigned_to && item.task.assigned_to !== ownerId) return []
    if (item.kind === 'task' && item.task.category === 'medication') {
      const window = doseWindow(item.task, zone)
      return dosesLoaded && item.task.assigned_to === ownerId && ['planned', 'not_now'].includes(item.task.status)
        && window && now >= window.start && now < window.end ? [{ item, priority: 0, time: window.start }] : []
    }
    return now >= item.time - nowLead && now < item.time + nowGrace
      ? [{ item, priority: item.kind === 'appointment' ? 1 : 2, time: item.time }] : []
  })
  return candidates.sort((left, right) => left.priority - right.priority
    || Math.abs(left.time - now) - Math.abs(right.time - now) || left.time - right.time)[0]?.item
}

export type TodayBands = {
  progress: TodayItem[]
  attention: TodayItem[]
  upcoming: TodayItem[]
  later: TodayItem[]
  completed: TodayItem[]
}

/** Stable DOM target used by notification and item-specific SMS deep links. */
export function todayItemDomId(kind: TodayItem['kind'], id: string) {
  return `today-item-${kind}-${id}`
}

function isCompleted(item: TodayItem) {
  return item.kind === 'task'
    ? item.task.status === 'confirmed' || item.task.mark_state === 'done'
    : item.event.mark_state === 'attended' || item.event.mark_state === 'did_not_attend'
}

function isInProgress(item: TodayItem) {
  return item.kind === 'task' && item.task.mark_state === 'in_progress'
}

function itemIsPast(item: TodayItem, now: number) {
  return item.time !== null && item.time < now && !isCompleted(item) && !isInProgress(item)
}

function sortByTime(left: TodayItem, right: TodayItem) {
  if (left.time === null && right.time !== null) return 1
  if (left.time !== null && right.time === null) return -1
  if (left.time !== null && right.time !== null && left.time !== right.time) return left.time - right.time
  const leftCreated = left.kind === 'task' ? left.task.created_at : left.event.created_at
  const rightCreated = right.kind === 'task' ? right.task.created_at : right.event.created_at
  return Date.parse(leftCreated) - Date.parse(rightCreated)
}

export function buildTodayBands(items: TodayItem[], now = Date.now()): TodayBands {
  const progress = items.filter(isInProgress).sort(sortByTime)
  const completed = items.filter(isCompleted).sort(sortByTime)
  const attention = items.filter(item => itemIsPast(item, now)).sort(sortByTime)
  const remaining = items.filter(item => !progress.includes(item) && !completed.includes(item) && !attention.includes(item))
  const timed = remaining.filter(item => item.time !== null).sort(sortByTime)
  return {
    progress,
    attention,
    upcoming: timed.slice(0, 3),
    later: [...timed.slice(3), ...remaining.filter(item => item.time === null)].sort(sortByTime),
    completed,
  }
}
