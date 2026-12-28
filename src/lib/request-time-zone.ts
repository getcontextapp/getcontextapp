import 'server-only'

import { cookies } from 'next/headers'
import { deviceTimeZoneCookie, validTimeZone } from './device-time-zone'

export async function participantTimeZone(stored: string, role = 'mci_user') {
  if (role !== 'mci_user') return stored
  const value = (await cookies()).get(deviceTimeZoneCookie)?.value
  return validTimeZone(value) ?? stored
}
