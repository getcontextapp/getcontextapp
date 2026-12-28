import { SiteDocument } from '@/components/site/SiteDocument'

export const metadata = { title: "Privacy · Context" }

export default function PrivacyPage() {
  return <SiteDocument name="privacy">
<nav><div className={"wrap"}>
  <a className={"brand"} href={"/"} style={{"textDecoration": "none", "color": "inherit"}}><i></i>Context</a>
  <span className={"navlinks"}><a className={"l"} href={"/how"}>How it works</a><a className={"l"} href={"/care"}>For care partners</a><a className={"l"} href={"/#price"}>Pricing</a><a className={"l"} href={"/support"}>Support</a></span>
  <a className={"cta"} href={"/#start"}>Get started</a>
</div></nav>
<main className={"doc"} style={{"paddingTop": "88px"}}>
  <h1>Privacy</h1>
  <p className={"intro"}>What Context saves, who can see it, and how long we keep it. Written to be read once and understood, not to protect us.</p>

<h2 id={"keeps"}>What is saved</h2>
<ul>
  <li>The things you put in, and your days</li>
  <li>Your recaps, in your own words</li>
  <li>Photographs you take of notes and letters</li>
  <li>Your mobile number</li>
  <li>What came in from a calendar or list you connected</li>
</ul>

<h2>Who can see it</h2>
<p><b>You.</b> All of it, at any time, and you can download the lot.</p>
<p><b>The person helping you</b>, if you have one, and only the parts you switched on. You
   can switch any of them off and they cannot switch anything back on.</p>
<p><b>Nobody else.</b> Not a doctor, not your family, not an insurer, not an advertiser.
   We do not sell what you write and we do not show it to anyone to make money.</p>

<h2>Doctors</h2>
<p>No clinician has a login to Context and none can be given one. If you want your doctor
   to see something, you make a file yourself and hand it over. That file holds dates,
   times and counts. It does not hold the name of any medicine, what any appointment was
   for, or anything you wrote.</p>

<h2>Where it lives</h2>
<p>On our servers in the United States, encrypted on the way there and while it sits there.
   Photographs are read by a machine to find the words in them and are not looked at by a
   person.</p>
<p>What you say is sent to be written down. The recording is not kept once the words
   are written down, and nobody listens to it.</p>

<h2>How long we keep it</h2>
<p>For as long as you use Context. If you delete something it is gone within thirty days.
   If you close your account everything goes within thirty days and we cannot get it back
   after that.</p>
<p>Context never deletes anything on its own. Not after a year of silence, not if you stop
   paying, not if you stop opening the app.</p>

<h2>Location</h2>
<p>If you turn on places, your phone works out when you have arrived somewhere you set up.
   That stays on your phone. It is not sent to us, it is not shown to anyone helping you,
   and it is not in any file you make for a doctor.</p>

<div className={"dark"}>
<h2>Things we do not do</h2>
<p>We do not track you across other apps or websites. We do not build an advertising
   profile. We do not use what you write to train anything. We have no business model that
   depends on knowing more about you than you have told us.</p>
</div>

<p className={"updated"}>Last updated 23 December 2026.</p>

</main>
<footer><div className={"wrap"}>
  <div className={"fgrid"}>
    <div><div className={"brand"} style={{"fontSize": "24px"}}><i></i>Context</div>
      <p className={"disc"} style={{"marginTop": "18px"}}>A place to put your day.</p></div>
    <div><h5>Product</h5><a href={"/how"}>How it works</a><a href={"/care"}>For care partners</a><a href={"/#price"}>Pricing</a><a href={"/#start"}>Get started</a></div><div><h5>Help</h5><a href={"/support"}>Support</a><a href={"/support#contact"}>Contact</a><a href={"/accessibility"}>Accessibility</a></div><div><h5>Legal</h5><a href={"/privacy"}>Privacy</a><a href={"/terms"}>Terms</a><a href={"/privacy#keeps"}>What Context keeps</a></div>
  </div>
  <p className={"disc"}>&copy; 2026 Context. Not a medical device and not a substitute for care.
    For anything that matters, set an alarm on your phone as well.</p>
</div></footer>
  </SiteDocument>
}
