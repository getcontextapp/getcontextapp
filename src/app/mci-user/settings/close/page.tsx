import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Open } from '@/components/participant/Navigation'
import { FlatGroup } from '@/components/participant/FlatList'
import { participant } from '../../participant-data'

export default async function ClosePage() {
  await participant()
  return <Frame title="Close your account" back="/mci-user/settings">
    <p>Opening this page leaves your account open.</p>
    <FlatGroup title="What happens"><div style={inset}>
      <p>Contact Context support to request a copy of your information or ask to close your account.</p>
      <p>Plans in your external calendar stay there.</p>
      <Open href="mailto:getcontextapp@gmail.com?subject=Request%20a%20copy%20of%20my%20Context%20information" label="Take a copy first" />
      <Open href="mailto:getcontextapp@gmail.com?subject=Request%20to%20close%20my%20Context%20account" label="Request account closure" />
    </div></FlatGroup>
  </Frame>
}
