import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import {
  SMS_OPT_OUT_FOOTER,
  SMS_HELP_REPLY,
  SMS_STOP_REPLY,
  SMS_START_REPLY,
  assertSingleGsm7Segment,
  buildDueReminderMessage,
  buildTMinusReminderMessage,
  buildInternalPersonalDailySummaryMessage,
  buildMorningPrompt,
  buildPersonalDailySummaryMessage,
  buildPendingPlanReminderMessage,
  buildContextRankNudgeMessage,
  isGsm7,
  itemPhrase,
  smsSegmentCount,
} from './sms-templates'
import { detectSmsOptOutIntent } from './sms'

const timed = (label: string, expected_time = '12:00') => ({ label, expected_time })

test('1. one timed item puts title before time', () => {
  const body = buildMorningPrompt('Fran', [timed('Go to clinic')])
  assert.match(body, /Today you have "Go to clinic" at 12pm\./)
})

test('2. two and three items join correctly and four are bounded', () => {
  assert.match(buildMorningPrompt('Fran', [timed('One'), timed('Two')]), /"One" at 12pm and "Two" at 12pm/)
  assert.match(buildMorningPrompt('Fran', [timed('One'), timed('Two'), timed('Three')]), /"One" at 12pm, "Two" at 12pm and "Three" at 12pm/)
  assert.doesNotMatch(buildMorningPrompt('Fran', [timed('1'), timed('2'), timed('3'), timed('4')]), /"4"/)
})

test('3. every item is wrapped in straight quotes', () => {
  const body = buildMorningPrompt('Fran', [timed('A “quoted” task')])
  assert.match(body, /"A "quoted" task"/)
  assert.doesNotMatch(body, /[“”]/)
})

test('4. titles never have ellipses or mid-word cuts', () => {
  const body = buildMorningPrompt('Fran', [timed('A very long title that ends at a word boundary')])
  assert.doesNotMatch(body, /\.\.\./)
  assert.doesNotMatch(body, /boundar\b/)
})

test('5. invented Reply with a plan copy is absent', () => {
  assert.doesNotMatch(buildMorningPrompt('Fran', [timed('Call clinic')]), /Reply with a plan/)
})

