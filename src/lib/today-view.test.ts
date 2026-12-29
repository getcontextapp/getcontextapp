import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTodayBands, chooseNowItem, taskDateInZone, todayItems, todayRowTime, todayItemDomId } from './today-view'
import type { CalendarEvent, PlannedActivity } from '@/types'

const task = (id: string, expectedTime: string | null, extra: Partial<PlannedActivity> = {}) => ({
  id, household_id: 'h', created_by: 'p', assigned_to: 'p', category: 'custom' as const,
  label: id, note: null, expected_period: expectedTime ? 'afternoon' as const : 'anytime' as const,
  expected_time: expectedTime, reminder_window_start: null, reminder_window_end: null,
  preparation_minutes: 0, repeat_rule: 'none' as const, series_id: null, moved_from_id: null,
  planned_for: '2026-09-23', status: 'planned' as const, confirmed_activity_log_id: null,
  confirmed_at: null, source: 'manual' as const, created_at: '2026-09-23T08:00:00Z',
  updated_at: '2026-09-23T08:00:00Z', ...extra,
}) as PlannedActivity

test('Today keeps fixed bands and caps Upcoming at three', () => {
  const bands = buildTodayBands([
    { kind: 'task', task: task('past', '08:00'), time: Date.parse('2026-09-23T08:00:00') },
    { kind: 'task', task: task('one', '10:00'), time: Date.parse('2026-09-23T10:00:00') },
    { kind: 'task', task: task('two', '11:00'), time: Date.parse('2026-09-23T11:00:00') },
    { kind: 'task', task: task('three', '12:00'), time: Date.parse('2026-09-23T12:00:00') },
    { kind: 'task', task: task('four', '13:00'), time: Date.parse('2026-09-23T13:00:00') },
    { kind: 'task', task: task('anytime', null), time: null },
  ], Date.parse('2026-09-23T09:00:00'))
  assert.deepEqual(bands.attention.map(item => item.kind === 'task' && item.task.id), ['past'])
  assert.deepEqual(bands.upcoming.map(item => item.kind === 'task' && item.task.id), ['one', 'two', 'three'])
  assert.deepEqual(bands.later.map(item => item.kind === 'task' && item.task.id), ['four', 'anytime'])
})

test('in-progress and completed items stay out of attention and upcoming', () => {
  const bands = buildTodayBands([
    { kind: 'task', task: task('progress', '08:00', { mark_state: 'in_progress' }), time: Date.parse('2026-09-23T08:00:00') },
    { kind: 'task', task: task('done', '08:30', { status: 'confirmed', mark_state: 'done' }), time: Date.parse('2026-09-23T08:30:00') },
  ], Date.parse('2026-09-23T09:00:00'))
  assert.deepEqual(bands.progress.map(item => item.kind === 'task' && item.task.id), ['progress'])
  assert.deepEqual(bands.completed.map(item => item.kind === 'task' && item.task.id), ['done'])
  assert.equal(bands.attention.length, 0)
})

test('notification deep links use stable Today item targets', () => {
  assert.equal(todayItemDomId('task', 'task-123'), 'today-item-task-task-123')
  assert.equal(todayItemDomId('appointment', 'event-456'), 'today-item-appointment-event-456')
})

test('a past task keeps its stored time across two loads, and an untimed task has no clock', () => {
  const zone = 'America/Los_Angeles'
  const loads = ['2026-09-24T01:38:00Z', '2026-09-24T01:40:00Z']
  for (const clock of loads) {
    const items = todayItems([task('Testing', '16:37'), task('Any time', null)], [], zone)
    const bands = buildTodayBands(items, Date.parse(clock))
    assert.deepEqual(bands.attention.map(item => todayRowTime(item, zone)), ['4:37pm'])
    assert.deepEqual(bands.later.map(item => todayRowTime(item, zone)), [''])
  }
})

test('a task window uses the same start for section placement and gutter', () => {
  const items = todayItems([task('Window', '10:00', {
    reminder_window_start: '08:30', reminder_window_end: '11:00',
  })], [], 'UTC')
  const now = Date.parse('2026-09-23T09:00:00Z')
  assert.deepEqual(buildTodayBands(items, now).attention.map(item => todayRowTime(item, 'UTC')), ['8:30am'])
})

test('Now prioritizes an unanswered dose, appointment, and task in that order', () => {
  const zone = 'UTC'
  const now = Date.parse('2026-09-23T08:46:00Z')
  const plans = [task('ordinary', '08:44'), task('dose', '08:30', { category: 'medication' })]
  const event = { id: 'event', starts_at: '2026-09-23T09:00:00Z', all_day: false } as CalendarEvent
  const selected = (events: CalendarEvent[], taken = false) =>
    chooseNowItem(todayItems(plans, events, zone, taken ? { dose: 'taken' } : {}), now, zone, 'p', true)
  assert.equal(selected([event])?.kind, 'task')
  const dose = selected([event])
  assert.equal(dose?.kind === 'task' && dose.task.id, 'dose')
  assert.equal(selected([event], true)?.kind, 'appointment')
  const next = selected([{ ...event, mark_state: 'attended' }], true)
  assert.equal(next?.kind === 'task' && next.task.id, 'ordinary')

  const timed = todayItems([task('boundary', '09:00')], [], zone)
  const chooseAt = (time: string) => chooseNowItem(timed, Date.parse(`2026-09-23T${time}:00Z`), zone, 'p', true)
  assert.equal(chooseAt('08:44'), undefined)
  assert.ok(chooseAt('08:45'))
  assert.ok(chooseAt('09:59'))
  assert.equal(chooseAt('10:00'), undefined)
})

test('a one-time Pacific plan converts to Eastern on reload without changing its instant', () => {
  const activity = task('Testing', '15:40', { scheduled_timezone: 'America/Los_Angeles' })
  const pacific = todayItems([activity], [], 'America/Los_Angeles')[0]
  const eastern = todayItems([activity], [], 'America/New_York')[0]
  assert.equal(todayRowTime(pacific, 'America/Los_Angeles'), '3:40pm')
  assert.equal(todayRowTime(eastern, 'America/New_York'), '6:40pm')
  assert.equal(pacific.time, eastern.time)
  const late = { ...activity, expected_time: '23:40' }
  assert.equal(taskDateInZone(late, 'America/New_York'), '2026-09-24')
})
