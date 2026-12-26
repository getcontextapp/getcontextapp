/**
 * The single source of truth for every participant-facing SMS body.
 * Keep sentence framing here; call sites may choose a template, never write
 * an outbound body themselves.
 */

export const SMS_DOMAIN = 'getcontextapp.com'
export const SMS_OPT_OUT_FOOTER = 'Reply STOP to stop these texts. START to turn them back on.'
export const SMS_UNKNOWN_NUMBER_REPLY = [
  'This number is not signed up with Context yet.',
  'Context helps older adults and care partners stay oriented with gentle reminders, simple check-ins, and daily summaries.',
  'Learn more or sign in here: https://getcontextapp.com',
].join('\n')
export const SMS_CARE_PARTNER_LIMIT_REPLY = [
  'This number is registered as a Context care partner.',
  'Care partner SMS is limited to updates and summaries right now. Activity confirmations must come from the MCI member.',
  `Open your care partner view here: ${dashboardLink('/care-partner')}`,
].join('\n')
export const SMS_HELP_REPLY = [
  'Text plans naturally, such as "Walk, call Mary, dinner."',
  'DONE: choose finished tasks.',
  'UNDO: move completed tasks back.',
  'DELETE: safely remove tasks.',
  'STATUS: see what is waiting.',
  'Dashboard: getcontextapp.com/mci-user?source=sms_link',
].join('\n')
export const SMS_STOP_REPLY = 'Context SMS is paused. Reply START to receive messages again.'
export const SMS_START_REPLY = 'Context SMS is on again. You will receive messages as usual.'
export const SMS_EMPTY_REPLY = 'Context received an empty message.'

