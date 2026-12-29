import assert from 'node:assert/strict'
import test from 'node:test'
import { readPhotoItems } from './photo-items'

test('photo candidates preserve text and reject impossible dates and times', () => {
  assert.deepEqual(readPhotoItems([null, { title: ' ' },
    { title: 'Call the clinic', date: '2026-02-30', time: '25:00', kind: 'appointment', confidence: 2 },
    { title: 'Water plants', date: '2026-12-28', time: '14:30', kind: 'task', confidence: 0.7 },
  ]), [
    { title: 'Call the clinic', date: null, time: null, kind: 'appointment', confidence: null },
    { title: 'Water plants', date: '2026-12-28', time: '14:30', kind: 'task', confidence: 0.7 },
  ])
})
