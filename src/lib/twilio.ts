import twilio from 'twilio'
import { APP_URL } from '@/lib/sms'
import { isStagingEnvironment, stagingSmsAllowed } from '@/lib/environment-safety'

const accountSid = process.env.TWILIO_ACCOUNT_SID!
const authToken  = process.env.TWILIO_AUTH_TOKEN!
const fromNumber = process.env.TWILIO_PHONE_NUMBER!  // E.164, e.g. +18005550100

let _client: ReturnType<typeof twilio> | null = null

function getClient() {
  if (!_client) _client = twilio(accountSid, authToken)
  return _client
}

export async function sendSMS(to: string, body: string) {
  if (!stagingSmsAllowed(to)) {
    console.warn('[Twilio] Blocked non-allowlisted staging recipient.')
    return { sid: null, status: 'blocked_staging', error: 'Recipient is not allowlisted for staging.' }
  }
  if (isStagingEnvironment() && !accountSid) {
    return { sid: null, status: 'blocked_staging', error: 'Twilio is not configured for staging.' }
  }
  const client = getClient()
  try {
    const message = await client.messages.create({
      to,
      from: fromNumber,
      body,
      statusCallback: `${APP_URL}/api/twilio/status`,
    })
    return { sid: message.sid, status: message.status, error: null }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown Twilio error'
    console.error('[Twilio] SMS failed:', message)
    return { sid: null, status: 'failed', error: message }
  }
}
export {
  buildReentryMessage,
  buildPendingPlanReminderMessage,
  buildDueReminderMessage,
  buildContextRankNudgeMessage,
  buildDailySummaryMessage,
  buildPersonalDailySummaryMessage,
  buildInternalPersonalDailySummaryMessage,
  buildPersonalWeeklySummaryMessage,
  buildCarePartnerWeeklySummaryMessage,
} from '@/lib/sms-templates'
