import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Open } from '@/components/participant/Navigation'
import { FlatGroup } from '@/components/participant/FlatList'
import { participant } from '../../participant-data'

export default async function AfterPage() {
  await participant()
  return <Frame title="If something happens to you" back="/mci-user/settings">
    <p>You can ask Context support about planning ahead for your account.</p>
    <FlatGroup title="What someone could do"><div style={inset}>
      <p>Someone with the legal authority to act can ask Context support about closing your account.</p>
    </div></FlatGroup>
    <FlatGroup title="Your account access"><div style={inset}>
      <p>Opening this page gives nobody access to your account.</p>
      <Open href="mailto:getcontextapp@gmail.com?subject=Planning%20ahead%20for%20my%20Context%20account" label="Email Context support" />
      <Open href="/mci-user/settings" label="Leave this for now" />
    </div></FlatGroup>
  </Frame>
}
