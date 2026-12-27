import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Open } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'
import { participant } from '../../participant-data'

export default async function AfterPage() {
  await participant()
  return <Frame title="If something happens to you" back="/mci-user/settings">
    <Card title="Planning ahead"><div style={inset}>
      <p>Ask Context support about naming someone to request closure of your account. A person named for closure would need to show that they have the legal authority to act.</p>
      <p>Opening this page gives nobody access to your account.</p>
      <Open href="mailto:getcontextapp@gmail.com?subject=Planning%20ahead%20for%20my%20Context%20account" label="Email Context support" />
      <Open href="/mci-user/settings" label="Leave this for now" />
    </div></Card>
  </Frame>
}
