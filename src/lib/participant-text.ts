import { releaseUsage, reserveUsage } from '@/lib/entitlements'
import { sendSMS } from '@/lib/twilio'

// Authentication codes and care partner messages use separate paths.
export async function sendParticipantText(accountId: string, phone: string, body: string) {
  let period: string | null
  try {
    period = await reserveUsage(accountId, 'texts')
    if (!period) {
      return { sid: null, status: 'limit_reached', error: 'Participant text limit reached.' }
    }
  } catch {
    return { sid: null, status: 'failed', error: 'Could not check the participant text limit.' }
  }
  const result = await sendSMS(phone, body)
  if (!result.sid) await releaseUsage(accountId, 'texts', period)
  return result
}
