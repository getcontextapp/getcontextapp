import { SiteFrame, SiteHeading, SiteLink } from '@/components/site/SiteFrame'
import { Card } from '@/components/today/primitives'
import { inset } from '@/components/daily-loop/frame-style'

export default function HowPage() {
  return <SiteFrame>
    <SiteHeading>How it works</SiteHeading>
    <Card title="Put a plan in"><div style={inset}><p>Type or speak in your own words. Read the plan back and choose whether to save it.</p></div></Card>
    <Card title="When Context brings it up"><div style={inset}>
      <table className="w-full text-left">
        <caption className="text-left">Examples of reminders</caption>
        <thead><tr><th scope="col">What</th><th scope="col">When</th></tr></thead>
        <tbody>
          <tr><th scope="row">A plan with a time</th><td>Before its time, if reminders are on.</td></tr>
          <tr><th scope="row">A linked appointment</th><td>At the reminder time you set.</td></tr>
          <tr><th scope="row">Your recap</th><td>In the evening, at your chosen time.</td></tr>
        </tbody>
      </table>
    </div></Card>
    <SiteLink href="/auth/login" primary>Get Context</SiteLink>
  </SiteFrame>
}
