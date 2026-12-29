import assert from 'node:assert/strict'
import test from 'node:test'
import { deliveriesDueForPoll, scheduleDay, scheduleFor, type NotificationProfile, type SchedulableItem } from './notification-scheduler'

const NOW = new Date('2026-09-26T12:00:00.000Z')
const profile: NotificationProfile = {
  timezone: 'UTC',
  supportLevel: 'standard',
  taskPushBudget: 3,
  quietHours: { start: 7 * 60, end: 20 * 60 },
  acceptedSupportLevel: true,
  carePartnerAcceptedSupportLevel: true,
}

function task(overrides: Partial<SchedulableItem> = {}): SchedulableItem {
  return {
    id: 'task-1',
    kind: 'task',
    title: 'Call the pharmacy',
    startsAt: '2026-09-26T15:00:00.000Z',
    tier: 2,
    ...overrides,
  }
}

test('1. never delivers at or after the due time', () => {
  const item = task({ startsAt: NOW.toISOString() })
  assert.equal(scheduleFor(item, NOW, profile).some(d => d.fireAt >= item.startsAt!), false)
})

test('2. allows no more than two lifetime pushes', () => {
  const item = task({
    pushHistory: ['2026-09-25T08:00:00.000Z', '2026-09-26T08:00:00.000Z'],
  })
  assert.equal(scheduleFor(item, NOW, profile).filter(d => d.channelPreference === 'push').length, 0)
})

test('3. caps task-class pushes at three per day across items', () => {
  const items = [1, 2, 3, 4].map(index => task({ id: `task-${index}`, startsAt: `2026-09-26T${String(14 + index).padStart(2, '0')}:00:00.000Z` }))
  const deliveries = scheduleDay(items, NOW, profile).filter(d => d.channelPreference === 'push' && d.rung === 'item' && d.tier === 2)
  assert.ok(deliveries.length <= 3)
})

test('4. medication, appointments and changes are outside the task budget', () => {
  const items = [
    ...[1, 2, 3].map(index => task({ id: `task-${index}`, startsAt: `2026-09-26T${String(14 + index).padStart(2, '0')}:00:00.000Z` })),
    task({ id: 'med-1', kind: 'medication', tier: 1, startsAt: '2026-09-26T14:30:00.000Z' }),
    task({ id: 'appt-1', kind: 'appointment', tier: 1, startsAt: '2026-09-26T19:30:00.000Z' }),
    task({ id: 'change-1', kind: 'change', tier: 1, startsAt: '2026-09-26T19:00:00.000Z' }),
  ]
  const deliveries = scheduleDay(items, NOW, profile)
  assert.ok(deliveries.some(d => d.itemId === 'med-1'))
  assert.ok(deliveries.some(d => d.itemId === 'appt-1'))
  assert.ok(deliveries.some(d => d.itemId === 'change-1'))
  assert.ok(deliveries.filter(d => ['task-1', 'task-2', 'task-3'].includes(d.itemId)).length <= 3)
})

test('5. no two pushes are within thirty minutes', () => {
  const items = [
    task({ id: 'a', startsAt: '2026-09-26T15:00:00.000Z' }),
    task({ id: 'b', startsAt: '2026-09-26T15:20:00.000Z' }),
  ]
  const deliveries = scheduleDay(items, NOW, profile).filter(d => d.channelPreference === 'push').sort((a, b) => a.fireAt.localeCompare(b.fireAt))
  for (let i = 1; i < deliveries.length; i++) assert.ok(new Date(deliveries[i].fireAt).getTime() - new Date(deliveries[i - 1].fireAt).getTime() >= 30 * 60_000)
})

test('6. tier three items never receive an item-level push', () => {
  const item = task({ tier: 3 })
  assert.equal(scheduleFor(item, NOW, profile).filter(d => d.rung === 'item').length, 0)
})

test('7. tier two items in the same window merge into one delivery', () => {
  const items = [
    task({ id: 'a', title: 'Call pharmacy', startsAt: '2026-09-26T15:00:00.000Z' }),
    task({ id: 'b', title: 'Bring paperwork', startsAt: '2026-09-26T15:10:00.000Z' }),
  ]
  const deliveries = scheduleDay(items, NOW, profile).filter(d => d.rung === 'item')
  assert.equal(deliveries.length, 1)
  assert.match(deliveries[0].bodyTemplate, /Call pharmacy/)
})

