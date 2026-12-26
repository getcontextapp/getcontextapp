import test from 'node:test'
import assert from 'node:assert/strict'
import { controlsFor } from './card-controls'

const now = Date.parse('2026-09-23T15:00:00Z')

test('tasks keep the same controls after their time passes', () => {
  assert.deepEqual(controlsFor({ kind: 'task', starts_at: '2026-09-23T10:00:00Z' }, now), { layout: 'task', state: 'idle' })
})

test('appointments use their end time to decide whether the outcome is answerable', () => {
  assert.equal(controlsFor({ kind: 'appointment', starts_at: '2026-09-23T14:00:00Z', ends_at: '2026-09-23T16:00:00Z' }, now).layout, 'appt_future')
  assert.equal(controlsFor({ kind: 'appointment', starts_at: '2026-09-23T14:00:00Z', ends_at: '2026-09-23T14:30:00Z' }, now).layout, 'appt_past')
})

test('provider and Context-owned future appointments offer different move actions', () => {
  assert.deepEqual(controlsFor({ kind: 'appointment', starts_at: '2026-09-24T14:00:00Z', owned_by_context: false }, now), { layout: 'appt_future', move: 'move_reminder' })
  assert.deepEqual(controlsFor({ kind: 'appointment', starts_at: '2026-09-24T14:00:00Z', owned_by_context: true }, now), { layout: 'appt_future', move: 'move' })
})

test('answered rows and care partners are read-only', () => {
  assert.deepEqual(controlsFor({ kind: 'appointment', mark_state: 'did_not_attend' }, now), { layout: 'none' })
  assert.deepEqual(controlsFor({ kind: 'task' }, now, 'care_partner'), { layout: 'none' })
})

test('appointments never gain task-only in-progress controls', () => {
  assert.deepEqual(
    controlsFor({ kind: 'appointment', starts_at: '2026-09-23T10:00:00Z', ends_at: '2026-09-23T11:00:00Z', owned_by_context: false, mark_state: 'in_progress' }, now),
    { layout: 'appt_past' },
  )
})
