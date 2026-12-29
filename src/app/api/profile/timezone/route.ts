import { NextResponse } from 'next/server'
import { validTimeZone } from '@/lib/device-time-zone'
import { createServerClient } from '@/lib/supabase-server'

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null)
  const timezone = validTimeZone(body?.timezone)
  if (!timezone) return NextResponse.json({ error: 'Invalid timezone.' }, { status: 400 })

  const db = await createServerClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user || body?.userId !== user.id) return new Response(null, { status: 401 })
  const { error } = await db.from('profiles').update({ timezone }).eq('user_id', user.id)
    .eq('role', 'mci_user').neq('timezone', timezone)
  return new Response(null, { status: error ? 503 : 204 })
}
