import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { AcceptInvite } from '@/components/participant/AcceptInvite'
import { Open } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'
import { createServerClient } from '@/lib/supabase-server'

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams
  const valid = typeof code === 'string' && /^[A-Z0-9]{6}$/i.test(code)
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  return <Frame title="You have been invited to help" back="/">
    {valid ? <>
      <Card title="What saying yes means"><div style={inset}>
        <p>Sign in and review the household code. The person who invited you can manage your access in Context.</p>
      </div></Card>
      <AcceptInvite code={code} signedIn={Boolean(user)} />
    </> : <p>Ask the person who invited you for their six-character household code.</p>}
    {!valid && <Open href="/onboarding/household?setup=care-partner" label="Enter a household code" />}
  </Frame>
}
