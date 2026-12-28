import { answeredDoseIds } from '@/lib/medication-reminders'
/* eslint-disable @typescript-eslint/no-explicit-any -- Legacy Supabase SMS command rows are narrowed by the command handlers below. */
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { parseSmsPlanReply } from '@/lib/anthropic'
import { getLocalDateKey } from '@/lib/dates'
import { buildInboundAcknowledgement, detectSmsOptOutIntent, logSmsMessage, normalizePhone, twiml, SMS_UNKNOWN_NUMBER_REPLY, SMS_CARE_PARTNER_LIMIT_REPLY, SMS_HELP_REPLY, SMS_STOP_REPLY, SMS_START_REPLY, SMS_EMPTY_REPLY, smsNoWaiting, smsNoCompleted, smsNoTasks, smsNoRepeating, smsAlreadyDone, smsMarkedDone, smsMovedBack, smsDeleted, smsStoppedRepeating, smsKeptForLater, smsSetAside, smsActionError, smsNothingDeleted, smsDeletePrompt, smsCancelled, smsReflectionSaveError, smsInvalidMoveSelection, smsSafeUpdateError, smsPendingChoice, smsCompletedChoice, smsDeleteChoice, smsDeleteConfirm, smsStopRepeatChoice, smsKeepPossible, smsNothingMoved, smsMovedToTomorrow, smsReflectionSaved } from '@/lib/sms'
import { getSmsProfileMatch } from '@/lib/household-links'
import { trackEvent } from '@/lib/analytics'
import { addDaysToKey } from '@/lib/task-scheduling'
import { ensureNextOccurrence, ensureRepeatOccurrencesForDate, findMatchingRepeatFamily, findMatchingRepeatOccurrence, retireRepeatFamily } from '@/lib/task-scheduling-server'
import { saveReflectionInput } from '@/lib/reflections'
import { findPlanUpdateIntent, formatPlanUpdateReply } from '@/lib/plan-update-intent'
import { shouldSaveSmsAsReflectionReply } from '@/lib/sms-reflection-guard'
import { rankedNudgeReplyAction } from '@/lib/context-rank-nudges'
import {
  extractDeleteTarget,
  extractDoneTarget,
  extractStopRepeatingTarget,
  findBestSmsTaskMatches,
  isClearNewSmsIntent,
  isStopRepeatingCommand,
} from '@/lib/sms-command-intent'
import type { ActivityCategory, ExpectedPeriod, PlannedActivity } from '@/types'

function xmlResponse(message: string) {
  return new NextResponse(twiml(message), {
    headers: { 'Content-Type': 'text/xml' },
  })
}

function emptyXmlResponse() {
  return new NextResponse('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', {
    headers: { 'Content-Type': 'text/xml' },
  })
}


async function getPendingItems(supabase: ReturnType<typeof createServiceClient>, profile: any) {
  const result = await supabase
    .from('planned_activities')
    .select('*')
    .eq('household_id', profile.household_id)
    .or(`assigned_to.eq.${profile.id},assigned_to.is.null`)
    .eq('planned_for', getLocalDateKey(new Date(), profile.timezone))
    .in('status', ['planned', 'not_now'])
    .order('created_at', { ascending: true })
  const answered = await answeredDoseIds(supabase, result.data ?? [])
  return { ...result, data: result.data?.filter(item => item.category !== 'medication' && !answered.has(item.id)) ?? null }
}

async function getTodaysPlannedItems(supabase: ReturnType<typeof createServiceClient>, profile: any) {
  return supabase
    .from('planned_activities')
    .select('*')
    .eq('household_id', profile.household_id)
    .or(`assigned_to.eq.${profile.id},assigned_to.is.null`)
    .eq('planned_for', getLocalDateKey(new Date(), profile.timezone))
    .order('created_at', { ascending: true })
    .limit(12)
}

async function getRecentConversation(supabase: ReturnType<typeof createServiceClient>, profile: any) {
  const { data } = await supabase
    .from('sms_messages')
    .select('direction, body')
    .eq('profile_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(8)

  return (data ?? [])
    .reverse()
    .map(message => ({
      direction: message.direction as 'inbound' | 'outbound',
      body: String(message.body ?? '').slice(0, 500),
    }))
}

async function getLatestContextRankNudgeItem(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
) {
  const since = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
  const { data: latestOutbound } = await supabase.from('sms_messages')
    .select('purpose,metadata,created_at')
    .eq('profile_id', profile.id)
    .eq('direction', 'outbound')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  const metadata = latestOutbound?.metadata as Record<string, unknown> | undefined
  const taskId = metadata?.nudge_kind === 'context_rank' && typeof metadata.planned_activity_id === 'string'
    ? metadata.planned_activity_id
    : null
  if (latestOutbound?.purpose !== 'pending_reminder' || !taskId) return null

  const todayKey = getLocalDateKey(new Date(), profile.timezone)
  const { data: item } = await supabase.from('planned_activities')
    .select('*')
    .eq('id', taskId)
    .eq('household_id', profile.household_id)
    .or(`assigned_to.eq.${profile.id},assigned_to.is.null`)
    .neq('category', 'medication')
    .eq('planned_for', todayKey)
    .in('status', ['planned', 'not_now'])
    .maybeSingle()
  return item
}

async function getPromptingReminderLogId(supabase: ReturnType<typeof createServiceClient>, profileId: string) {
  const since = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
  const { data, error } = await supabase
    .from('reminder_logs')
    .select('id')
    .eq('profile_id', profileId)
    .gte('sent_at', since)
    .order('sent_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('[SMS] Reminder lookup failed:', error.message)
    return null
  }

  return data?.id ?? null
}

async function hasRecentReflectionPrompt(supabase: ReturnType<typeof createServiceClient>, profile: any) {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { data, error } = await supabase
    .from('sms_messages')
    .select('id')
    .eq('profile_id', profile.id)
    .eq('direction', 'outbound')
    .eq('purpose', 'daily_summary')
    .gte('created_at', since)
    .contains('metadata', { reflection_prompt: true })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('[SMS] Reflection prompt lookup failed:', error.message)
    return false
  }

  return Boolean(data?.id)
}

function pendingItemLabel(item: any) {
  return item.note?.trim() || item.label || 'Plan item'
}

function normalizedSmsTaskLabel(value: unknown) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function categoryLabel(category: ActivityCategory) {
  return category === 'custom' ? 'Other' : category[0].toUpperCase() + category.slice(1)
}

function formatItemList(labels: string[]) {
  if (labels.length === 1) return `"${labels[0]}"`
  if (labels.length === 2) return `"${labels[0]}" and "${labels[1]}"`
  return `${labels.slice(0, -1).map(label => `"${label}"`).join(', ')}, and "${labels[labels.length - 1]}"`
}

