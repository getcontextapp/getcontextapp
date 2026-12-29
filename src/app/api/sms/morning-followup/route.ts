import { NextRequest, NextResponse } from 'next/server'
import { hasValidCronAuth } from '@/lib/cron-auth'

// No absence notifications are sent to a care partner.
export async function GET(request: NextRequest) {
  if (!hasValidCronAuth(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ processed: 0, mciFollowups: 0, careAlerts: 0 })
}
