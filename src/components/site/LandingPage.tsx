import { Card, Row, Band, BandCard } from '@/components/today/primitives'
import { inset } from '@/components/daily-loop/frame-style'
import { SiteFrame, SiteHeading, SiteLink } from './SiteFrame'

export function LandingPage() {
  return <SiteFrame>
    <section style={inset}>
      <SiteHeading>Stay on top of your day. Stay independent.</SiteHeading>
      <p>Context helps you remember what matters, know what’s next, and find your way back when you lose your place.</p>
      <div className="flex flex-wrap">
        <SiteLink href="/auth/login" primary>Get Context</SiteLink>
        <SiteLink href="/how">See how it works</SiteLink>
      </div>
    </section>
    <Card title="A day in Context" description="An example day">
      <Band tone="upcoming" label="The rest of today">
        <BandCard tone="upcoming"><Row title="Physiotherapy" time="2 in the afternoon" timeFixed
          source={{ kind: 'appointment', label: 'From your calendar' }} description="Elm Street clinic" /></BandCard>
      </Band>
      <Band tone="later" label="Any time today">
        <BandCard tone="later"><Row title="Water the plants" time="Any time" /></BandCard>
      </Band>
      <Band tone="completed" label="Finished today">
        <BandCard tone="completed"><Row title="Morning walk" time="9 in the morning" description="Marked done" /></BandCard>
      </Band>
    </Card>
    <Card title="Remember what matters"><div style={inset}>
      <p>Put a plan in with your own words. Check what Context heard before you save it.</p>
      <SiteLink href="/how">How it works</SiteLink>
    </div></Card>
    <Card title="Help from someone you trust"><div style={inset}>
      <p>You can use Context on your own or invite a care partner. You decide how they can help.</p>
      <SiteLink href="/care">For care partners</SiteLink>
    </div></Card>
  </SiteFrame>
}
