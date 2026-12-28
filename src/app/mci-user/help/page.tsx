import { Frame } from '@/components/daily-loop/Frame'
import { FlatGroup, FlatRow } from '@/components/participant/FlatList'
import { CallContact } from '@/components/participant/HelpActions'
import { Open, ParticipantNav } from '@/components/participant/Navigation'
import { careContact, participant } from '../participant-data'
import tokens from '../../../../docs/handoff/design-tokens.json'

export default async function HelpPage() {
  const contact = await careContact(await participant())
  return <Frame title="Help" back="/mci-user">
    {contact?.phone && <><CallContact contact={contact} hero /><p>{contact.name} is your care partner.</p></>}
    <Open href="/mci-user/help/now" label="I need help now" />
    <div style={{ marginInline: -tokens.space.pageGutter }}>
      <FlatGroup title="Or ask Context">
        <FlatRow title="What is next?" description="Shows your day" href="/mci-user#todays-plan" />
        <FlatRow title="My day so far" description="Shows what is done" href="/mci-user/recap" />
        <FlatRow title="Something looks wrong" description="Tell Context about it" href="/mci-user#recovery-entry" />
        <FlatRow title="Ask Context" description="See an example" href="/mci-user/add/ask" />
      </FlatGroup>
    </div>
    <p>Looking here changes nothing.</p>
    <ParticipantNav active="Help" />
  </Frame>
}
