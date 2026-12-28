import { SiteFrame, SiteHeading, SiteLink } from '@/components/site/SiteFrame'
import { Card } from '@/components/today/primitives'
import { inset } from '@/components/daily-loop/frame-style'

export default function CarePage() {
  return <SiteFrame>
    <SiteHeading>For care partners</SiteHeading>
    <Card title="Help with their day"><div style={inset}>
      <p>The person you support can invite you to Context. You can see the parts of their day that Context shares with your role.</p>
      <p>They can grant or turn off calendar management.</p>
    </div></Card>
    <Card title="Their words belong to them"><div style={inset}>
      <p>Context does not sell their words. It does not send anything to a doctor on their behalf.</p>
      <SiteLink href="/privacy">Read the privacy policy</SiteLink>
    </div></Card>
    <SiteLink href="/join">I have an invitation</SiteLink>
  </SiteFrame>
}
