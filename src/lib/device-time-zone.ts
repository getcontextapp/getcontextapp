export const deviceTimeZoneCookie = 'context-device-timezone'

export function validTimeZone(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 80 || !/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(value)) return
  try {
    return new Intl.DateTimeFormat('en', { timeZone: value }).resolvedOptions().timeZone
  } catch {
    return undefined
  }
}
