import { Frame } from '@/components/daily-loop/Frame'
import { HelpNowActions } from '@/components/participant/HelpActions'
import { Open } from '@/components/participant/Navigation'
import { careContact, participant } from '../../participant-data'

export default async function HelpNowPage() {
  const context = await participant()
  const [contact, last] = await Promise.all([
    careContact(context),
    context.supabase.from('timeline_events').select('text').eq('user_id', context.user.id)
      .order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ])
  return <Frame title="What do you need right now?" back="/mci-user/help">
    <HelpNowActions contact={contact} recent={last.data?.text} />
    <Open href="/mci-user#todays-plan" label="See today’s list" />
    <p>Opening this page does not tell your care partner.</p>
  </Frame>
}