const GSM7 = /^[\x00-\x7F\n\r@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞ\u001BÆæßÉ !"#¤%&'()*+,\-./0-9:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà^{}\\\[~\]|€]*$/

export function isGsm7(value: string) { return GSM7.test(value) }
export function smsSegmentCount(value: string) {
  if (isGsm7(value)) return value.length <= 160 ? 1 : Math.ceil(value.length / 153)
  return value.length <= 70 ? 1 : Math.ceil(value.length / 67)
}
export function assertSingleGsm7Segment(value: string) {
  if (!isGsm7(value) || smsSegmentCount(value) !== 1) throw new Error(`SMS must be one GSM-7 segment; got ${value.length} characters.`)
}

export function dashboardLink(path: '/mci-user' | '/care-partner' | '/today' = '/today') {
  return `${SMS_DOMAIN}${path}`
}
export function reflectionLink() {
  return `${SMS_DOMAIN}/mci-user#daily-reflection`
}
export function itemLink(itemId: string) { return `${SMS_DOMAIN}/i/${encodeURIComponent(itemId)}` }

export function normalizeSmsTitle(value: string) {
  return String(value ?? '')
    .replace(/[“”„‟]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Shortens only at a word boundary. It never adds an ellipsis. */
export function truncateSmsLabel(value: string, max = 42) {
  const normalized = normalizeSmsTitle(value)
  if (normalized.length <= max) return normalized
  const words = normalized.split(' ')
  let result = ''
  for (const word of words) {
    const next = result ? `${result} ${word}` : word
    if (next.length > max) break
    result = next
  }
  return result || normalized
}

export function quoteSmsItem(value: string, max = 42) {
  const unwrapped = normalizeSmsTitle(value).replace(/^"+|"+$/g, '').trim()
  return `"${truncateSmsLabel(unwrapped, max)}"`
}

export function formatSmsTime(value: string | null | undefined) {
  if (!value) return 'any time'
  const match = value.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i)
  if (!match) return value.replace(/\s+/g, '').replace(/AM|PM/gi, part => part.toLowerCase())
  let hour = Number(match[1])
  const minute = match[2] ? Number(match[2]) : 0
  const suffix = (match[3] ?? (hour >= 12 ? 'pm' : 'am')).toLowerCase()
  if (!match[3]) hour = hour % 12 || 12
  return minute === 0 ? `${hour}${suffix}` : `${hour}:${String(minute).padStart(2, '0')}${suffix}`
}

export type SmsPlanItem = { id?: string; label: string; note?: string | null; expected_time?: string | null; expected_period?: string | null }

export function itemPhrase(item: Pick<SmsPlanItem, 'label' | 'note' | 'expected_time'>, max = 42) {
  const title = item.note?.trim() || item.label
  const phrase = quoteSmsItem(title, max)
  const time = formatSmsTime(item.expected_time)
  return time === 'any time' ? `${phrase}, any time` : `${phrase} at ${time}`
}

function renderAndValidate(body: string) {
  if (/\bundefined\b|\bnull\b|\.\.\.|\r?\n\s*[^\n]*:\s*(?:\r?\n|$)/.test(body)) throw new Error('SMS contains an empty value or invalid truncation.')
  if (!isGsm7(body)) throw new Error('SMS contains non-GSM-7 characters.')
  return body
}

export function buildMorningPrompt(displayName: string, items: SmsPlanItem[] = []) {
  const greeting = `Good morning, ${truncateSmsLabel(displayName, 24)}.`
  const suffix = `Is there anything else for today? Reply here, like: 3pm call the clinic.\nOr open ${dashboardLink('/today')}\n\n${SMS_OPT_OUT_FOOTER}`
  const ordered = items.slice(0, 3)
  for (const count of [ordered.length, 2, 1, 0]) {
    const subset = ordered.slice(0, count)
    for (const max of [42, 30, 22, 16]) {
      const phrases = subset.map(item => itemPhrase(item, max))
      const joined = phrases.length <= 1 ? phrases[0] ?? '' : phrases.length === 2 ? `${phrases[0]} and ${phrases[1]}` : `${phrases.slice(0, -1).join(', ')} and ${phrases[phrases.length - 1]}`
      const line = subset.length ? `Today you have ${joined}.` : 'Nothing is scheduled today. Is there anything you want to do?'
      const invitation = subset.length ? suffix : `Reply here, like: 3pm call the clinic.\nOr open ${dashboardLink('/today')}\n\n${SMS_OPT_OUT_FOOTER}`
      const body = `${greeting}\n${line}\n${invitation}`
      if (isGsm7(body) && (count <= 1 || smsSegmentCount(body) <= 2)) return body
    }
  }
  return renderAndValidate(`${truncateSmsLabel(greeting, 20)}\nNothing is scheduled today.\n${dashboardLink('/today')}\n\n${SMS_OPT_OUT_FOOTER}`)
}

export function buildPendingPlanReminderMessage(displayName: string, pendingItems: SmsPlanItem[], _appUrl = '') {
  void displayName
  void _appUrl
  const item = pendingItems[0]
  if (!item) return renderAndValidate('Nothing is scheduled today.')
  const phrase = itemPhrase(item)
  return renderAndValidate(`${phrase} is on your list for today.\nReply DONE when it is finished, or open ${item.id ? itemLink(item.id) : dashboardLink('/today')}`)
}

export type TMinusSmsInput = {
  item: string
  place: string
  time: string
  minutes: number
}

/** The approved action-time backstop. It deliberately has no link or greeting. */
export function buildTMinusReminderMessage(input: TMinusSmsInput) {
  if (!Number.isInteger(input.minutes) || input.minutes <= 0) {
    throw new Error('T-minus SMS requires a positive whole-minute lead time.')
  }
  if (!normalizeSmsTitle(input.item)) {
    throw new Error('T-minus SMS requires an item, place, and time.')
  }
  const item = quoteSmsItem(input.item, 42)
  const place = truncateSmsLabel(input.place, 36)
  const time = formatSmsTime(input.time)
  if (!place || !time || time === 'any time') {
    throw new Error('T-minus SMS requires an item, place, and time.')
  }
  const body = renderAndValidate(`${item} at ${place} is at ${time}, in about ${input.minutes} minutes.\nReply DONE when it is done.`)
  assertSingleGsm7Segment(body)
  return body
}

export function buildDueReminderMessage(
  _displayName: string,
  detail: string,
  _appUrl: string,
  _role: 'mci_user' | 'care_partner' = 'mci_user',
  expectedTime?: string | null,
  place?: string | null,
  minutes = 15,
) {
  void _displayName
  void _appUrl
  void _role
  const title = detail.split(/\s+at\s+/i)[0]
  const location = place || detail.split(/\s+at\s+/i)[1]
  return buildTMinusReminderMessage({
    item: title,
    place: location ?? '',
    time: expectedTime ?? '',
    minutes,
  })
}

export function buildContextRankNudgeMessage(_displayName: string, detail: string, appUrl: string) {
  return renderAndValidate(`${quoteSmsItem(detail)} is on your list for today.\nReply DONE when it is finished, or open ${appUrl || dashboardLink('/today')}`)
}

export function buildScheduledReminderSms(input: TMinusSmsInput): string
/** @deprecated Pass structured T-minus data so the approved template can name the item, place, time, and lead. */
export function buildScheduledReminderSms(detail: string, _appUrl?: string): string
export function buildScheduledReminderSms(input: TMinusSmsInput | string, _appUrl = '') {
  void _appUrl
  if (typeof input !== 'string') return buildTMinusReminderMessage(input)
  const body = renderAndValidate(`${truncateSmsLabel(input, 118)}\nReply DONE when it is done.`)
  assertSingleGsm7Segment(body)
  return body
}

export function buildCarePartnerReminderFallback(memberName: string, detail: string) {
  return renderAndValidate(`Context could not reach ${truncateSmsLabel(memberName, 24)} about this reminder: ${normalizeSmsTitle(detail)}`)
}

export function buildResearchFollowupMessage(recipientName: string, day: number) {
  const first = truncateSmsLabel(recipientName, 24).split(/\s+/)[0] || 'there'
  return renderAndValidate(`Hi ${first}, this is Ibrahim from the Context memory-support app research team. You have reached Day ${day} of the pilot. Would you be available for a quick text chat or short phone call at a convenient time today? Reply with what works best for you.`)
}

export function buildPlanUpdateReply(note: string, timing: string) {
  return renderAndValidate(`Okay. I updated ${quoteSmsItem(note)} to ${normalizeSmsTitle(timing)} in today's Context plan.`)
}

export function smsNoWaiting() { return renderAndValidate(`I do not see anything waiting in today's plan. You can open Context here: ${dashboardLink('/today')}`) }
export function smsNoCompleted() { return renderAndValidate(`I do not see a completed planned item to undo today. You can open Context here: ${dashboardLink('/today')}`) }
export function smsNoTasks() { return renderAndValidate(`I do not see any tasks in today's Context plan. You can open Context here: ${dashboardLink('/today')}`) }
export function smsNoRepeating() { return renderAndValidate(`I do not see repeating tasks in today's Context plan.`) }
export function smsAlreadyDone(label: string) { return renderAndValidate(`Thank you. ${quoteSmsItem(label)} is already marked as done in Context.`) }
export function smsMarkedDone(label: string) { return renderAndValidate(`Thank you. I marked ${quoteSmsItem(label)} as done in Context.`) }
export function smsMovedBack(labels: string) { return renderAndValidate(`No problem. I moved ${labels} back to waiting in your Context plan.`) }
export function smsDeleted(labels: string) { return renderAndValidate(`Okay. I deleted ${labels} from today's Context plan.`) }
export function smsStoppedRepeating(labels: string) { return renderAndValidate(`Okay. I stopped repeating ${labels}. It will not come back tomorrow.`) }
export function smsKeptForLater(labels: string) { return renderAndValidate(`No problem. I left ${labels} in your Context plan for later.`) }
export function smsSetAside(labels: string) { return renderAndValidate(`Okay. I set ${labels} aside for today.`) }
export function smsActionError(action: 'changing' | 'saving') { return renderAndValidate(`I had trouble ${action} that task. Please open Context here: ${dashboardLink('/today')}`) }
export function smsNothingDeleted() { return renderAndValidate('I could not find those tasks anymore. Nothing was deleted.') }
export function smsDeletePrompt() { return renderAndValidate('Please reply YES to delete, or NO to keep it.') }
export function smsCancelled(action: 'delete' | 'stop') { return renderAndValidate(action === 'delete' ? 'Okay. I did not delete anything.' : 'Okay. I did not stop any repeating tasks.') }
export function smsReflectionSaveError() { return renderAndValidate('Context had trouble saving that reflection. Please try again in the app.') }
export function smsInvalidMoveSelection() { return renderAndValidate('Please reply with MOVE and the task numbers, for example: MOVE 1, 3.') }
export function smsSafeUpdateError() { return renderAndValidate(`I could not update that item safely. Nothing else was changed. Please open Context: ${dashboardLink('/today')}`) }
export function smsPendingChoice(labels: string[], actionLabel = 'finished') { return renderAndValidate(['I see a few things waiting:', ...labels.map((label, index) => `${index + 1}. ${normalizeSmsTitle(label)}`), `Reply with the number you ${actionLabel}, or open Context: ${dashboardLink('/today')}`].join('\n')) }
export function smsCompletedChoice(labels: string[]) { return renderAndValidate(['I see these completed today:', ...labels.map((label, index) => `${index + 1}. ${normalizeSmsTitle(label)}`), 'Reply with the number or numbers to move back to waiting.'].join('\n')) }
export function smsDeleteChoice(items: Array<{ label: string; status: string }>) { return renderAndValidate(['Which task should I delete?', ...items.map((item, index) => `${index + 1}. ${normalizeSmsTitle(item.label)} (${item.status})`), 'Reply with the number or numbers to delete, or say cancel.'].join('\n')) }
export function smsDeleteConfirm(labels: string[]) { return renderAndValidate([`Are you sure you want to delete ${labels.join(' and ')}?`, 'Reply YES to delete, or NO to keep it.'].join('\n')) }
export function smsStopRepeatChoice(labels: string[]) { return renderAndValidate(['Which repeating task should I stop?', ...labels.map((label, index) => `${index + 1}. ${normalizeSmsTitle(label)}`), 'Reply with the number or numbers, or say cancel.'].join('\n')) }
export function smsKeepPossible(itemLabel: string) { return renderAndValidate(`Okay. I will keep ${quoteSmsItem(itemLabel)} as a possible next step. Reply DONE when you finish it, or open Context to update your plan.`) }
export function smsNothingMoved() { return renderAndValidate('I could not find those waiting tasks anymore. Nothing was moved.') }
export function smsMovedToTomorrow(labels: string) { return renderAndValidate(`Okay. I moved ${labels} to tomorrow.`) }
export function smsReflectionSaved() { return renderAndValidate('Thank you. I saved that in your Daily Reflection.') }

export function buildReentryMessage(displayName: string, recentActivities: string[], cardTitle: string, cardBody: string, appUrl: string) {
  const activities = recentActivities.slice(0, 3).map(activity => quoteSmsItem(activity)).join(', ')
  return renderAndValidate([
    `${truncateSmsLabel(displayName, 24)}, Context here.`,
    `Before you stepped away you were: ${activities || 'not recording a plan'}.`,
    normalizeSmsTitle(cardTitle),
    truncateSmsLabel(cardBody, 240),
    `Open Context: ${appUrl}/today`,
  ].join('\n\n'))
}

export function buildDailySummaryMessage(carePartnerName: string, memberName: string, date: string, activities: Array<{ label: string; occurred_at: string }>, appUrl: string, timeZone?: string | null) {
  const lines = activities.slice(0, 8).map(activity => {
    const time = new Date(activity.occurred_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: timeZone || undefined }).replace(/\s/g, '').toLowerCase()
    return `${quoteSmsItem(activity.label)} at ${time}`
  })
  return renderAndValidate([
    `${truncateSmsLabel(carePartnerName, 24)}, here is ${truncateSmsLabel(memberName, 24)}'s day for ${date}:`,
    ...lines,
    activities.length ? '' : 'Today was quiet.',
    `Open Context: ${appUrl}/care-partner`,
  ].filter(Boolean).join('\n'))
}

export function buildPersonalDailySummaryMessage(displayName: string, date: string, activities: Array<{ label: string; occurred_at: string }>, _pendingCount: number, _appUrl: string, _timeZone?: string | null) {
  void _pendingCount
  void _appUrl
  void _timeZone
  const lines = activities.slice(0, 2).map(activity => quoteSmsItem(activity.label))
  const body = [
    `Good evening, ${truncateSmsLabel(displayName, 24)}. It is ${date.split(',')[0]}.`,
    lines.length ? `Today you did ${lines.join(' and ')}.` : 'Today was quiet.',
    `Tell Context about your day and it will save your recap.`,
    reflectionLink(),
  ].join('\n')
  return renderAndValidate(body)
}

export function buildPersonalWeeklySummaryMessage(dateLabel: string, completed: number, totalPlanned: number, appUrl: string) {
  return renderAndValidate([`Your Context weekly summary for ${dateLabel} is ready.`, totalPlanned > 0 ? `You completed ${completed} of ${totalPlanned} planned activities.` : 'No planned activities were recorded for the week.', `View your week: ${appUrl}/mci-user/weekly-summary`].join('\n\n'))
}

export function buildCarePartnerWeeklySummaryMessage(dateLabel: string, completed: number, totalPlanned: number, appUrl: string) {
  return renderAndValidate([`The Context weekly summary for ${dateLabel} is ready.`, totalPlanned > 0 ? `${completed} of ${totalPlanned} planned activities were completed.` : 'No planned activities were recorded for the week.', `View the summary: ${appUrl}/care-partner/weekly-summary`].join('\n\n'))
}

export function buildWelcomeMessage(displayName: string, role: 'mci_user' | 'care_partner') {
  const body = role === 'care_partner'
    ? [`Welcome to Context, ${displayName}.`, 'This is the Context text number. We will send gentle household updates and daily summaries here.', `Your care partner dashboard: ${dashboardLink('/care-partner')}`].join('\n\n')
    : [`Welcome to Context, ${displayName}. You can text this number naturally whenever you like.`, `Try: "Walk, call Mary, dinner" to add today's plans.`, 'Text DONE to choose finished tasks, UNDO to reopen one, DELETE to remove one safely, STATUS to see what is waiting, or HELP for this guide.', `Your dashboard: ${dashboardLink('/today')}`].join('\n\n')
  return renderAndValidate(body)
}

export function buildMorningFollowup(displayName: string) { return renderAndValidate(`Just checking in, ${displayName}.\nIf it helps, reply with one thing you want to do today, or open Context: ${dashboardLink('/today')}`) }
export function buildCarePartnerNoResponse(memberName: string) { return renderAndValidate(`Context has not received today's plan from ${memberName} yet.\nYou can check in when convenient or view Context: ${dashboardLink('/care-partner')}`) }
export function buildCarePartnerNoResponseAlert(memberName: string) { return renderAndValidate(`${truncateSmsLabel(memberName, 24)} has not responded to two Context reminders about today's list. Please check in when convenient.`) }
export function buildPlanSavedReply(count: number) { return renderAndValidate(`I added ${count === 1 ? '1 item' : `${count} items`} to today's Context plan. Open it here: ${dashboardLink('/today')}`) }
export function buildInboundAcknowledgement(label: string, expectedTime?: string | null) { return renderAndValidate(`Thanks, noted. ${itemPhrase({ label, expected_time: expectedTime })} is on your list for today.`) }

export function buildInternalPersonalDailySummaryMessage(displayName: string, date: string, activities: Array<{ label: string; occurred_at: string }>, pendingItems: Array<{ id: string; label: string; expected_time?: string | null }>, _appUrl: string) {
  void _appUrl
  const completed = activities.slice(0, 2).map(activity => quoteSmsItem(activity.label)).join(' and ')
  const tomorrow = pendingItems[0]
  const lines = [`Good evening, ${truncateSmsLabel(displayName, 24)}. It is ${date.split(',')[0]}.`, completed ? `Today you did ${completed}.` : 'Today was quiet.']
  if (tomorrow) lines.push(`Tomorrow you have ${itemPhrase(tomorrow)}.`)
  lines.push('Tell Context about your day and it will save your recap.', reflectionLink())
  return renderAndValidate(lines.join('\n'))
}

export function twiml(message: string) {
  const escaped = message.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escaped}</Message></Response>`
}
