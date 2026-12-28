import { SiteFrame, SiteHeading, SiteLink } from '@/components/site/SiteFrame'
import { Card } from '@/components/today/primitives'
import { inset } from '@/components/daily-loop/frame-style'
import tokens from '../../../docs/handoff/design-tokens.json'

export default function AccessibilityPage() {
  return <SiteFrame>
    <SiteHeading>Accessibility</SiteHeading>
    <Card title="Using Context"><div style={inset}>
      <p>Standard app buttons use {tokens.button.scale.standard.fontSize}px labels and a minimum height of {tokens.button.control.minHeight}px on converted screens.</p>
      <p>You can use browser zoom. The app uses words as well as colour to show what a control does.</p>
      <p>Voice depends on your browser. You can type a plan instead.</p>
    </div></Card>
    <Card title="Tell us what gets in the way"><div style={inset}>
      <p>We have more testing to do across devices and assistive tools.</p>
      <SiteLink href="mailto:getcontextapp@gmail.com?subject=Accessibility%20at%20Context">Email Context</SiteLink>
    </div></Card>
  </SiteFrame>
}
