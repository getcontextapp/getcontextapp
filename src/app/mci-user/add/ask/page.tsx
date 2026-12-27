import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Open } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'

export default function AskPage() {
  return <Frame title="Ask Context" back="/mci-user/help">
    <Card title="What it can and cannot do"><div style={inset}>
      <p>Ask Context is not available yet. You can look up your plans or use memory help on Today.</p>
      <Open href="/mci-user/find" label="Find a plan" />
      <Open href="/mci-user#recovery-entry" label="Open memory help" />
      <Open href="/mci-user/add" label="Add a reminder" />
    </div></Card>
  </Frame>
}