test('8. anchor digest names three items and reports the remainder', () => {
  const items = [1, 2, 3, 4, 5].map(index => task({ id: `task-${index}`, title: `Task ${index}`, tier: 3, startsAt: null, expectedPeriod: 'anytime' }))
  const anchor = scheduleDay(items, NOW, profile).find(d => d.rung === 'anchor')
  assert.ok(anchor)
  assert.match(anchor!.bodyTemplate, /“Task 1” \(any time\), “Task 2” \(any time\), “Task 3” \(any time\) and 2 more/)
})

test('9. a T-minus delivery names exactly one item', () => {
  const item = task({ startsAt: '2026-09-26T12:30:00.000Z', preparationMinutes: 0 })
  const deliveries = scheduleFor(item, NOW, profile).filter(d => d.rung === 'item')
  assert.equal(deliveries.length, 1)
  assert.equal(deliveries[0].bodyTemplate.includes('and'), false)
})

test('10. support level cannot rise without both acceptances', () => {
  const high: NotificationProfile = { ...profile, supportLevel: 'high', acceptedSupportLevel: false, carePartnerAcceptedSupportLevel: false }
  assert.equal(scheduleFor(task({ tier: 1 }), NOW, high).some(d => d.tier === 1), false)
})

test('11. changes are immediate and not batched', () => {
  const item = task({ kind: 'change', title: 'Appointment moved from 2 PM to 3 PM', startsAt: '2026-09-26T15:00:00.000Z' })
  const deliveries = scheduleFor(item, NOW, profile)
  assert.equal(deliveries.length, 1)
  assert.equal(deliveries[0].rung, 'change')
  assert.equal(deliveries[0].fireAt, NOW.toISOString())
})

test('12. duration timers have at most five end repeats', () => {
  const item = task({ kind: 'duration', durationMinutes: 60, startedAt: NOW.toISOString() })
  assert.ok(scheduleFor(item, NOW, profile).filter(d => d.rung === 'duration-end').length <= 5)
})

test('13. ordinary deliveries stay within seven AM and eight PM', () => {
  const item = task({ startsAt: '2026-09-26T23:00:00.000Z' })
  for (const delivery of scheduleFor(item, NOW, profile)) {
    const hour = new Date(delivery.fireAt).getUTCHours()
    assert.ok(hour >= 7 && hour < 20)
  }
})

test('14. anchors are eight AM, noon and eight PM, never four PM', () => {
  const items = [task({ tier: 3, startsAt: null, expectedPeriod: 'anytime' })]
  const anchors = scheduleDay(items, NOW, profile).filter(d => d.rung === 'anchor')
  assert.deepEqual(anchors.map(d => d.fireAt.slice(11, 16)), ['12:00', '20:00'])
  assert.equal(anchors.some(d => d.fireAt.slice(11, 16) === '16:00'), false)
})

test('15. no due-now wording or zero-offset delivery is emitted', () => {
  const deliveries = scheduleFor(task({ startsAt: '2026-09-26T13:00:00.000Z' }), NOW, profile)
  const prohibited = ['due', 'now'].join(' ')
  assert.equal(deliveries.some(d => d.bodyTemplate.toLowerCase().includes(prohibited)), false)
  assert.equal(deliveries.some(d => d.fireAt === '2026-09-26T13:00:00.000Z'), false)
})

test('16. anchors use the participant timezone, not the server timezone', () => {
  const localProfile: NotificationProfile = { ...profile, timezone: 'America/Los_Angeles' }
  const items = [task({ id: 'untimed', tier: 3, startsAt: null })]
  const anchors = scheduleDay(items, new Date('2026-09-26T15:00:00.000Z'), localProfile)
    .filter(d => d.rung === 'anchor')
  // 8am PDT is 15:00Z; noon and 8pm follow at 19:00Z and 03:00Z next day.
  assert.deepEqual(anchors.map(d => d.fireAt), [
    '2026-09-26T15:00:00.000Z',
    '2026-09-26T19:00:00.000Z',
    '2026-09-27T03:00:00.000Z',
  ])
})