test('reflection links land on the Daily Reflection section', () => {
  const personal = buildPersonalDailySummaryMessage('Fran', 'Wednesday, September 24', [], 0, 'https://getcontextapp.com')
  const internal = buildInternalPersonalDailySummaryMessage('Fran', 'Wednesday, September 24', [], [], 'https://getcontextapp.com')
  for (const body of [personal, internal]) {
    assert.match(body, /getcontextapp\.com\/mci-user#daily-reflection/)
    assert.doesNotMatch(body, /getcontextapp\.com\/reflection(?:\s|$)/)
  }
})

test('6. greeting appears only on morning/evening templates', () => {
  assert.match(buildMorningPrompt('Fran', [timed('Call clinic')]), /^Good morning,/)
  assert.match(buildInternalPersonalDailySummaryMessage('Fran', 'Wednesday, September 24', [], [], 'https://getcontextapp.com'), /^Good evening,/)
})

test('7. midday and T-minus contain no greeting or name', () => {
  const midday = buildPendingPlanReminderMessage('Fran', [timed('Call clinic')])
  const due = buildDueReminderMessage('Fran', 'Call clinic at office', 'https://getcontextapp.com', 'mci_user', '12:00', 'office')
  assert.doesNotMatch(midday, /Fran|Good morning|Good evening/)
  assert.doesNotMatch(due, /Fran|Good morning|Good evening/)
})

test('T-minus uses the exact item, place, time, and minute template with no link', () => {
  const body = buildTMinusReminderMessage({
    item: 'Call the clinic',
    place: 'Peachtree Clinic',
    time: '14:30',
    minutes: 20,
  })
  assert.equal(body, '"Call the clinic" at Peachtree Clinic is at 2:30pm, in about 20 minutes.\nReply DONE when it is done.')
  assert.doesNotMatch(body, /https?:\/\/|getcontextapp\.com|open /i)
  assertSingleGsm7Segment(body)
})

test('T-minus rejects missing delivery facts instead of inventing copy', () => {
  assert.throws(() => buildTMinusReminderMessage({ item: 'Call', place: '', time: '2pm', minutes: 15 }), /requires an item, place, and time/)
  assert.throws(() => buildTMinusReminderMessage({ item: 'Call', place: 'Clinic', time: '2pm', minutes: 0 }), /positive whole-minute/)
})

test('8. shared itemPhrase always emits item before time', () => {
  assert.equal(itemPhrase(timed('Call clinic', '09:30')), '"Call clinic" at 9:30am')
})

test('9. times are compact lowercase', () => {
  const body = buildMorningPrompt('Fran', [timed('Call clinic', '12:00')])
  assert.match(body, /12pm/)
  assert.doesNotMatch(body, /12 pm|12:00pm|12:00 PM/)
})

test('10. empty tomorrow omits the Tomorrow label', () => {
  const body = buildInternalPersonalDailySummaryMessage('Fran', 'Wednesday, September 24', [{ label: 'Walk', occurred_at: '2026-09-24T18:00:00Z' }], [], 'https://getcontextapp.com')
  assert.doesNotMatch(body, /Tomorrow:/)
})

test('11. rendered bodies are GSM-7 and obey explicit segment budgets', () => {
  const morning = buildMorningPrompt('Fran', [timed('Call clinic')])
  const midday = buildPendingPlanReminderMessage('Fran', [{ id: 'abc', label: 'Call clinic', expected_time: null }])
  const tMinus = buildDueReminderMessage('Fran', 'Call clinic at office', 'https://getcontextapp.com', 'mci_user', '12:00', 'office', 15)
  const ranked = buildContextRankNudgeMessage('Fran', 'Call clinic', 'https://getcontextapp.com/today')
  for (const body of [morning, midday, tMinus, ranked]) assert.equal(isGsm7(body), true)
  // The required morning opt-out footer makes the approved body two segments.
  // The action messages remain one segment so they can be read at a glance.
  assert.equal(smsSegmentCount(morning), 2)
  for (const body of [midday, tMinus, ranked]) assertSingleGsm7Segment(body)
})

test('12. no rendered line ends with a colon', () => {
  const body = buildMorningPrompt('Fran', [timed('Call clinic')])
  assert.doesNotMatch(body, /:\s*(?:\n|$)/)
})

test('13. SMS body literals are confined to the template module', () => {
  const srcRoot = path.resolve(process.cwd(), 'src')
  const files: string[] = []
  function walk(dir: string) { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, entry.name); if (entry.isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(entry.name)) files.push(p) } }
  walk(srcRoot)
  const offenders = files.filter(file => !file.endsWith('sms-templates.ts') && !file.endsWith('sms-spec.test.ts') && (file.includes('/api/twilio/') || file.includes('/api/reminders/') || file.includes('/lib/twilio') || file.includes('/lib/research-followup') || file.includes('/lib/plan-update-intent'))).filter(file => {
    const text = fs.readFileSync(file, 'utf8')
    return /Reply STOP to stop these texts|Reply DONE when it is|Good morning,|Good evening,|Today you have|I do not see|Thank you\.|No problem\.|Okay\.|Please reply|I could not|Context SMS|This number is|Text plans naturally|Welcome to Context|Context had trouble/.test(text)
  })
  assert.deepEqual(offenders, [], `SMS body literals found outside templates: ${offenders.join(', ')}`)
})

test('opt-out detection remains exact', () => {
  assert.equal(detectSmsOptOutIntent('STOP'), 'clear')
  assert.equal(detectSmsOptOutIntent('START'), null)
  assert.equal(SMS_OPT_OUT_FOOTER, 'Reply STOP to stop these texts. START to turn them back on.')
  assert.equal(SMS_STOP_REPLY, 'Context SMS is paused. Reply START to receive messages again.')
  assert.equal(SMS_START_REPLY, 'Context SMS is on again. You will receive messages as usual.')
  assert.equal(SMS_HELP_REPLY, [
    'Text plans naturally, such as "Walk, call Mary, dinner."',
    'DONE: choose finished tasks.',
    'UNDO: move completed tasks back.',
    'DELETE: safely remove tasks.',
    'STATUS: see what is waiting.',
    'Dashboard: getcontextapp.com/mci-user?source=sms_link',
  ].join('\n'))
})
