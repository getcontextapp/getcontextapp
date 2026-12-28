import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { CallContact } from '@/components/participant/HelpActions'
import { Open, ParticipantNav } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'
import { careContact, participant } from '../participant-data'

export default async function HelpPage() {
  const contact = await careContact(await participant())
  return <Frame title="Help" back="/mci-user">
    {contact?.phone && <><CallContact contact={contact} hero /><p>{contact.name} is your care partner.</p></>}
    <Open href="/mci-user/help/now" label="I need help now" />
    <Card title="Or ask Context"><div style={inset}>
      <Open href="/mci-user/add/ask" label="Ask Context" />
      <Card title="What is next?" description="Shows your day">
        <div style={inset}><Open href="/mci-user#todays-plan" label="Open" name="Open what is next" /></div></Card>
      <Card title="My day so far" description="Shows what is done">
        <div style={inset}><Open href="/mci-user/recap" label="Open" name="Open my day so far" /></div></Card>
      <Card title="Something looks wrong" description="Tell Context about it">
        <div style={inset}><Open href="/mci-user#recovery-entry" label="Open" name="Open memory help" /></div></Card>
    </div></Card>
    <p>Looking here changes nothing.</p>
    <ParticipantNav active="Help" />
  </Frame>
}
