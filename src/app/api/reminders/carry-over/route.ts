import { NextRequest, NextResponse } from 'next/server'
import { hasValidCronAuth } from '@/lib/cron-auth'

/** Retained as a harmless response for stale schedulers; the second evening list is retired. */
export async function GET(request: NextRequest) {
  if (!hasValidCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json({ sent: 0, retired: true })
}
