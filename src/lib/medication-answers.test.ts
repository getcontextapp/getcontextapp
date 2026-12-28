import assert from 'node:assert/strict'
import test from 'node:test'
import { doseAnswers, doseWindow } from './medication-answers'

test('dose timing uses the participant clock and supports an explicit window', () => {
  const timing = { planned_for: '2026-12-28', expected_time: '09:00',
    reminder_window_start: '08:45', reminder_window_end: '09:30' }
  assert.deepEqual(doseWindow(timing, 'America/New_York'), {
    start: Date.parse('2026-12-28T13:45:00Z'), end: Date.parse('2026-12-28T14:30:00Z'),
  })
  assert.deepEqual(doseWindow({ planned_for: timing.planned_for, expected_time: '09:00' }, 'UTC'), {
    start: Date.parse('2026-12-28T09:00:00Z'), end: Date.parse('2026-12-28T09:30:00Z'),
  })
  assert.equal(doseWindow({ planned_for: timing.planned_for }, 'UTC'), null)
  assert.equal(new Set(doseAnswers).size, 4)
})
