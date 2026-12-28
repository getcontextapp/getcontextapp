import assert from 'node:assert/strict'
import test from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import type { CalendarEvent, PlannedActivity } from '@/types'
import { AddScreen, CaptureDraft, CheckScreen } from './CaptureDraft'
import { AppointmentScreen } from './AppointmentScreen'
import { MoveScreen } from './MoveScreen'

const noop = () => {}
const router: AppRouterInstance = {
  back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop,
}
const date = '2026-12-22'
const event = {
  id: 'appointment', title: 'Physiotherapy', location: 'Elm Street clinic',
  starts_at: `${date}T19:00:00Z`, ends_at: `${date}T20:00:00Z`, all_day: false,
} as CalendarEvent
const task = { id: 'task', label: 'Pay the water bill', note: null, planned_for: date,
  expected_period: 'anytime', expected_time: null } satisfies Partial<PlannedActivity>

function render(element: ReactNode) {
  return renderToStaticMarkup(<AppRouterContext.Provider value={router}>{element}</AppRouterContext.Provider>)
}

test('Add has a check action and voice entry with no save action', () => {
  const html = render(<CaptureDraft plannedFor={date}><AddScreen /></CaptureDraft>)
  assert.match(html, /Tell Context your plan.*Your plan.*Check it.*Speak instead.*Take a photo/)
  assert.doesNotMatch(html, /Yes, that|Save/)
})

test('Check opened without a draft has no confirmation action', () => {
  const html = render(<CaptureDraft plannedFor={date}><CheckScreen /></CaptureDraft>)
  assert.match(html, /Add a plan before checking it/)
  assert.doesNotMatch(html, /Yes, that/)
})

test('provider appointment switches from reminder controls to outcomes at its end', () => {
  const before = render(<AppointmentScreen event={event} timeZone="America/New_York" now={Date.parse(event.starts_at)} />)
  assert.match(before, /Physiotherapy.*2 in the afternoon.*Elm Street clinic.*Move reminder/)
  assert.doesNotMatch(before, /Did this happen|I went|>Move</)
  const after = render(<AppointmentScreen event={event} timeZone="America/New_York" now={Date.parse(event.ends_at!)} />)
  assert.match(after, /Did this happen\?.*>Yes<.*>No</)
  assert.doesNotMatch(after, /Move reminder/)
})

test('appointment renders a zero reminder offset as At the time', () => {
  const now = Date.parse(event.starts_at)
  const atTime = render(<AppointmentScreen event={{ ...event, reminder_offset_minutes: 0 }} timeZone="America/New_York" now={now} />)
  assert.match(atTime, /<dt>Reminder<\/dt><dd>At the time<\/dd>/)
  assert.doesNotMatch(atTime, />0(?:<| minutes)/)
  const noReminder = render(<AppointmentScreen event={{ ...event, reminder_offset_minutes: null }} timeZone="America/New_York" now={now} />)
  assert.doesNotMatch(noReminder, /<dt>Reminder<\/dt>/)
})

test('move opens with the day question only, while provider reminders use offsets', () => {
  const html = render(<MoveScreen task={task} today={date} />)
  assert.match(html, /Which day\?.*Later today.*Tomorrow.*Choose another date/)
  assert.doesNotMatch(html, /What time\?|Move it/)
  const reminder = render(<MoveScreen event={{ ...event, reminder_offset_minutes: null }} />)
  assert.match(reminder, /15 minutes before.*The night before.*Your Google calendar stays the same/)
  assert.doesNotMatch(reminder, /Which day\?/)
})
