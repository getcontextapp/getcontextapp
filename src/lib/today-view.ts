import type { CalendarEvent, PlannedActivity } from '@/types'

export type TodayItem =
  | { kind: 'task'; task: PlannedActivity; time: number | null }
  | { kind: 'appointment'; event: CalendarEvent; time: number | null }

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
