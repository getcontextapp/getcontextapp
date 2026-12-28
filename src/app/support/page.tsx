import { SiteFrame, SiteHeading, SiteLink } from '@/components/site/SiteFrame'
import { Card } from '@/components/today/primitives'
import { inset } from '@/components/daily-loop/frame-style'

export default function SupportPage() {
  return <SiteFrame>
    <SiteHeading>Support</SiteHeading>
    <Card title="My sign-in code did not arrive"><div style={inset}><p>Check the number or email you used. You can send another code from sign-in.</p>
      <SiteLink href="/auth/no-code">Get sign-in help</SiteLink></div></Card>
    <Card title="I got a text I did not want"><div style={inset}><p>Reply STOP to stop Context texts. Reply START to turn them back on.</p></div></Card>
    <Card title="I want a copy or want to close my account"><div style={inset}>
      <p>Contact Context and tell us what you need.</p>
      <SiteLink href="mailto:getcontextapp@gmail.com">Email Context support</SiteLink>
    </div></Card>
  </SiteFrame>
}