function parseNumberedSelections(body: string) {
  const normalized = body
    .trim()
    .toLowerCase()
    .replace(/\b(and|plus)\b/g, ',')
    .replace(/[&+/]/g, ',')

  if (/^(all|both|everything|the rest|all done)$/.test(normalized)) return 'all' as const

  const selectionOnly = normalized
    .replace(/^(done|finished|completed|complete|yes|yep|delete|remove)\s*:?\s*/, '')
    .replace(/\s+(done|finished|completed|complete)$/, '')
    .trim()

  if (!/^\d+(?:[\s,.-]+\d+)*$/.test(selectionOnly)) return null

  const selections = normalized
    .match(/\d+/g)
    ?.map(value => Number(value))
    .filter(value => Number.isInteger(value) && value > 0) ?? []

  if (selections.length === 0) return null

  return Array.from(new Set(selections))
}

function parseCarryOverMoveSelection(body: string) {
  const match = body.trim().match(/^move\s+(.+)$/i)
  if (!match) return null

  const selectionText = match[1]
    .trim()
    .toLowerCase()
    .replace(/\b(and|plus)\b/g, ',')
    .replace(/[&+/]/g, ',')

  if (/^(all|both|everything|the rest)$/.test(selectionText)) return 'all' as const

  const selections = selectionText
    .match(/\d+/g)
    ?.map(value => Number(value))
    .filter(value => Number.isInteger(value) && value > 0) ?? []

  if (selections.length === 0) return []
  return Array.from(new Set(selections))
}

type SelectionPrompt = {
  action: 'complete' | 'undo' | 'delete' | 'delete_confirm' | 'stop_repeat'
  itemIds: string[]
  createdAt: string
}

const SELECTION_PROMPT_MAX_AGE_MS = 30 * 60 * 1000
const DELETE_CONFIRM_MAX_AGE_MS = 15 * 60 * 1000

function promptItemIds(items: any[], limit = 6) {
  return items.slice(0, limit).map(item => item.id).filter(Boolean)
}

function buildPendingChoiceReply(pendingItems: any[], actionLabel = 'finished') {
  return smsPendingChoice(pendingItems.slice(0, 6).map(pendingItemLabel), actionLabel)
}

function buildPendingStatusReply(pendingItems: any[]) {
  if (pendingItems.length === 0) {
    return smsNoWaiting()
  }

  return buildPendingChoiceReply(pendingItems)
}

function buildCompletedChoiceReply(completedItems: any[]) {
  return smsCompletedChoice(completedItems.slice(0, 6).map(pendingItemLabel))
}

function statusLabel(status: string) {
  if (status === 'confirmed') return 'done'
  if (status === 'not_now') return 'later'
  if (status === 'skipped') return 'skipped'
  return 'waiting'
}

function buildDeleteChoiceReply(items: any[]) {
  return smsDeleteChoice(items.slice(0, 8).map(item => ({ label: pendingItemLabel(item), status: statusLabel(item.status) })))
}

function buildDeleteConfirmReply(items: any[]) {
  return smsDeleteConfirm(items.map(pendingItemLabel))
}

function buildStopRepeatChoiceReply(items: any[]) {
  return smsStopRepeatChoice(items.slice(0, 8).map(pendingItemLabel))
}

async function updatePendingItem(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  item: any,
  confirmation: 'yes' | 'not_now' | 'skip',
) {
  if (item.category === 'medication' || (item.assigned_to && item.assigned_to !== profile.id)) return smsNoWaiting()
  if (confirmation === 'not_now') {
    const { error } = await supabase.from('planned_activities').update({
      status: 'not_now',
      updated_at: new Date().toISOString(),
    }).eq('id', item.id).eq('household_id', profile.household_id)
      .neq('category', 'medication').or(`assigned_to.eq.${profile.id},assigned_to.is.null`)
    if (error) throw new Error(`Could not update planned activity: ${error.message}`)
    return smsKeptForLater(pendingItemLabel(item))
  }

  if (confirmation === 'skip') {
    const { error } = await supabase.from('planned_activities').update({
      status: 'skipped',
      updated_at: new Date().toISOString(),
    }).eq('id', item.id).eq('household_id', profile.household_id)
      .neq('category', 'medication').or(`assigned_to.eq.${profile.id},assigned_to.is.null`)
    if (error) throw new Error(`Could not update planned activity: ${error.message}`)
    return smsSetAside(pendingItemLabel(item))
  }

  if (item.status === 'confirmed') {
    return smsAlreadyDone(pendingItemLabel(item))
  }

  const confirmedAt = new Date().toISOString()
  const { data: claimedItem, error: claimError } = await supabase
    .from('planned_activities')
    .update({
      status: 'confirmed',
      confirmed_at: confirmedAt,
      updated_at: confirmedAt,
    })
    .eq('id', item.id)
    .eq('household_id', profile.household_id)
    .neq('category', 'medication').or(`assigned_to.eq.${profile.id},assigned_to.is.null`)
    .in('status', ['planned', 'not_now'])
    .select()
    .maybeSingle()

  if (claimError) throw new Error(`Could not claim planned activity: ${claimError.message}`)
  if (!claimedItem) {
    return smsAlreadyDone(pendingItemLabel(item))
  }

  const { data: activity, error: activityError } = await supabase
    .from('activity_logs')
    .insert({
      household_id: profile.household_id,
      logged_by: profile.id,
      category: item.category,
      label: item.label,
      note: item.note,
      occurred_at: new Date().toISOString(),
    })
    .select()
    .single()
  if (activityError || !activity) {
    await supabase.from('planned_activities').update({
      status: item.status,
      confirmed_at: item.confirmed_at,
      updated_at: new Date().toISOString(),
    }).eq('id', item.id).eq('household_id', profile.household_id).is('confirmed_activity_log_id', null)
    throw new Error(`Could not create activity log: ${activityError?.message ?? 'No activity returned'}`)
  }

  const { error: updateError } = await supabase.from('planned_activities').update({
    status: 'confirmed',
    confirmed_activity_log_id: activity.id,
    confirmed_at: confirmedAt,
    updated_at: new Date().toISOString(),
  }).eq('id', item.id).eq('household_id', profile.household_id).is('confirmed_activity_log_id', null)
  if (updateError) {
    await supabase.from('activity_logs').delete().eq('id', activity.id)
    throw new Error(`Could not confirm planned activity: ${updateError.message}`)
  }
  await ensureNextOccurrence(supabase, { ...claimedItem, confirmed_activity_log_id: activity.id } as PlannedActivity)

  await trackEvent(supabase, {
    eventName: 'sms_activity_confirmed',
    profile,
    userId: profile.user_id,
    properties: {
      planned_activity_id: item.id,
      activity_id: activity.id,
      category: item.category,
    },
  })

  return smsMarkedDone(pendingItemLabel(item))
}

