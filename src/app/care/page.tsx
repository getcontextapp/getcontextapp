import { SiteDocument } from '@/components/site/SiteDocument'

export const metadata = { title: "For care partners · Context" }

export default function CarePage() {
  return <SiteDocument name="care">
<nav><div className={"wrap"}>
  <a className={"brand"} href={"/"} style={{"textDecoration": "none", "color": "inherit"}}><i></i>Context</a>
  <span className={"navlinks"}><a className={"l"} href={"/how"}>How it works</a><a className={"l"} href={"/care"}>For care partners</a><a className={"l"} href={"/#price"}>Pricing</a><a className={"l"} href={"/support"}>Support</a></span>
  <a className={"cta"} href={"/#start"}>Get started</a>
</div></nav>
<main className={"doc"} style={{"paddingTop": "88px"}}>
  <h1>For care partners</h1>
  <p className={"intro"}>If you are helping someone, this page is about what you will and will not be able to see, and why those limits exist. Read it before you set anything up.</p>

<h2>The short version</h2>
<p>Their day is theirs. You see the parts they turn on for you, one at a time. Either of
   you can turn any of it off, at any point, without giving a reason.</p>
<p>You will see gaps, and this is the thing worth understanding before you start. A thing
   left unmarked has very often still been done. Context does not know which, so it says
   nothing rather than guessing at you.</p>

<div className={"rule"}></div>
<h2>What you can be given</h2>
<table><tbody>
  <tr><th>Thing</th><th>What it means</th></tr>
  <tr><td><b>Their day</b></td><td>The times and names of what is on it, as they see it</td></tr>
  <tr><td><b>Their medicines</b></td><td>Dose times, and whether an answer was recorded</td></tr>
  <tr><td><b>Adding and changing</b></td><td>It appears on their day with your name on it</td></tr>
  <tr><td><b>Sending a reminder</b></td><td>Set words only, two a day at most</td></tr>
  <tr><td><b>Marking something done</b></td><td>Tasks only. Never medicine, under any plan</td></tr>
</tbody></table>

<h2>What you will never be given</h2>
<p>These are not features we have yet to build. They are decisions, and they are not for
   sale on any plan.</p>
<ul>
  <li>Whether they opened a message from you, or when</li>
  <li>Where they are, or where they have been</li>
  <li>When they were last on their phone</li>
  <li>Anything they wrote in their recap</li>
  <li>Any count, rate or score of how they are doing</li>
</ul>
<p>Every one of those exists in other products and every one of them turns a relationship
   into supervision. The thing that erodes trust fastest is being checked up on, and a
   product that enables it quietly is worse than one that does it openly.</p>

<div className={"rule"}></div>
<h2>Why reminders are capped</h2>
<p>Two a day from you, and they do not come out of the three Context sends. The cap is
   there so that reminding becomes a decision rather than the way you use the app. If you
   need to say more than twice, call them. Context is not trying to be the channel between
   you.</p>

<h2>Your notes</h2>
<p>You can keep notes about what you notice. They are private to you, they are not shared
   with them, and there is no switch in Context that would share them. If you stop helping,
   you can take a copy or delete them, and if you do neither we keep them for a year and
   then delete them.</p>

<div className={"note"}>
<p><b>Setting it up for someone else.</b> You can do the first part, but you cannot finish
   it for them. They have to answer the permission questions on their own phone, and nobody
   else&apos;s answer counts. Some people who would benefit cannot get through that, and for
   them Context works on its own with no sharing at all. We would rather say so here than
   have you find out at the end of an afternoon.</p>
</div>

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
