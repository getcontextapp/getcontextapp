export type SupportLevel = 'light' | 'standard' | 'high'
export type ItemKind = 'task' | 'appointment' | 'event' | 'medication' | 'change' | 'duration'
export type DeliveryRung = 'anchor' | 'item' | 'change' | 'duration-80' | 'duration-end'
import { getLocalDateKey } from './dates'

export interface NotificationProfile {
  timezone: string
  supportLevel: SupportLevel
  taskPushBudget: number
  quietHours: { start: number; end: number }
  acceptedSupportLevel: boolean
  carePartnerAcceptedSupportLevel: boolean
}

export interface SchedulableItem {
  id: string
  kind: ItemKind
  title: string
  startsAt: string | null
  tier: 1 | 2 | 3
  expectedPeriod?: 'morning' | 'afternoon' | 'evening' | 'anytime'
  location?: string | null
  preparationMinutes?: number
  reminderOffsetMinutes?: number
  travelMinutes?: number
  durationMinutes?: number
  startedAt?: string | null
  allDay?: boolean
  multiDay?: boolean
  deadlineAt?: string | null
  workMinutes?: number
  recurring?: boolean
  completedOccurrencesBeforePush?: number
  doseWindowEndsAt?: string
  highRiskMedication?: boolean
  pushHistory?: string[]
  saveConfirmationConsumed?: boolean
  completedBeforePush?: boolean
  acknowledgedAt?: string | null
}

export interface Delivery {
  itemId: string
  fireAt: string
  rung: DeliveryRung
  tier: 1 | 2 | 3
  channelPreference: 'push'
  modalities: ['sound', 'visible']
  bodyTemplate: string
  itemTitle: string
  location: string | null
  startsAt: string | null
  leadMinutes: number | null
}

export function tierFor(item: Pick<SchedulableItem, 'kind' | 'startsAt' | 'location'>): 1 | 2 | 3 {
  if (item.kind === 'appointment' || item.kind === 'medication' || item.kind === 'change' || (item.kind === 'event' && Boolean(item.location))) return 1
  if (item.kind === 'task' && item.startsAt) return 2
  return 3
}

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
export const DELIVERY_POLL_LOOKBACK_MS = 6 * MINUTE
const ANCHORS = [8 * 60, 12 * 60, 20 * 60]

function iso(date: Date) { return date.toISOString() }
function localParts(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date)
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find(part => part.type === type)?.value ?? 0)
  return { year: value('year'), month: value('month'), day: value('day'), hour: value('hour'), minute: value('minute'), second: value('second') }
}

/** Convert a participant-local wall time without assuming every local day is 24 hours. */
export function localWallTime(dateKey: string, time: string, timezone = 'UTC') {
  const [year, month, day] = dateKey.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  const wanted = Date.UTC(year, month - 1, day, hour, minute, 0)
  let guess = new Date(wanted)
  for (let attempt = 0; attempt < 4; attempt++) {
    const actual = localParts(guess, timezone)
    const represented = Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute, actual.second)
    const correction = wanted - represented
    if (correction === 0) return guess
    guess = new Date(guess.getTime() + correction)
  }
  // A wall time in the spring-forward gap does not exist. Choose the first
  // valid local minute after it instead of shifting by a fixed UTC offset.
  const start = new Date(wanted - 14 * 60 * MINUTE)
  for (let offset = 0; offset <= 28 * 60; offset++) {
    const candidate = new Date(start.getTime() + offset * MINUTE)
    const actual = localParts(candidate, timezone)
    const key = `${actual.year}-${String(actual.month).padStart(2, '0')}-${String(actual.day).padStart(2, '0')}`
    if (key === dateKey && (actual.hour > hour || (actual.hour === hour && actual.minute >= minute))) return candidate
  }
  return guess
}

