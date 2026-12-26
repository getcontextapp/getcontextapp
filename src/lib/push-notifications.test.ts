import assert from 'node:assert/strict'
import test from 'node:test'
import {
  isAllowedPushEndpoint,
  calendarEventIdFromMetadata,
  plannedActivityIdFromMetadata,
  shouldDisablePushSubscription,
} from './push-notifications'

test('retires push subscriptions only when the push service says they are gone', () => {
  assert.equal(shouldDisablePushSubscription(404), true)
  assert.equal(shouldDisablePushSubscription(410), true)
  assert.equal(shouldDisablePushSubscription(429), false)
  assert.equal(shouldDisablePushSubscription(500), false)
})

test('accepts known browser push services and rejects arbitrary endpoints', () => {
  assert.equal(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/example'), true)
  assert.equal(isAllowedPushEndpoint('https://web.push.apple.com/QM/example'), true)
  assert.equal(isAllowedPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/example'), true)
  assert.equal(isAllowedPushEndpoint('https://wns2-bl2p.notify.windows.com/w/?token=example'), true)
  assert.equal(isAllowedPushEndpoint('https://example.com/internal-callback'), false)
  assert.equal(isAllowedPushEndpoint('http://localhost:3000/private'), false)
})

test('uses a planned activity id to make a push actionable', () => {
  assert.equal(plannedActivityIdFromMetadata({ planned_activity_id: 'task-123' }), 'task-123')
})

test('uses a calendar event id to target the imported Today item', () => {
  assert.equal(calendarEventIdFromMetadata({ calendar_event_id: 'event-456' }), 'event-456')
  assert.equal(calendarEventIdFromMetadata({ calendar_event_id: 456 }), null)
})

test('keeps notifications without a task non-actionable', () => {
  assert.equal(plannedActivityIdFromMetadata(), null)
  assert.equal(plannedActivityIdFromMetadata({ planned_activity_id: 123 }), null)
  assert.equal(plannedActivityIdFromMetadata({ planned_activity_id: '' }), null)
})
