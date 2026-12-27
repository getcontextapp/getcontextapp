import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Open } from '@/components/participant/Navigation'
import { consentSections } from '@/components/participant/consent-copy'
import { Card } from '@/components/today/primitives'
import { participant } from '../../participant-data'

export default async function ConsentPage() {
  await participant()
  return <Frame title="What Context keeps" back="/mci-user/settings">
    {consentSections.map(section => <Card key={section.title} title={section.title}>
      <div style={inset}>{section.lines.map(line => <p key={line}>{line}</p>)}</div>
    </Card>)}
    <Open href="/terms" label="Read the full terms" />
    <Open href="/mci-user/settings" label="I understand" />
  </Frame>
}
