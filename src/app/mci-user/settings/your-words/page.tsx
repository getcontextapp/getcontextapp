import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Open } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'
import tokens from '../../../../../docs/handoff/design-tokens.json'
import { participant } from '../../participant-data'

const download = {
  display: 'inline-flex', alignItems: 'center', minHeight: tokens.target.standard,
  fontSize: tokens.button.scale.standard.fontSize, fontWeight: tokens.button.scale.standard.weight,
  color: tokens.color.text.link.value, textDecoration: 'underline',
}

export default async function YourWordsPage() {
  await participant()
  return <Frame title="Your words" back="/mci-user/settings">
    <Card title="Take a copy"><div style={inset}>
      <p>Download the plans you wrote for yourself or the words you saved in your recaps. Each comes in a JSON text file.</p>
      <a style={download} href="/mci-user/settings/your-words/download?kind=plans" download>Download my plans</a>
      <a style={download} href="/mci-user/settings/your-words/download?kind=recaps" download>Download my recaps</a>
      <Open href="/mci-user/journal" label="Read your notes" />
    </div></Card>
    <Card title="Your account"><div style={inset}>
      <p>Ask Context support if you want to close your account.</p>
      <Open href="/mci-user/settings/close" label="Close my account" />
    </div></Card>
  </Frame>
}
