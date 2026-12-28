import { SiteFrame, SiteHeading, SiteSection } from '@/components/site/SiteFrame'

export default function HowPage() {
  return <SiteFrame>
    <header><SiteHeading>How it works</SiteHeading>
      <p>Context holds one day at a time and hands it back to you in pieces you can act on.</p>
    </header>
    <SiteSection title="Putting something in">
      <p>Type it the way you would say it to a person. “Dentist Tuesday at three, bring the insurance card” goes in as one sentence.</p>
      <p>You can also speak it, or work from a photo of a handwritten note, a letter or an appointment card.</p>
      <h3>Why Context always shows you what it heard</h3>
      <p>Speech recognition and handwriting reading both get things wrong. You see the words and agree before saving.</p>
    </SiteSection>
    <SiteSection title="Being told at the right time" rule>
      <p>A reminder is more useful while there is still time to act.</p>
      <table><thead><tr><th scope="col">What it is</th><th scope="col">When you hear about it</th></tr></thead><tbody>
        <tr><th scope="row">A linked appointment</th><td>At the reminder time you set.</td></tr>
        <tr><th scope="row">Medicine</th><td>At the time set for your plan.</td></tr>
        <tr><th scope="row">A task with a time</th><td>Before its time, if reminders are on.</td></tr>
        <tr><th scope="row">A task with no time</th><td>It sits in a separate group on Today.</td></tr>
        <tr><th scope="row">A place</th><td>Open it from Find on the web.</td></tr>
      </tbody></table>
    </SiteSection>
    <SiteSection title="Answering" rule><p>You choose how to mark a plan. Marks stay in Context and do not change your linked calendar.</p></SiteSection>
    <SiteSection title="The end of the day" rule><p>Reply to the evening text or write in the app. The words go into the same recap.</p></SiteSection>
    <SiteSection title="What happens to yesterday"><p>Open an earlier date from Find or Calendar to see that day again.</p></SiteSection>
  </SiteFrame>
}