test('17. light support is anchor-led and does not emit Tier 2 pushes', () => {
  const light: NotificationProfile = { ...profile, supportLevel: 'light' }
  const items = [
    task({ id: 'timed', startsAt: '2026-09-26T15:00:00.000Z', tier: 2 }),
    task({ id: 'untimed', startsAt: null, tier: 3 }),
  ]
  const deliveries = scheduleDay(items, NOW, light)
  assert.equal(deliveries.some(d => d.rung === 'item' && d.tier === 2), false)
  assert.equal(deliveries.filter(d => d.rung === 'anchor').length, 1)
})

test('18. high support still requires both explicit acceptance records', () => {
  const high: NotificationProfile = { ...profile, supportLevel: 'high', acceptedSupportLevel: true, carePartnerAcceptedSupportLevel: false }
  assert.equal(scheduleDay([task({ id: 'timed', tier: 2 })], NOW, high).length, 0)
})

test('19. cancellation/change is immediate and remains outside task budget', () => {
  const item = task({ kind: 'change', title: '“Clinic” was cancelled', startsAt: null, tier: 1 })
  const delivery = scheduleFor(item, NOW, profile)
  assert.equal(delivery.length, 1)
  assert.equal(delivery[0].rung, 'change')
  assert.equal(delivery[0].fireAt, NOW.toISOString())
})

test('20. a five-minute poll catches a task reminder whose exact fire time just passed', () => {
  const pollTime = new Date('2026-09-26T14:46:00.000Z')
  const item = task({ startsAt: '2026-09-26T15:00:00.000Z', preparationMinutes: 0 })
  const deliveries = deliveriesDueForPoll([item], pollTime, profile)

  assert.equal(deliveries.length, 1)
  assert.equal(deliveries[0].fireAt, '2026-09-26T14:45:00.000Z')
  assert.equal(deliveries[0].itemId, item.id)
})

test('21. a five-minute poll catches an anchor whose exact fire time just passed', () => {
  const pollTime = new Date('2026-09-26T12:04:00.000Z')
  const item = task({ startsAt: null, expectedPeriod: 'anytime', tier: 3 })
  const deliveries = deliveriesDueForPoll([item], pollTime, profile)

  assert.equal(deliveries.length, 1)
  assert.equal(deliveries[0].rung, 'anchor')
  assert.equal(deliveries[0].fireAt, '2026-09-26T12:00:00.000Z')
})

test('22. a person-selected appointment reminder offset replaces the learned lead time', () => {
  const item = task({
    kind: 'appointment',
    tier: 1,
    location: 'Clinic',
    startsAt: '2026-09-26T15:00:00.000Z',
    reminderOffsetMinutes: 60,
  })
  const delivery = scheduleFor(item, NOW, profile).find(candidate => candidate.rung === 'item')
  assert.equal(delivery?.fireAt, '2026-09-26T14:00:00.000Z')
})

test('23. all-day calendar items never receive an item-level push', () => {
  const item = task({ kind: 'event', tier: 1, allDay: true, startsAt: '2026-09-26T12:00:00.000Z' })
  assert.equal(scheduleFor(item, NOW, profile).some(delivery => delivery.rung === 'item'), false)
})


test('dose reminders use their own schedule and stop when the answer window closes', () => {
  const first = task({ id: 'dose-a', kind: 'medication', tier: 1,
    startsAt: '2026-09-26T14:30:00.000Z', doseWindowEndsAt: '2026-09-26T15:00:00.000Z' })
  const second = { ...first, id: 'dose-b', doseWindowEndsAt: '2026-09-26T14:40:00.000Z' }
  const doses = [first, second]
  const at = (time: string) => new Date(`2026-09-26T${time}:00.000Z`)
  assert.deepEqual(deliveriesDueForPoll(doses, at('14:29'), profile), [])
  assert.deepEqual(deliveriesDueForPoll(doses, at('14:31'), profile).map(d => d.itemId), ['dose-a', 'dose-b'])
  assert.deepEqual(deliveriesDueForPoll(doses, at('14:46'), profile).map(d => d.itemId), ['dose-a'])
  assert.deepEqual(deliveriesDueForPoll([{ ...first, doseWindowEndsAt: at('14:46').toISOString() }], at('14:46'), profile), [])
})
