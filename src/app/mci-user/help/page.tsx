import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { CallContact } from '@/components/participant/HelpActions'
import { Open, ParticipantNav } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'
import { careContact, participant } from '../participant-data'

export default async function HelpPage() {
  const contact = await careContact(await participant())
  return <Frame title="Help" back="/mci-user">
    {contact?.phone && <CallContact contact={contact} hero />}
    <Open href="/mci-user/help/now" label="I need help now" />
    <Card title="Or ask Context"><div style={inset}>
      <Open href="/mci-user/add/ask" label="Ask Context" />
      <Open href="/mci-user#todays-plan" label="What is next?" />
      <Open href="/mci-user/recap" label="My day so far" />
      <Open href="/mci-user#recovery-entry" label="Something looks wrong" />
    </div></Card>
    <p>Looking here changes nothing.</p>
    <ParticipantNav active="Help" />
  </Frame>
}
