import { participantTimeZone } from '@/lib/request-time-zone'
import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { getLocalDateKey } from '@/lib/dates'
import { CaptureDraft } from '@/components/daily-loop/CaptureDraft'

export default async function AddLayout({ children }: { children: ReactNode }) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role,timezone').eq('user_id', user.id).maybeSingle()
  if (profile?.role !== 'mci_user') redirect('/')
  return <CaptureDraft plannedFor={getLocalDateKey(new Date(), await participantTimeZone(profile.timezone))}>{children}</CaptureDraft>
}
