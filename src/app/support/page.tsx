import { SiteFrame, SiteHeading, SiteLink, SiteSection } from '@/components/site/SiteFrame'

export default function SupportPage() {
  return <SiteFrame>
    <header><SiteHeading>Support</SiteHeading><p>A person answers these.</p></header>
    <SiteSection title="Getting hold of us"><SiteLink href="mailto:getcontextapp@gmail.com">Email Context support</SiteLink></SiteSection>
    <SiteSection title="Questions we get" rule>
      <h3>I did not get the code to sign in</h3><p>Check the number or email you used and wait a few minutes before asking for another code.</p>
      <SiteLink href="/auth/no-code">Get sign-in help</SiteLink>
      <h3>Does it work without the internet?</h3><p>You may need a connection to open your day and change it.</p>
      <h3>Can I use it on a tablet and a phone?</h3><p>Yes. Sign in to the same account on each device.</p>
      <h3>What if my care partner and I disagree about something?</h3><p>You can review your own day. Ask support if you need help with a mark or a shared plan.</p>
      <h3>Can my doctor get access?</h3><p>Context does not give doctors a sign-in to your account.</p>
      <h3>I am setting this up for someone else</h3><p>Use the household invitation. The person you help keeps their own account.</p>
      <h3>The price is a problem</h3><p>You can start for free. Write to us if you have questions about plans.</p>
    </SiteSection>
  </SiteFrame>
}
