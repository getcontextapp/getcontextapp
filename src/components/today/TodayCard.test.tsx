import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import type { PlannedActivity } from '@/types'
import TodayCard from './TodayCard'

const date = '2026-12-22'
const now = Date.parse(`${date}T15:00:00Z`)
const noop = () => {}

function task(id: string, expectedTime: string | null, state?: PlannedActivity['mark_state'], startedAt?: string): PlannedActivity {
  return {
    id, label: id, household_id: 'h', created_by: 'p', assigned_to: 'p',
    category: 'custom', note: null, expected_time: expectedTime, planned_for: date,
    expected_period: expectedTime ? 'afternoon' : 'anytime', repeat_rule: 'none',
    series_id: null, moved_from_id: null, confirmed_activity_log_id: null,
    confirmed_at: null, status: state === 'done' ? 'confirmed' : 'planned',
    source: 'manual', mark_state: state, started_at: startedAt,
    created_at: `${date}T13:00:00Z`, updated_at: `${date}T13:00:00Z`,
  }
}

function render(tasks: PlannedActivity[]) {
  return renderToStaticMarkup(<TodayCard tasks={tasks} events={[]} timeZone="America/New_York" now={now}
    onTaskAction={noop} onAppointmentMark={noop} onAppointmentReminder={noop}
    onAppointmentAddToContext={noop} onAppointmentHide={noop} onMove={noop} onMore={noop} />)
}

const labels = ['In progress', 'Earlier today', 'The rest of today', 'Any time today', 'Finished today']

function renderedBands(markup: string) {
  return [...markup.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)]
    .map(match => match[1])
}

test('a full day shows the five Phase 2 bands in order', () => {
  const markup = render([
    task('running-later', '08:00', 'in_progress', `${date}T14:00:00Z`),
    task('running-first', '10:00', 'in_progress', `${date}T13:00:00Z`),
    task('earlier', '09:00'),
    task('evening', '18:00'),
    task('afternoon-one', '13:00'),
    task('afternoon-two', '14:00'),
    task('afternoon-three', '15:00'),
    task('untimed', null),
    task('finished', null, 'done'),
  ])
  assert.deepEqual(renderedBands(markup), labels)
  assert.ok(markup.indexOf('today-item-task-running-first') < markup.indexOf('today-item-task-running-later'))
  assert.ok(markup.indexOf('today-item-task-afternoon-three') < markup.indexOf('today-item-task-evening'))
  assert.ok(markup.indexOf('today-item-task-evening') < markup.indexOf('Any time today'))
  assert.doesNotMatch(markup, /This evening|Needs attention/)
  assert.equal((markup.match(/data-answered-rail=/g) ?? []).length, 1)
  assert.match(markup, /id="today-item-task-finished"[^>]*><span[^>]*data-answered-rail=/)
})

test('quiet and finished days retain both structural bands', () => {
  assert.deepEqual(renderedBands(render([])), ['The rest of today', 'Finished today'])
  const markup = render([task('done', null, 'done')])
  assert.deepEqual(renderedBands(markup), ['The rest of today', 'Finished today'])
  assert.match(markup, /Everything you planned has been marked/)
})

test('untimed work makes Any time today visible without creating an exception band', () => {
  assert.deepEqual(renderedBands(render([task('untimed', null)])),
    ['The rest of today', 'Any time today', 'Finished today'])
})