function isCancelReply(body: string) {
  return /\b(no|nope|cancel|stop|keep|never mind|nevermind|do not|don't)\b/i.test(body.trim())
}

function isConfirmDeleteReply(body: string) {
  return /\b(yes|y|yep|yeah|confirm|sure|delete|remove|go ahead|do it)\b/i.test(body.trim())
}

async function reopenMostRecentConfirmedItem(supabase: ReturnType<typeof createServiceClient>, profile: any) {
  const todayKey = getLocalDateKey(new Date(), profile.timezone)
  const { data: completedItems } = await supabase
    .from('planned_activities')
    .select('*')
    .eq('household_id', profile.household_id)
    .eq('planned_for', todayKey)
    .eq('status', 'confirmed')
    .order('confirmed_at', { ascending: false, nullsFirst: false })
    .limit(6)

  if (!completedItems || completedItems.length === 0) {
    return smsNoCompleted()
  }

  return buildCompletedChoiceReply(completedItems)
}

async function reopenConfirmedItems(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  items: any[],
) {
  const labels: string[] = []
  for (const item of items) {
    labels.push(pendingItemLabel(item))
    const confirmedActivityLogId = item.confirmed_activity_log_id
    await supabase
      .from('planned_activities')
      .update({
        status: 'planned',
        confirmed_activity_log_id: null,
        confirmed_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', item.id)

    if (confirmedActivityLogId) {
      await supabase
        .from('activity_logs')
        .delete()
        .eq('id', confirmedActivityLogId)
        .eq('household_id', profile.household_id)
    }

    await trackEvent(supabase, {
      eventName: 'sms_activity_reopened',
      profile,
      userId: profile.user_id,
      properties: {
        planned_activity_id: item.id,
        deleted_activity_id: confirmedActivityLogId,
      },
    })
  }

  return smsMovedBack(formatItemList(labels))
}

async function loadPromptItems(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  itemIds: string[],
) {
  if (itemIds.length === 0) return []
  const { data } = await supabase
    .from('planned_activities')
    .select('*')
    .eq('household_id', profile.household_id)
    .in('id', itemIds)

  return itemIds.map(id => (data ?? []).find(item => item.id === id) ?? null)
}

async function handleUndoSelection(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  body: string,
  prompt: SelectionPrompt,
) {
  const selections = parseNumberedSelections(body)
  if (!selections) return null

  const promptItems = await loadPromptItems(supabase, profile, prompt.itemIds)
  if (promptItems.every(item => !item)) return null

  const selectedIndexes = selections === 'all'
    ? promptItems.map((_, index) => index)
    : selections.map(selection => selection - 1)

  const selectedItems = selectedIndexes
    .map(index => promptItems[index])
    .filter((item): item is NonNullable<typeof item> => item?.status === 'confirmed')

  if (selectedItems.length === 0) {
    return buildCompletedChoiceReply(promptItems.filter(item => item?.status === 'confirmed'))
  }

  return reopenConfirmedItems(supabase, profile, selectedItems)
}

async function deletePlannedItems(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  items: any[],
) {
  const labels = items.map(pendingItemLabel)
  const familyRows: PlannedActivity[] = []
  for (const item of items) {
    const itemFamily = item.repeat_rule && item.repeat_rule !== 'none'
      ? await findMatchingRepeatFamily(supabase, item as PlannedActivity)
      : [item as PlannedActivity]
    familyRows.push(...itemFamily.filter(row =>
      row.id === item.id || ['planned', 'not_now', 'skipped', 'abandoned'].includes(row.status),
    ))
  }
  const uniqueRows = Array.from(new Map(familyRows.map(item => [item.id, item])).values())
  const plannedIds = uniqueRows.map(item => item.id).filter(Boolean)
  const linkedActivityIds = uniqueRows
    .map(item => item.confirmed_activity_log_id)
    .filter((id): id is string => Boolean(id))

  if (plannedIds.length > 0) {
    await supabase
      .from('planned_activities')
      .delete()
      .eq('household_id', profile.household_id)
      .in('id', plannedIds)
  }

  if (linkedActivityIds.length > 0) {
    await supabase
      .from('activity_logs')
      .delete()
      .eq('household_id', profile.household_id)
      .in('id', linkedActivityIds)
  }

  for (const item of items) {
    await trackEvent(supabase, {
      eventName: 'sms_planned_activity_deleted',
      profile,
      userId: profile.user_id,
      properties: {
        planned_activity_id: item.id,
        deleted_activity_id: item.confirmed_activity_log_id ?? null,
        category: item.category,
        previous_status: item.status,
      },
    })
  }

  return smsDeleted(formatItemList(labels))
}

async function getTodaysRepeatingItems(supabase: ReturnType<typeof createServiceClient>, profile: any) {
  return supabase
    .from('planned_activities')
    .select('*')
    .eq('household_id', profile.household_id)
    .eq('planned_for', getLocalDateKey(new Date(), profile.timezone))
    .neq('repeat_rule', 'none')
    .in('status', ['planned', 'not_now'])
    .order('created_at', { ascending: true })
    .limit(12)
}

async function stopRepeatingItems(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  items: PlannedActivity[],
) {
  const labels: string[] = []

  for (const item of items) {
    labels.push(pendingItemLabel(item))
    await retireRepeatFamily(supabase, item)

    await trackEvent(supabase, {
      eventName: 'sms_repeat_stopped',
      profile,
      userId: profile.user_id,
      properties: {
        planned_activity_id: item.id,
        repeat_rule: item.repeat_rule,
      },
    })
  }

  return smsStoppedRepeating(formatItemList(labels))
}

async function handleStopRepeatRequest(supabase: ReturnType<typeof createServiceClient>, profile: any, body: string) {
  const { data: items } = await getTodaysRepeatingItems(supabase, profile)
  const repeatingItems = (items ?? []) as PlannedActivity[]

  if (repeatingItems.length === 0) {
    return {
      reply: smsNoRepeating(),
      prompt: false,
      selectedItems: [] as PlannedActivity[],
    }
  }

  const target = extractStopRepeatingTarget(body)
  if (!target) {
    return {
      reply: buildStopRepeatChoiceReply(repeatingItems),
      prompt: true,
      selectedItems: [] as PlannedActivity[],
    }
  }

  const matches = findBestSmsTaskMatches(target, repeatingItems)
  if (matches.length === 1) {
    return {
      reply: await stopRepeatingItems(supabase, profile, matches),
      prompt: false,
      selectedItems: matches,
    }
  }

  return {
    reply: matches.length > 1 ? buildStopRepeatChoiceReply(matches) : buildStopRepeatChoiceReply(repeatingItems),
    prompt: true,
    selectedItems: matches.length > 1 ? matches : repeatingItems,
  }
}

async function handleStopRepeatSelection(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  body: string,
  prompt: SelectionPrompt,
) {
  if (isCancelReply(body)) return smsCancelled('stop')

  const selections = parseNumberedSelections(body)
  if (!selections) return null

  const promptItems = await loadPromptItems(supabase, profile, prompt.itemIds)
  if (promptItems.every(item => !item)) return null

  const selectedIndexes = selections === 'all'
    ? promptItems.map((_, index) => index)
    : selections.map(selection => selection - 1)

  const selectedItems = selectedIndexes
    .map(index => promptItems[index])
    .filter((item): item is PlannedActivity => Boolean(item?.repeat_rule && item.repeat_rule !== 'none'))

  if (selectedItems.length === 0) {
    return buildStopRepeatChoiceReply(promptItems.filter(item => item?.repeat_rule && item.repeat_rule !== 'none'))
  }

  return stopRepeatingItems(supabase, profile, selectedItems)
}

async function handleDeleteRequest(supabase: ReturnType<typeof createServiceClient>, profile: any) {
  const { data: items } = await getTodaysPlannedItems(supabase, profile)
  if (!items || items.length === 0) {
    return smsNoTasks()
  }

    return buildDeleteChoiceReply(items.filter(Boolean))
}

async function handleNamedDeleteRequest(supabase: ReturnType<typeof createServiceClient>, profile: any, target: string) {
  const { data: items } = await getTodaysPlannedItems(supabase, profile)
  const todaysItems = (items ?? []) as PlannedActivity[]
  if (todaysItems.length === 0) {
    return {
      reply: smsNoTasks(),
      selectedItems: [] as PlannedActivity[],
      promptAction: 'none' as const,
    }
  }

  const matches = findBestSmsTaskMatches(target, todaysItems)
  if (matches.length === 0) {
    return {
      reply: buildDeleteChoiceReply(todaysItems),
      selectedItems: todaysItems.slice(0, 8),
      promptAction: 'choose' as const,
    }
  }

  return {
    reply: buildDeleteConfirmReply(matches),
    selectedItems: matches,
    promptAction: 'confirm' as const,
  }
}

async function handleNamedDoneRequest(supabase: ReturnType<typeof createServiceClient>, profile: any, target: string) {
  const { data: pendingItems } = await getPendingItems(supabase, profile)
  const items = (pendingItems ?? []) as PlannedActivity[]
  if (items.length === 0) return null

  const matches = findBestSmsTaskMatches(target, items)
  if (matches.length === 1) {
    return {
      reply: await updatePendingItem(supabase, profile, matches[0], 'yes'),
      selectedItems: matches,
      prompt: false,
    }
  }

  if (matches.length > 1) {
    return {
      reply: buildPendingChoiceReply(matches, 'finished'),
      selectedItems: matches,
      prompt: true,
    }
  }

  return null
}

async function handleDeleteSelection(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  body: string,
  prompt: SelectionPrompt,
) {
  const selections = parseNumberedSelections(body)
  if (!selections) return null

  const items = await loadPromptItems(supabase, profile, prompt.itemIds)
  if (items.every(item => !item)) return null

  const selectedIndexes = selections === 'all'
    ? items.map((_, index) => index)
    : selections.map(selection => selection - 1)

  const selectedItems = selectedIndexes
    .map(index => items[index])
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  if (selectedItems.length === 0) return buildDeleteChoiceReply(items)

  return {
    reply: buildDeleteConfirmReply(selectedItems),
    selectedItems,
  }
}

async function handleDeleteConfirmation(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  body: string,
  prompt: SelectionPrompt,
) {
  if (isCancelReply(body)) return smsCancelled('delete')
  if (!isConfirmDeleteReply(body)) {
    return smsDeletePrompt()
  }

  const itemIds = prompt.itemIds
  if (itemIds.length === 0) return smsNothingDeleted()

  const { data: items } = await supabase
    .from('planned_activities')
    .select('*')
    .eq('household_id', profile.household_id)
    .in('id', itemIds)

  if (!items || items.length === 0) return smsNothingDeleted()

  const orderedItems = itemIds
    .map(id => items.find(item => item.id === id))
    .filter(Boolean)

  return deletePlannedItems(supabase, profile, orderedItems)
}

async function getActiveSelectionPrompt(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
) {
  const since = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  const { data } = await supabase
    .from('sms_messages')
    .select('metadata, created_at')
    .eq('profile_id', profile.id)
    .eq('direction', 'outbound')
    .eq('purpose', 'inbound_confirmation')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(20)

  for (const message of data ?? []) {
    const metadata = message.metadata as Record<string, unknown>
    const itemIds = Array.isArray(metadata?.prompt_item_ids)
      ? metadata.prompt_item_ids.filter((id): id is string => typeof id === 'string')
      : Array.isArray(metadata?.delete_item_ids)
        ? metadata.delete_item_ids.filter((id): id is string => typeof id === 'string')
        : []

    if (metadata?.delete_confirm_prompt) return { action: 'delete_confirm', itemIds, createdAt: message.created_at } satisfies SelectionPrompt
    if (metadata?.completion_prompt) return { action: 'complete', itemIds, createdAt: message.created_at } satisfies SelectionPrompt
    if (metadata?.undo_prompt) return { action: 'undo', itemIds, createdAt: message.created_at } satisfies SelectionPrompt
    if (metadata?.delete_prompt) return { action: 'delete', itemIds, createdAt: message.created_at } satisfies SelectionPrompt
    if (metadata?.stop_repeat_prompt) return { action: 'stop_repeat', itemIds, createdAt: message.created_at } satisfies SelectionPrompt
  }

  return null
}

function isPromptFresh(prompt: SelectionPrompt, now = Date.now()) {
  const age = now - Date.parse(prompt.createdAt)
  const maxAge = prompt.action === 'delete_confirm' ? DELETE_CONFIRM_MAX_AGE_MS : SELECTION_PROMPT_MAX_AGE_MS
  return Number.isFinite(age) && age >= 0 && age <= maxAge
}

async function handleNumberedSelection(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  body: string,
  prompt: SelectionPrompt,
) {
  const selections = parseNumberedSelections(body)
  if (!selections) return null

  const promptItems = (await loadPromptItems(supabase, profile, prompt.itemIds)).map(item =>
    item && item.category !== 'medication' && (!item.assigned_to || item.assigned_to === profile.id) ? item : null)
  if (promptItems.every(item => !item)) {
    return smsNoWaiting()
  }

  const selectedIndexes = selections === 'all'
    ? promptItems.map((_, index) => index)
    : selections.map(selection => selection - 1)

  const selectedItems = selectedIndexes
    .map(index => promptItems[index])
    .filter((item): item is NonNullable<typeof item> => item?.status === 'planned' || item?.status === 'not_now')

  if (selectedItems.length === 0) {
    return smsNoWaiting()
  }

  const labels: string[] = []
  for (const item of selectedItems) {
    labels.push(pendingItemLabel(item))
    await updatePendingItem(supabase, profile, item, 'yes')
  }

  return smsMarkedDone(formatItemList(labels))
}

async function updateSelectedPendingItems(
  supabase: ReturnType<typeof createServiceClient>,
  profile: any,
  items: any[],
  confirmation: 'yes' | 'not_now' | 'skip',
) {
  const labels: string[] = []
  for (const item of items) {
    labels.push(pendingItemLabel(item))
    await updatePendingItem(supabase, profile, item, confirmation)
  }

  if (confirmation === 'not_now') {
    return smsKeptForLater(formatItemList(labels))
  }

  if (confirmation === 'skip') {
    return smsSetAside(formatItemList(labels))
  }

  return smsMarkedDone(formatItemList(labels))
}

async function handleConfirmation(supabase: ReturnType<typeof createServiceClient>, profile: any, confirmation: 'yes' | 'not_now' | 'skip') {
  const { data: pendingItems } = await getPendingItems(supabase, profile)

  if (!pendingItems || pendingItems.length === 0) {
    return smsNoWaiting()
  }

  if (pendingItems.length > 1) {
    const actionLabel = confirmation === 'not_now' ? 'want to leave for later' : confirmation === 'skip' ? 'want to set aside' : 'finished'
    return buildPendingChoiceReply(pendingItems, actionLabel)
  }

  return updatePendingItem(supabase, profile, pendingItems[0], confirmation)
}

function isBareDone(body: string) {
  const normalized = body.trim().toLowerCase().replace(/[.!?,;:]+$/g, '').replace(/\s+/g, ' ')
  return /^(done|finished|complete|completed|i am done|i'm done|im done)$/.test(normalized)
}

function isBareUndo(body: string) {
  return /^(undo|undo that|correct that|made a mistake)$/i.test(body.trim())
}

function isBareDelete(body: string) {
  return /^(delete|remove|delete task|remove task)$/i.test(body.trim())
}

function isBareStatus(body: string) {
  return /^(status|what is left|what's left|whats left|waiting|remaining)$/i.test(body.trim())
}

function isBareHelp(body: string) {
  return /^(help|commands|guide|instructions)$/i.test(body.trim())
}

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const from = normalizePhone(String(formData.get('From') ?? ''))
  const body = String(formData.get('Body') ?? '').trim()
  const messageSid = String(formData.get('MessageSid') ?? '')
  const supabase = createServiceClient()

  if (!from) return xmlResponse(SMS_EMPTY_REPLY)
  // A blank reply to the morning prompt is a valid no-op. Do not turn silence
  // into a task, an error, or a later follow-up.
  if (!body) return emptyXmlResponse()

  if (messageSid) {
    const { data: existingMessage } = await supabase
      .from('sms_messages')
      .select('id')
      .eq('direction', 'inbound')
      .eq('twilio_sid', messageSid)
      .maybeSingle()

    if (existingMessage) {
      console.info('[SMS] Ignoring repeated inbound webhook:', messageSid)
      return emptyXmlResponse()
    }
  }

  const match = await getSmsProfileMatch(supabase, from)
  const profile = match.profile

  if (!profile?.household_id) {
    console.error('[SMS] Unmatched inbound reply:', match.debug)
    await logSmsMessage(supabase, {
      direction: 'inbound',
      purpose: 'inbound_other',
      phoneE164: from,
      body,
      twilioSid: messageSid,
      status: 'unmatched',
      metadata: { match_debug: match.debug },
    })
    return xmlResponse(SMS_UNKNOWN_NUMBER_REPLY)
  }

  const promptingReminderLogId = await getPromptingReminderLogId(supabase, profile.id)
  const researchReplySince = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
  const { data: recentResearchFollowup } = profile.role === 'care_partner'
    ? await supabase
      .from('sms_messages')
      .select('id,metadata,created_at')
      .eq('profile_id', profile.id)
      .eq('direction', 'outbound')
      .eq('purpose', 'research_followup')
      .gte('created_at', researchReplySince)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    : { data: null }

  await logSmsMessage(supabase, {
    householdId: profile.household_id,
    profileId: profile.id,
    direction: 'inbound',
    purpose: 'inbound_other',
    phoneE164: from,
    body,
    twilioSid: messageSid,
    reminderLogId: promptingReminderLogId,
    status: 'received',
    metadata: recentResearchFollowup ? {
      research_followup_reply: true,
      milestone_day: recentResearchFollowup.metadata?.milestone_day,
      research_followup_id: recentResearchFollowup.id,
    } : undefined,
  })

  const { data: latestPrompt } = await supabase
    .from('sms_messages')
    .select('purpose,metadata,created_at')
    .eq('profile_id', profile.id)
    .eq('direction', 'outbound')
    .in('purpose', ['morning_prompt', 'pending_reminder', 'daily_summary', 'due_reminder'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (latestPrompt) {
    await trackEvent(supabase, {
      eventName: 'sms_reply_routed',
      profile,
      userId: profile.user_id,
      properties: {
        prompt_purpose: latestPrompt.purpose,
        reply_age_minutes: Math.max(0, Math.round((Date.now() - Date.parse(latestPrompt.created_at)) / 60000)),
      },
    })
  }

  const smsCommand = body.trim().toUpperCase().replace(/\s+/g, ' ')
  const optOutIntent = detectSmsOptOutIntent(body)
  if (optOutIntent === 'ambiguous') {
    await trackEvent(supabase, {
      eventName: 'sms_opt_out_review_required',
      profile,
      userId: profile.user_id,
      properties: { body_length: body.length },
    })
    return emptyXmlResponse()
  }
  if (optOutIntent === 'clear') {
    const { error } = await supabase.from('notification_preferences').upsert({
      profile_id: profile.id,
      user_id: profile.user_id,
      household_id: profile.household_id,
      sms_enabled: false,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'profile_id' })
    if (error) console.error('[SMS] Could not save SMS opt-out:', error.message)
    return xmlResponse(SMS_STOP_REPLY)
  }

  if (['START', 'UNSTOP'].includes(smsCommand)) {
    const { error } = await supabase.from('notification_preferences').upsert({
      profile_id: profile.id,
      user_id: profile.user_id,
      household_id: profile.household_id,
      sms_enabled: true,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'profile_id' })
    if (error) console.error('[SMS] Could not save SMS opt-in:', error.message)
    return xmlResponse(SMS_START_REPLY)
  }

  if (profile.role !== 'mci_user') {
    if (recentResearchFollowup) return emptyXmlResponse()

    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'inbound_other',
      phoneE164: from,
      body: SMS_CARE_PARTNER_LIMIT_REPLY,
      status: 'twiml_reply',
      metadata: { blocked_role: profile.role },
    })
    return xmlResponse(SMS_CARE_PARTNER_LIMIT_REPLY)
  }

  await ensureRepeatOccurrencesForDate(
    supabase,
    profile.household_id,
    getLocalDateKey(new Date(), profile.timezone),
  )

  const sendActionReply = async (
    reply: string,
    metadata: Record<string, unknown>,
  ) => {
    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'inbound_confirmation',
      phoneE164: from,
      body: reply,
      status: 'twiml_reply',
      metadata,
    })
    return xmlResponse(reply)
  }

  try {
    const rankedNudgeAction = rankedNudgeReplyAction(body)
    if (rankedNudgeAction) {
      const rankedNudgeItem = await getLatestContextRankNudgeItem(supabase, profile)
      if (rankedNudgeItem) {
        const itemLabel = pendingItemLabel(rankedNudgeItem)
        if (rankedNudgeAction === 'done') {
          const reply = await updateSelectedPendingItems(supabase, profile, [rankedNudgeItem], 'yes')
          return sendActionReply(reply, {
            context_rank_nudge_response: 'done',
            planned_activity_id: rankedNudgeItem.id,
          })
        }
        if (rankedNudgeAction === 'later') {
          const reply = await updateSelectedPendingItems(supabase, profile, [rankedNudgeItem], 'not_now')
          return sendActionReply(reply, {
            context_rank_nudge_response: 'later',
            planned_activity_id: rankedNudgeItem.id,
          })
        }
        return sendActionReply(
      smsKeepPossible(itemLabel),
          {
            context_rank_nudge_response: 'accepted',
            planned_activity_id: rankedNudgeItem.id,
          },
        )
      }
    }

    const carrySelection = parseCarryOverMoveSelection(body)
    if (carrySelection) {
      const recentPrompt = await supabase.from('sms_messages').select('metadata')
        .eq('profile_id', profile.id).in('purpose', ['carry_over', 'daily_summary'])
        .order('created_at', { ascending: false }).limit(1).maybeSingle()
      const ids = Array.isArray(recentPrompt.data?.metadata?.prompt_item_ids)
        ? recentPrompt.data.metadata.prompt_item_ids as string[]
        : []
      const numbers = carrySelection === 'all'
        ? ids.map((_, index) => index + 1)
        : carrySelection.filter(number => number > 0 && number <= ids.length)
      if (!numbers.length) {
        return sendActionReply(smsInvalidMoveSelection(), { carry_over: 'invalid_selection' })
      }
      const tomorrowKey = addDaysToKey(getLocalDateKey(new Date(), profile.timezone), 1)
      let moved = 0
      const movedLabels: string[] = []
      for (const number of numbers) {
        const { data: item } = await supabase.from('planned_activities').select('*')
          .eq('id', ids[number - 1]).eq('household_id', profile.household_id)
          .in('status', ['planned', 'not_now']).maybeSingle()
        if (!item) continue
        const { data: existingOccurrence } = item.series_id
          ? await supabase.from('planned_activities').select('id')
              .eq('series_id', item.series_id).eq('planned_for', tomorrowKey).maybeSingle()
          : { data: null }
        if (existingOccurrence) {
          const { error: skipError } = await supabase.from('planned_activities')
            .update({ status: 'skipped', updated_at: new Date().toISOString() }).eq('id', item.id)
          if (!skipError) {
            moved++
            movedLabels.push(pendingItemLabel(item))
          }
          continue
        }
        const { error } = await supabase.from('planned_activities').insert({
          household_id: item.household_id, created_by: profile.id, assigned_to: item.assigned_to,
          category: item.category, label: item.label, note: item.note,
          expected_period: item.expected_period, expected_time: item.expected_time,
          planned_for: tomorrowKey, repeat_rule: item.repeat_rule ?? 'none',
          series_id: item.series_id, moved_from_id: item.id, source: item.source,
        })
        if (error) continue
        await supabase.from('planned_activities').update({ status: 'skipped', updated_at: new Date().toISOString() }).eq('id', item.id)
        moved++
        movedLabels.push(pendingItemLabel(item))
      }
      if (moved === 0) {
        return sendActionReply(smsNothingMoved(), { carry_over: true, moved })
      }
      return sendActionReply(smsMovedToTomorrow(formatItemList(movedLabels)), { carry_over: true, moved })
    }

    if (isBareDone(body)) {
      const { data: pendingItems } = await getPendingItems(supabase, profile)
      const reply = await handleConfirmation(supabase, profile, 'yes')
      await trackEvent(supabase, {
        eventName: 'sms_done_reply',
        profile,
        userId: profile.user_id,
        properties: { pending_count: pendingItems?.length ?? 0 },
      })
      return sendActionReply(reply, {
        deterministic_command: 'done',
        completion_prompt: (pendingItems?.length ?? 0) > 1,
        prompt_item_ids: promptItemIds(pendingItems ?? []),
      })
    }

    if (isBareUndo(body)) {
      const todayKey = getLocalDateKey(new Date(), profile.timezone)
      const { data: completedItems } = await supabase
        .from('planned_activities')
        .select('*')
        .eq('household_id', profile.household_id)
        .eq('planned_for', todayKey)
        .eq('status', 'confirmed')
        .order('confirmed_at', { ascending: false, nullsFirst: false })
        .limit(6)
      const reply = await reopenMostRecentConfirmedItem(supabase, profile)
      return sendActionReply(reply, {
        deterministic_command: 'undo',
        undo_prompt: (completedItems?.length ?? 0) > 0,
        prompt_item_ids: promptItemIds(completedItems ?? []),
      })
    }

    if (isBareDelete(body)) {
      const { data: items } = await getTodaysPlannedItems(supabase, profile)
      const reply = await handleDeleteRequest(supabase, profile)
      return sendActionReply(reply, {
        deterministic_command: 'delete',
        delete_prompt: (items?.length ?? 0) > 0,
        prompt_item_ids: promptItemIds(items ?? [], 8),
      })
    }

    if (isStopRepeatingCommand(body)) {
      const result = await handleStopRepeatRequest(supabase, profile, body)
      return sendActionReply(result.reply, {
        deterministic_command: 'stop_repeating',
        stop_repeat_prompt: result.prompt,
        prompt_item_ids: result.prompt
          ? promptItemIds(result.selectedItems.length ? result.selectedItems : ((await getTodaysRepeatingItems(supabase, profile)).data ?? []), 8)
          : [],
      })
    }

    const deleteTarget = extractDeleteTarget(body)
    if (deleteTarget) {
      const result = await handleNamedDeleteRequest(supabase, profile, deleteTarget)
      return sendActionReply(result.reply, {
        deterministic_command: 'delete_named',
        delete_confirm_prompt: result.promptAction === 'confirm',
        delete_prompt: result.promptAction === 'choose',
        prompt_item_ids: promptItemIds(result.selectedItems, 8),
      })
    }

    const doneTarget = extractDoneTarget(body)
    if (doneTarget) {
      const result = await handleNamedDoneRequest(supabase, profile, doneTarget)
      if (result) {
        return sendActionReply(result.reply, {
          deterministic_command: 'done_named',
          target: doneTarget,
          completion_prompt: result.prompt,
          prompt_item_ids: promptItemIds(result.selectedItems),
        })
      }
    }

    if (isBareStatus(body)) {
      const { data: pendingItems } = await getPendingItems(supabase, profile)
      return sendActionReply(buildPendingStatusReply(pendingItems ?? []), {
        deterministic_command: 'status',
        completion_prompt: (pendingItems?.length ?? 0) > 0,
        prompt_item_ids: promptItemIds(pendingItems ?? []),
      })
    }

    if (isBareHelp(body)) {
      return sendActionReply(SMS_HELP_REPLY, { deterministic_command: 'help' })
    }

    const activePrompt = await getActiveSelectionPrompt(supabase, profile)
    const activePromptFresh = activePrompt ? isPromptFresh(activePrompt) : false
    const shouldBypassActivePrompt = Boolean(activePrompt && (!activePromptFresh || isClearNewSmsIntent(body)))

    if (activePrompt && !activePromptFresh) {
      console.info('[SMS] Ignoring stale selection prompt:', { profile_id: profile.id, action: activePrompt.action })
    }

    if (!shouldBypassActivePrompt && activePrompt?.action === 'delete_confirm') {
      const reply = await handleDeleteConfirmation(supabase, profile, body, activePrompt)
      if (reply) return sendActionReply(reply, { delete_confirmation_reply: body })
    }

    if (!shouldBypassActivePrompt && activePrompt?.action === 'delete') {
      const result = await handleDeleteSelection(supabase, profile, body, activePrompt)
      if (result) {
        const reply = typeof result === 'string' ? result : result.reply
        return sendActionReply(reply, typeof result === 'string'
          ? { delete_selection: body }
          : {
              delete_selection: body,
              delete_confirm_prompt: true,
              prompt_item_ids: result.selectedItems.map(item => item.id),
            })
      }
    }

    if (!shouldBypassActivePrompt && activePrompt?.action === 'undo') {
      const reply = await handleUndoSelection(supabase, profile, body, activePrompt)
      if (reply) return sendActionReply(reply, { undo_selection: body })
    }

    if (!shouldBypassActivePrompt && activePrompt?.action === 'complete') {
      const reply = await handleNumberedSelection(supabase, profile, body, activePrompt)
      if (reply) return sendActionReply(reply, { selected_by_number: body })
    }

    if (!shouldBypassActivePrompt && activePrompt?.action === 'stop_repeat') {
      const reply = await handleStopRepeatSelection(supabase, profile, body, activePrompt)
      if (reply) return sendActionReply(reply, { stop_repeat_selection: body })
    }
  } catch (error) {
    console.error('[SMS] Planned activity action failed:', error)
    return sendActionReply(
      smsSafeUpdateError(),
      { action_error: error instanceof Error ? error.message : 'unknown' },
    )
  }

  if (shouldSaveSmsAsReflectionReply(body) && await hasRecentReflectionPrompt(supabase, profile)) {
    try {
      await saveReflectionInput(supabase, {
        id: profile.id,
        user_id: profile.user_id,
        household_id: profile.household_id,
        timezone: profile.timezone,
      }, body, 'sms')
      const reply = smsReflectionSaved()
      await logSmsMessage(supabase, {
        householdId: profile.household_id,
        profileId: profile.id,
        direction: 'outbound',
        purpose: 'inbound_reflection',
        phoneE164: from,
        body: reply,
        status: 'twiml_reply',
        metadata: { reflection_reply: true },
      })
      return xmlResponse(reply)
    } catch (error) {
      console.error('[SMS] Reflection save failed:', error)
      const reply = smsReflectionSaveError()
      await logSmsMessage(supabase, {
        householdId: profile.household_id,
        profileId: profile.id,
        direction: 'outbound',
        purpose: 'inbound_reflection',
        phoneE164: from,
        body: reply,
        status: 'twiml_reply',
        metadata: { reflection_reply: true, error: error instanceof Error ? error.message : 'unknown' },
      })
      return xmlResponse(reply)
    }
  }

  const [{ data: pendingItems }, { data: todaysItems }, recentMessages] = await Promise.all([
    getPendingItems(supabase, profile),
    getTodaysPlannedItems(supabase, profile),
    getRecentConversation(supabase, profile),
  ])

  const planUpdate = findPlanUpdateIntent(body, (pendingItems ?? []) as PlannedActivity[])
  if (planUpdate) {
    const { data: updated, error } = await supabase
      .from('planned_activities')
      .update({
        expected_period: planUpdate.expected_period,
        expected_time: planUpdate.expected_time,
        updated_at: new Date().toISOString(),
      })
      .eq('id', planUpdate.activity.id)
      .eq('household_id', profile.household_id)
      .in('status', ['planned', 'not_now'])
      .select()
      .single()

    if (error || !updated) {
      console.error('[SMS] Plan update failed:', error?.message)
    return xmlResponse(smsActionError('changing'))
    }

    await trackEvent(supabase, {
      eventName: 'sms_plan_time_updated',
      profile,
      userId: profile.user_id,
      properties: {
        raw_length: body.length,
        planned_activity_id: updated.id,
        expected_time: updated.expected_time,
      },
    })

    const reply = formatPlanUpdateReply({ ...planUpdate, activity: updated as PlannedActivity })
    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'inbound_confirmation',
      phoneE164: from,
      body: reply,
      status: 'twiml_reply',
      metadata: {
        update_time: true,
        planned_activity_id: updated.id,
        expected_time: updated.expected_time,
      },
    })
    return xmlResponse(reply)
  }

  const parsed = await parseSmsPlanReply(body, profile.display_name, profile.timezone, {
    pendingItems: (pendingItems ?? []).map(item => ({
      label: item.label,
      category: item.category,
      note: item.note,
      expected_period: item.expected_period,
    })),
    todaysItems: (todaysItems ?? []).map(item => ({
      label: item.label,
      category: item.category,
      note: item.note,
      expected_period: item.expected_period,
    })),
    recentMessages,
  })

  if (parsed.intent === 'pending_status') {
    const reply = buildPendingStatusReply(pendingItems ?? [])
    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'inbound_confirmation',
      phoneE164: from,
      body: reply,
      status: 'twiml_reply',
      metadata: {
        pending_status_request: true,
        completion_prompt: (pendingItems?.length ?? 0) > 0,
        prompt_item_ids: promptItemIds(pendingItems ?? []),
        parsed,
      },
    })
    await trackEvent(supabase, {
      eventName: 'sms_pending_status_requested',
      profile,
      userId: profile.user_id,
      properties: { raw_length: body.length, parsed_by: 'anthropic' },
    })
    return xmlResponse(reply)
  }

  if (parsed.intent === 'pending_action' && parsed.confirmation) {
    const selectedItems = parsed.selected_numbers === 'all'
      ? (pendingItems ?? [])
      : (parsed.selected_numbers ?? [])
        .map(selection => (pendingItems ?? [])[selection - 1])
        .filter(Boolean)

    const reply = selectedItems.length > 0
      ? await updateSelectedPendingItems(supabase, profile, selectedItems, parsed.confirmation)
      : buildPendingChoiceReply(pendingItems ?? [])

    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'inbound_confirmation',
      phoneE164: from,
      body: reply,
      status: 'twiml_reply',
      metadata: { parsed },
    })
    return xmlResponse(reply)
  }

  if (parsed.intent === 'undo_request') {
    const todayKey = getLocalDateKey(new Date(), profile.timezone)
    const { data: completedItems } = await supabase
      .from('planned_activities')
      .select('*')
      .eq('household_id', profile.household_id)
      .eq('planned_for', todayKey)
      .eq('status', 'confirmed')
      .order('confirmed_at', { ascending: false, nullsFirst: false })
      .limit(6)
    const reply = await reopenMostRecentConfirmedItem(supabase, profile)
    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'inbound_confirmation',
      phoneE164: from,
      body: reply,
      status: 'twiml_reply',
      metadata: {
        undo: true,
        undo_prompt: (completedItems?.length ?? 0) > 0,
        prompt_item_ids: promptItemIds(completedItems ?? []),
        parsed,
      },
    })
    return xmlResponse(reply)
  }

  if (parsed.intent === 'delete_request') {
    const { data: items } = await getTodaysPlannedItems(supabase, profile)
    const reply = await handleDeleteRequest(supabase, profile)
    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'inbound_confirmation',
      phoneE164: from,
      body: reply,
      status: 'twiml_reply',
      metadata: {
        delete: true,
        delete_prompt: (items?.length ?? 0) > 0,
        prompt_item_ids: promptItemIds(items ?? [], 8),
        parsed,
      },
    })
    return xmlResponse(reply)
  }

  if (parsed.intent === 'confirmation' && parsed.confirmation) {
    const reply = await handleConfirmation(supabase, profile, parsed.confirmation)
    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'inbound_confirmation',
      phoneE164: from,
      body: reply,
      status: 'twiml_reply',
      metadata: {
        completion_prompt: (pendingItems?.length ?? 0) > 1,
        prompt_item_ids: promptItemIds(pendingItems ?? []),
        parsed,
      },
    })
    return xmlResponse(reply)
  }

  if (parsed.intent === 'completed' && parsed.items.length > 0) {
    const rows = parsed.items.map(item => ({
      household_id: profile.household_id,
      logged_by: profile.id,
      category: item.category as ActivityCategory,
      label: categoryLabel(item.category as ActivityCategory),
      note: item.note,
      occurred_at: new Date().toISOString(),
    }))

    const { data: activities, error } = await supabase
      .from('activity_logs')
      .insert(rows)
      .select()

    if (error) {
      console.error('[SMS] Completed activity insert failed:', error.message)
    return xmlResponse(smsActionError('saving'))
    }

    await trackEvent(supabase, {
      eventName: 'sms_completed_activity_parsed',
      profile,
      userId: profile.user_id,
      properties: {
        item_count: activities?.length ?? parsed.items.length,
        raw_length: body.length,
        parsed,
      },
    })

    const count = activities?.length ?? parsed.items.length
    const reply = count === 1
      ? 'I marked that as done in Context.'
      : `I marked ${count} activities as done in Context.`

    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'inbound_confirmation',
      phoneE164: from,
      body: reply,
      status: 'twiml_reply',
      metadata: { parsed, activity_ids: activities?.map(item => item.id) ?? [] },
    })

    return xmlResponse(reply)
  }

  if (parsed.intent !== 'plan' || parsed.items.length === 0) {
    await logSmsMessage(supabase, {
      householdId: profile.household_id,
      profileId: profile.id,
      direction: 'outbound',
      purpose: 'inbound_other',
      phoneE164: from,
      body: parsed.reply,
      status: 'twiml_reply',
      metadata: { parsed },
    })
    return xmlResponse(parsed.reply)
  }

  const todayKey = getLocalDateKey(new Date(), profile.timezone)
  const rows = parsed.items.map(item => ({
    household_id: profile.household_id,
    created_by: profile.id,
    assigned_to: profile.id,
    category: item.category as ActivityCategory,
    label: categoryLabel(item.category as ActivityCategory),
    note: item.note,
    expected_period: item.expected_period as ExpectedPeriod,
    expected_time: item.expected_time ?? null,
    planned_for: todayKey,
    repeat_rule: item.repeat_rule ?? 'none',
    source: 'sms_ai',
  }))

  const plannedItems: PlannedActivity[] = []
  for (const row of rows) {
    const incomingLabel = normalizedSmsTaskLabel(row.note || row.label)
    const { data: existingItems } = await supabase
      .from('planned_activities')
      .select('*')
      .eq('household_id', profile.household_id)
      .eq('planned_for', todayKey)
      .in('status', ['planned', 'not_now', 'confirmed'])
      .limit(100)
    const duplicate = (existingItems ?? []).find(existing =>
      normalizedSmsTaskLabel(existing.note || existing.label) === incomingLabel &&
      (row.expected_time == null || existing.expected_time == null || row.expected_time === existing.expected_time),
    )
    if (duplicate) {
      plannedItems.push(duplicate as PlannedActivity)
      await trackEvent(supabase, {
        eventName: 'sms_duplicate_reported',
        profile,
        userId: profile.user_id,
        properties: { planned_activity_id: duplicate.id, same_day: true },
      })
      continue
    }
    if (row.repeat_rule !== 'none') {
      const existingRepeat = await findMatchingRepeatOccurrence(supabase, row as PlannedActivity, todayKey)
      if (existingRepeat) {
        plannedItems.push(existingRepeat as PlannedActivity)
        continue
      }
    }

    const { data: created, error } = await supabase
      .from('planned_activities')
      .insert(row)
      .select()
      .single()

    if (error || !created) {
      console.error('[SMS] Planned insert failed:', error?.message)
    return xmlResponse(smsActionError('saving'))
    }
    plannedItems.push(created as PlannedActivity)
  }

  for (const item of (plannedItems ?? []).filter(item => item.repeat_rule !== 'none')) {
    if (item.series_id) continue
    const { data: source, error: seriesError } = await supabase.from('planned_activities')
      .update({ series_id: item.id }).eq('id', item.id).select().single()
    if (seriesError || !source) {
      console.error('[SMS] Repeating task setup failed:', seriesError?.message)
      continue
    }
    await ensureNextOccurrence(supabase, source as PlannedActivity)
  }

  await trackEvent(supabase, {
    eventName: 'sms_plan_parsed',
    profile,
    userId: profile.user_id,
    properties: {
      item_count: plannedItems?.length ?? 0,
      raw_length: body.length,
      parsed,
    },
  })

  const firstItem = plannedItems[0]
  const reply = firstItem
    ? buildInboundAcknowledgement(firstItem.note || firstItem.label, firstItem.expected_time)
    : 'Thanks, noted.'
  await logSmsMessage(supabase, {
    householdId: profile.household_id,
    profileId: profile.id,
    direction: 'outbound',
    purpose: 'inbound_plan_reply',
    phoneE164: from,
    body: reply,
    status: 'twiml_reply',
    metadata: { parsed, planned_item_ids: plannedItems?.map(item => item.id) ?? [] },
  })

  return xmlResponse(reply)
}
