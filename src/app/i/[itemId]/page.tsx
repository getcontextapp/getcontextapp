import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'

export default async function SmsItemRoute({
  params,
}: {
  params: Promise<{ itemId: string }>
}) {
  const { itemId } = await params
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  const next = `/i/${encodeURIComponent(itemId)}`
  if (!user) redirect(`/auth/login?next=${encodeURIComponent(next)}`)

  const { data: profile } = await supabase.from('profiles').select('id,role,household_id').eq('user_id', user.id).maybeSingle()
  if (!profile?.household_id) redirect('/today')

  const { data: item } = await supabase.from('planned_activities')
    .select('id')
    .eq('id', itemId)
    .eq('household_id', profile.household_id)
    .maybeSingle()
  if (!item) redirect('/today')

  redirect(`${profile.role === 'care_partner' ? '/care-partner' : '/mci-user'}?notificationTask=${encodeURIComponent(item.id)}`)
}
