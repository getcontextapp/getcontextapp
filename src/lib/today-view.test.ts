import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTodayBands, todayItemDomId } from './today-view'
import type { PlannedActivity } from '@/types'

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
