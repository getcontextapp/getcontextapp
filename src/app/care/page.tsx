import { SiteFrame, SiteHeading, SiteLink, SiteSection } from '@/components/site/SiteFrame'

export default function CarePage() {
  return <SiteFrame>
    <header><SiteHeading>For care partners</SiteHeading>
      <p>If you are helping someone, this page is about what you will and will not be able to see, and why those limits exist.</p></header>
    <SiteSection title="The short version"><p>Their day is theirs. A thing left unmarked may still have been done. Context does not guess.</p></SiteSection>
    <SiteSection title="What you can be given" rule>
      <table><thead><tr><th scope="col">Thing</th><th scope="col">What it means</th></tr></thead><tbody>
        <tr><th scope="row">Their day</th><td>See their schedule after joining their household.</td></tr>
        <tr><th scope="row">Adding and changing</th><td>The person can grant or turn off calendar management.</td></tr>
        <tr><th scope="row">Sending a reminder</th><td>Send a reminder from your care partner view.</td></tr>
      </tbody></table>
    </SiteSection>
    <SiteSection title="What you will never be given"><ul><li>Their live location</li><li>When they last used their phone</li><li>Access to sign in as them</li></ul></SiteSection>
    <SiteSection title="Why reminders are capped" rule><p>A reminder is a choice. If you need to talk about something, call them directly.</p></SiteSection>
    <SiteSection title="Your notes"><p>Read the privacy policy before sharing information about yourself or the person you help.</p>
      <SiteLink href="/privacy">Read the privacy policy</SiteLink><SiteLink href="/join">I have an invitation</SiteLink></SiteSection>
  </SiteFrame>
}
