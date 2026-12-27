import { NextRequest, NextResponse } from 'next/server'
import { participant } from '../../../participant-data'

export async function GET(request: NextRequest) {
  const { supabase, profile, user } = await participant()
  const kind = request.nextUrl.searchParams.get('kind')
  if (kind !== 'plans' && kind !== 'recaps') return new NextResponse('Choose plans or recaps.', { status: 400 })

  // A cursor keeps the download complete even when PostgREST caps each response.
  const records: Record<string, unknown>[] = []
  let after: string | undefined
  while (true) {
    const query = kind === 'plans'
      ? supabase.from('planned_activities').select('id,label,note,planned_for,expected_period,expected_time,status,repeat_rule')
        .eq('household_id', profile.household_id).eq('created_by', profile.id).or(`assigned_to.eq.${profile.id},assigned_to.is.null`)
      : supabase.from('reflections').select('id,reflection_date,raw_input,source').eq('user_id', user.id)
    const page = query.order('id').limit(200)
    const { data, error } = await (after ? page.gt('id', after) : page)
    if (error) return new NextResponse('Context could not make your file. Please try again.', { status: 500 })
    if (!data.length) break
    records.push(...data)
    after = data.at(-1)?.id
  }
  return NextResponse.json(records, { headers: {
    'Content-Disposition': `attachment; filename="context-${kind}.json"`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  } })
}
