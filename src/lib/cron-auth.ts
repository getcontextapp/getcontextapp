import type { NextRequest } from 'next/server'

/** Scheduled routes must fail closed if production auth is misconfigured. */
export function hasValidCronAuth(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret) return false
  return request.headers.get('authorization') === `Bearer ${secret}`
}