function atLocalDay(base: Date, minute: number, dayOffset = 0, timezone = 'UTC') {
  const localKey = getLocalDateKey(base, timezone)
  const shifted = new Date(`${localKey}T12:00:00Z`)
  shifted.setUTCDate(shifted.getUTCDate() + dayOffset)
  const targetKey = shifted.toISOString().slice(0, 10)
  const time = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
  return localWallTime(targetKey, time, timezone)
}
function candidate(item: SchedulableItem, at: Date, rung: DeliveryRung, body?: string): Delivery {
  const startsAt = item.startsAt ?? null
  return {
    itemId: item.id,
    fireAt: iso(at),
    rung,
    tier: item.tier,
    channelPreference: 'push',
    modalities: ['sound', 'visible'],
    bodyTemplate: body ?? `A gentle reminder: “${item.title}”.`,
    itemTitle: item.title,
    location: item.location ?? null,
    startsAt,
    leadMinutes: startsAt ? Math.max(0, Math.round((Date.parse(startsAt) - at.getTime()) / MINUTE)) : null,
  }
}
function inQuietHours(date: Date, profile: NotificationProfile) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: profile.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date)
  const hour = Number(parts.find(part => part.type === 'hour')?.value ?? 0)
  const minute = hour * 60 + Number(parts.find(part => part.type === 'minute')?.value ?? 0)
  return minute < profile.quietHours.start || minute >= profile.quietHours.end
}
function withinAllowedHours(date: Date, profile: NotificationProfile, item: SchedulableItem) {
  // Medication remains on its own safety line; it may be scheduled at a
  // participant-selected time even when that time is outside ordinary hours.
  return item.kind === 'medication' || !inQuietHours(date, profile)
}
function itemLead(item: SchedulableItem, profile: NotificationProfile) {
  if (item.reminderOffsetMinutes != null) return item.reminderOffsetMinutes
  if (item.kind === 'appointment' || (item.kind === 'event' && item.location)) return (item.travelMinutes ?? 0) + (item.preparationMinutes ?? 30) + 10
  if (item.kind === 'medication') return 15
  if ((item.workMinutes ?? 0) > 0 && (item.workMinutes ?? 0) < 10) return 15
  const base = (item.preparationMinutes ?? 0) > 0 ? 30 : 15
  return profile.supportLevel === 'high' ? base + 10 : base
}
function isAccepted(profile: NotificationProfile) {
  // Standard is the existing baseline schedule. Acceptance is required only
  // when moving into the higher-support schedule; a migrated standard profile
  // must not silently lose all reminders because the new fields are absent.
  return profile.supportLevel !== 'high' || (profile.acceptedSupportLevel && profile.carePartnerAcceptedSupportLevel)
}
function dedupeAndSort(deliveries: Delivery[]) {
  const seen = new Set<string>()
  return deliveries.filter(delivery => {
    const key = `${delivery.itemId}:${delivery.rung}:${delivery.fireAt}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).sort((a, b) => a.fireAt.localeCompare(b.fireAt))
}

export function scheduleFor(item: SchedulableItem, now: Date, profile: NotificationProfile): Delivery[] {
  if (!isAccepted(profile)) return []
  if (item.kind === 'change') return [candidate(item, now, 'change', `“${item.title}”.`)]
  if (item.kind === 'duration') {
    if (!item.startedAt || !item.durationMinutes || item.acknowledgedAt) return []
    const started = new Date(item.startedAt)
    const end = new Date(started.getTime() + item.durationMinutes * MINUTE)
    const output: Delivery[] = []
    if (item.durationMinutes > 30) {
      const eighty = new Date(started.getTime() + item.durationMinutes * 0.8 * MINUTE)
      if (eighty > now) output.push(candidate(item, eighty, 'duration-80', `About ${Math.max(1, Math.round((end.getTime() - eighty.getTime()) / MINUTE))} minutes left on “${item.title}”.`))
    }
    if (end > now) output.push(candidate(item, end, 'duration-end', `“${item.title}” is finished.`))
    for (let i = 1; i <= 4; i++) {
      const repeat = new Date(end.getTime() + i * 2 * MINUTE)
      if (repeat > now) output.push(candidate(item, repeat, 'duration-end', `“${item.title}” is finished.`))
    }
    return output.slice(0, 5)
  }
  if (item.allDay) return []
  if (item.recurring && (item.completedOccurrencesBeforePush ?? 0) >= 3) return []
  const effectiveStart = item.multiDay && item.deadlineAt ? item.deadlineAt : item.startsAt
  const effectiveTier = item.multiDay && item.deadlineAt && item.tier === 3 ? 2 : item.tier
  if (effectiveTier === 3 || !effectiveStart) return []
  if (item.completedBeforePush) return []
  const start = new Date(effectiveStart)
  if (start.getTime() - now.getTime() > 7 * DAY) return []
  const schedulable = effectiveTier === item.tier ? item : { ...item, tier: effectiveTier as 1 | 2 | 3 }
  if (item.kind === 'medication' && item.doseWindowEndsAt) {
    const end = new Date(item.doseWindowEndsAt).getTime()
    const available = Math.max(0, 2 - (item.pushHistory?.length ?? 0))
    return [start, new Date(start.getTime() + 15 * MINUTE)]
      .filter(fireAt => fireAt > now && fireAt.getTime() < end)
      .slice(0, available)
      .map(fireAt => candidate(schedulable, fireAt, 'item', `Please check “${item.title}”.`))
  }
  const output: Delivery[] = []
  const lead = itemLead(item, profile)
  const tMinus = new Date(start.getTime() - lead * MINUTE)
  const sameDay = getLocalDateKey(start, profile.timezone) === getLocalDateKey(now, profile.timezone)
  const startsOnLaterLocalDay = getLocalDateKey(start, profile.timezone) > getLocalDateKey(now, profile.timezone)
  const remaining = start.getTime() - now.getTime()
  const appointment = item.kind === 'appointment' || (item.kind === 'event' && Boolean(item.location))
  if (appointment && startsOnLaterLocalDay) {
    const evening = atLocalDay(start, 20 * 60, -1, profile.timezone)
    if (evening >= now) output.push(candidate(schedulable, evening, 'anchor', `Tomorrow: get ready for “${item.title}”.`))
    const morning = atLocalDay(start, 8 * 60, 0, profile.timezone)
    if (morning >= now) output.push(candidate(schedulable, morning, 'anchor', `Today: “${item.title}” is coming up.`))
  } else if (appointment && sameDay) {
    const morning = atLocalDay(start, 8 * 60, 0, profile.timezone)
    if (morning >= now) output.push(candidate(schedulable, morning, 'anchor', `Today: “${item.title}” is coming up.`))
  }
  if (tMinus > now && withinAllowedHours(tMinus, profile, item)) {
    output.push(candidate(schedulable, tMinus, 'item', `Get ready for “${item.title}”.`))
  } else if (remaining > (item.preparationMinutes ?? 0) * MINUTE && remaining < 2 * 60 * MINUTE && withinAllowedHours(now, profile, item)) {
    // Late-added item: deliver immediately while there is still time, never at
    // or after the item's start.
    output.push(candidate(schedulable, now, 'item', `“${item.title}” is at ${start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}, about ${Math.max(1, Math.round(remaining / MINUTE))} minutes from now.`))
  }
  if (item.kind === 'medication') {
    const repeat = new Date(start.getTime() + 15 * MINUTE)
    if (repeat > now) output.push(candidate(schedulable, repeat, 'item', `Please check “${item.title}”.`))
  }
  const lifetime = item.pushHistory?.length ?? 0
  const allowed = Math.max(0, 2 - lifetime - (item.saveConfirmationConsumed ? 1 : 0))
  const sorted = dedupeAndSort(output)
  const anchorRungs = sorted.filter(delivery => delivery.rung === 'anchor')
  if (allowed === 0) return anchorRungs
  const itemRungs = sorted.filter(delivery => delivery.rung !== 'anchor')
    .filter(delivery => item.kind === 'medication' || delivery.fireAt < start.toISOString())
  const allowedItems = item.kind === 'medication' ? itemRungs.slice(0, allowed) : itemRungs.slice(-allowed)
  return dedupeAndSort([...anchorRungs, ...allowedItems])
}

function anchorDelivery(items: SchedulableItem[], at: Date, timezone: string): Delivery | null {
  if (!items.length) return null
  const names = items.slice(0, 3).map(item => {
    const time = item.startsAt ? new Date(item.startsAt).toLocaleTimeString('en-US', { timeZone: timezone, hour: 'numeric', minute: '2-digit' }) : 'any time'
    return `“${item.title}” (${time})`
  })
  const extra = items.length > 3 ? ` and ${items.length - 3} more` : ''
  const item = items[0]
  return candidate({ ...item, id: items.map(i => i.id).join(',') }, at, 'anchor', `${names.join(', ')}${extra} are on your list.`)
}

export function scheduleDay(items: SchedulableItem[], now: Date, profile: NotificationProfile): Delivery[] {
  if (!isAccepted(profile)) return []
  const all: Delivery[] = []
  const doses = items.filter(item => item.kind === 'medication' && item.doseWindowEndsAt)
  const itemDeliveries = items.filter(item => !doses.includes(item)).flatMap(item => scheduleFor(item, now, profile))
  // Anchors orient the participant to all non-medication tasks for the day;
  // only Tier 2 items may also receive an individual T-minus push.
  const taskItems = items.filter(item => item.kind === 'task')
  const anchorMinutes = profile.supportLevel === 'light' ? [8 * 60, 20 * 60] : ANCHORS
  for (const minute of anchorMinutes) {
    const anchor = atLocalDay(now, minute, 0, profile.timezone)
    const anchorAllowed = minute === 20 * 60 || withinAllowedHours(anchor, profile, taskItems[0] ?? { kind: 'task' } as SchedulableItem)
    if (anchor < now || !anchorAllowed) continue
    const delivery = anchorDelivery(taskItems, anchor, profile.timezone)
    if (delivery) all.push(delivery)
  }
  const grouped = [...all, ...itemDeliveries].sort((a, b) =>
    a.fireAt.localeCompare(b.fireAt) || a.tier - b.tier || (a.rung === 'change' ? -1 : 1),
  )
  const result: Delivery[] = []
  let taskPushes = 0
  for (const delivery of grouped) {
    const previous = result[result.length - 1]
    if (previous && delivery.rung !== 'change' && previous.rung !== 'change' &&
      new Date(delivery.fireAt).getTime() - new Date(previous.fireAt).getTime() < 60 * MINUTE) continue
    if (delivery.rung === 'item' && delivery.tier === 2) {
      // Light support is intentionally anchor-led: it never emits individual
      // Tier 2 task pushes. Standard and High may, subject to the daily cap.
      if (profile.supportLevel === 'light') continue
      if (taskPushes >= profile.taskPushBudget) continue
      taskPushes++
    }
    result.push(delivery)
  }
  return dedupeAndSort([...result, ...doses.flatMap(item => scheduleFor(item, now, profile))])
}

export function deliveriesDueForPoll(
  items: SchedulableItem[],
  now: Date,
  profile: NotificationProfile,
  lookbackMs = DELIVERY_POLL_LOOKBACK_MS,
) {
  // The cron runs every five minutes, so it normally observes a delivery just
  // after its scheduled time. Recompute from the start of the polling window,
  // then retain only deliveries that are due now. Without this lookback,
  // scheduleFor/scheduleDay discard the just-passed delivery before the route
  // can send it.
  const windowStart = new Date(now.getTime() - lookbackMs)
  const activeItems = items.filter(item => !item.doseWindowEndsAt || Date.parse(item.doseWindowEndsAt) > now.getTime())
  return scheduleDay(activeItems, windowStart, profile).filter(delivery => {
    const fireAt = new Date(delivery.fireAt).getTime()
    const dose = activeItems.find(item => item.id === delivery.itemId && item.doseWindowEndsAt)
    return fireAt <= now.getTime() + (dose ? 0 : MINUTE) && fireAt > windowStart.getTime()
  })
}
