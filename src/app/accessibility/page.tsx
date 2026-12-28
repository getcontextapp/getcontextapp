import { SiteFrame, SiteHeading, SiteLink, SiteSection } from '@/components/site/SiteFrame'
import tokens from '../../../docs/handoff/design-tokens.json'

export default function AccessibilityPage() {
  return <SiteFrame>
    <header><SiteHeading>Accessibility</SiteHeading>
      <p>Context is built for people whose sight, hearing or memory has changed.</p></header>
    <SiteSection title="Text"><p>We use Outfit on this site. You can use browser zoom to make the text larger.</p></SiteSection>
    <SiteSection title="Contrast"><p>We use dark text on light pages and light text in dark sections.</p></SiteSection>
    <SiteSection title="Targets"><p>Standard controls on converted app screens use {tokens.button.control.minHeight}px minimum height.</p></SiteSection>
    <SiteSection title="Nothing is hidden"><p>Links have names. On a small screen, the public site links are also listed in the footer.</p></SiteSection>
    <SiteSection title="Colour is never the only signal"><p>Words explain what an item is and what a control does.</p></SiteSection>
    <SiteSection title="Movement"><p>The examples on this site can be read without motion.</p></SiteSection>
    <SiteSection title="Hearing"><p>Reminders also appear as text. If voice is unavailable, you can type your plans.</p></SiteSection>
    <SiteSection title="What we have not done"><p>Context has not been formally audited against WCAG by an outside firm.</p>
      <SiteLink href="mailto:getcontextapp@gmail.com?subject=Accessibility%20at%20Context">Email Context</SiteLink></SiteSection>
  </SiteFrame>
}
