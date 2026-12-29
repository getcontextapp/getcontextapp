import { reserveUsage } from '@/lib/entitlements'
import { sendSMS } from '@/lib/twilio'

// Authentication codes and care partner messages use separate paths.
export async function sendParticipantText(accountId: string, phone: string, body: string) {
  try {
    if (!await reserveUsage(accountId, 'texts')) {
      return { sid: null, status: 'limit_reached', error: 'Participant text limit reached.' }
    }
  } catch {
    return { sid: null, status: 'failed', error: 'Could not check the participant text limit.' }
  }
  return sendSMS(phone, body)
}
