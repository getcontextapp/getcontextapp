import type { SupabaseClient } from '@supabase/supabase-js'
import type { SmsPurpose } from '@/types'

const DEFAULT_APP_URL = 'https://getcontextapp.com'

export function getAppUrl() {
  const rawUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || DEFAULT_APP_URL

  try {
    const url = new URL(rawUrl)
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      return DEFAULT_APP_URL
    }
    return `${url.origin}${url.pathname}`.replace(/\/$/, '')
  } catch {
    return DEFAULT_APP_URL
  }
}

export const APP_URL = getAppUrl()
export {
  SMS_DOMAIN,
  SMS_OPT_OUT_FOOTER,
  SMS_UNKNOWN_NUMBER_REPLY,
  SMS_CARE_PARTNER_LIMIT_REPLY,
  SMS_HELP_REPLY,
  SMS_STOP_REPLY,
  SMS_START_REPLY,
  SMS_EMPTY_REPLY,
  dashboardLink,
  reflectionLink,
  itemLink,
  isGsm7,
  smsSegmentCount,
  assertSingleGsm7Segment,
  normalizeSmsTitle,
  truncateSmsLabel,
  quoteSmsItem,
  formatSmsTime,
  itemPhrase,
  buildMorningPrompt,
  buildPendingPlanReminderMessage,
  buildTMinusReminderMessage,
  buildDueReminderMessage,
  buildContextRankNudgeMessage,
  buildScheduledReminderSms,
  buildCarePartnerReminderFallback,
  buildResearchFollowupMessage,
  buildPlanUpdateReply,
  smsNoWaiting, smsNoCompleted, smsNoTasks, smsNoRepeating, smsAlreadyDone, smsMarkedDone, smsMovedBack,
  smsDeleted, smsStoppedRepeating, smsKeptForLater, smsSetAside, smsActionError,
  smsNothingDeleted, smsDeletePrompt, smsCancelled,
  smsReflectionSaveError, smsInvalidMoveSelection, smsSafeUpdateError,
  smsPendingChoice, smsCompletedChoice, smsDeleteChoice, smsDeleteConfirm, smsStopRepeatChoice,
  smsKeepPossible, smsNothingMoved, smsMovedToTomorrow, smsReflectionSaved,
  buildWelcomeMessage,
  buildMorningFollowup,
  buildCarePartnerNoResponse,
  buildCarePartnerNoResponseAlert,
  buildPlanSavedReply,
  buildInboundAcknowledgement,
  buildInternalPersonalDailySummaryMessage,
  buildReentryMessage,
  buildDailySummaryMessage,
  buildPersonalDailySummaryMessage,
  buildPersonalWeeklySummaryMessage,
  buildCarePartnerWeeklySummaryMessage,
  twiml,
} from './sms-templates'
export type { SmsPlanItem, TMinusSmsInput } from './sms-templates'

export type SmsOptOutIntent = 'clear' | 'ambiguous' | null

/**
 * Twilio's keyword matcher is intentionally narrow. This catches clear
 * sentence-form revocations without treating ordinary messages such as
 * "I stopped by the shop" as an opt-out.
 */
export function detectSmsOptOutIntent(body: string): SmsOptOutIntent {
  const value = body.trim().toLowerCase().replace(/[.!?,]+$/g, '').replace(/\s+/g, ' ')
  if (!value) return null
  if (/^(stop|stopall|unsubscribe|cancel|end|quit)$/.test(value)) return 'clear'
  if (/^(please\s+)?(stop|unsubscribe|cancel|end|quit)(\s+please)?$/.test(value)) return 'clear'
  if (/^(please\s+)?(stop|unsubscribe|cancel|end|quit)\s+(all|these|the|my)?\s*(texts?|messages?|sms|reminders?)$/.test(value)) return 'clear'
  if (/\b(please\s+)?(stop\w*|unsubscribe|cancel)\b.*\b(texts?|messages?|sms|reminders?)\b/.test(value)) return 'clear'
  if (/\b(stop\w*|unsubscribe|cancel|end|quit)\b/.test(value)) return 'ambiguous'
  return null
}

export function normalizePhone(phone: string) {
  const trimmed = phone.trim()
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length === 10) return `+1${digits}`
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`
  if (trimmed.startsWith('+') && digits.length > 0) return `+${digits}`
  return trimmed
}

export type PhoneSaveError = {
  code?: string
  message?: string | null
}

export function getPhoneSaveErrorMessage(error: PhoneSaveError) {
  const message = error.message ?? ''

  if (
    error.code === '23505' ||
    message.includes('profiles_phone_e164_unique') ||
    message.includes('duplicate key') ||
    message.includes('unique constraint')
  ) {
    return 'That phone number is already connected to another Context profile. Please use a different number.'
  }

  return message || 'Could not save this phone number.'
}

export async function logSmsMessage(
  supabase: SupabaseClient,
  input: {
    householdId?: string | null
    profileId?: string | null
    direction: 'inbound' | 'outbound'
    purpose: SmsPurpose
    phoneE164: string
    body: string
    twilioSid?: string | null
    reminderLogId?: string | null
    status?: string | null
    metadata?: Record<string, unknown>
  },
) {
  const row: Record<string, unknown> = {
    household_id: input.householdId ?? null,
    profile_id: input.profileId ?? null,
    direction: input.direction,
    purpose: input.purpose,
    phone_e164: normalizePhone(input.phoneE164),
    body: input.body,
    twilio_sid: input.twilioSid ?? null,
    status: input.status ?? 'recorded',
    metadata: input.metadata ?? {},
  }
  if (input.reminderLogId) row.reminder_log_id = input.reminderLogId

  const { error } = await supabase.from('sms_messages').insert(row)
  if (error?.code === '42703' && 'reminder_log_id' in row) {
    delete row.reminder_log_id
    const { error: retryError } = await supabase.from('sms_messages').insert(row)
    if (retryError) console.error('[SMS] Log failed:', retryError.message)
  } else if (error) {
    console.error('[SMS] Log failed:', error.message)
  }

  if (input.profileId || input.householdId) {
    const normalizedPhone = normalizePhone(input.phoneE164)
    const { error: analyticsError } = await supabase.from('analytics_events').insert({
      user_id: null,
      profile_id: input.profileId ?? null,
      household_id: input.householdId ?? null,
      role: null,
      event_name: `sms_${input.direction}_${input.purpose}`,
      properties: {
        direction: input.direction,
        purpose: input.purpose,
        status: input.status ?? 'recorded',
        body_length: input.body.length,
        phone_last4: normalizedPhone.slice(-4),
        has_twilio_sid: Boolean(input.twilioSid),
        metadata_keys: Object.keys(input.metadata ?? {}),
      },
    })

    if (analyticsError) console.error('[SMS] Analytics log failed:', analyticsError.message)
  }
}
