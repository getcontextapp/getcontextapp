import { notFound, redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import { Card } from '@/components/today/primitives'

export default async function MarkAuthorProfile({ params }: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await params
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(profileId)) notFound()

  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // Profile RLS limits this read to the viewer's own profile and household.
  const { data } = await supabase.from('profiles').select('display_name').eq('id', profileId).maybeSingle()
  if (!data) notFound()
  return <main><Card title={data.display_name}><p>Context household member</p></Card></main>
}
