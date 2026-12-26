import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { runWeeklySummaryNotifications } from '@/lib/weekly-summary-notifications'
import { hasValidCronAuth } from '@/lib/cron-auth'

export async function GET(request: NextRequest) {
  if (!hasValidCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const result = await runWeeklySummaryNotifications(createServiceClient())
  return NextResponse.json(result)
}
