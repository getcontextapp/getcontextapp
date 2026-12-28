import { SiteDocument } from '@/components/site/SiteDocument'

export const metadata = { title: "How it works · Context" }

export default function HowPage() {
  return <SiteDocument name="how">
<nav><div className={"wrap"}>
  <a className={"brand"} href={"/"} style={{"textDecoration": "none", "color": "inherit"}}><i></i>Context</a>
  <span className={"navlinks"}><a className={"l"} href={"/how"}>How it works</a><a className={"l"} href={"/care"}>For care partners</a><a className={"l"} href={"/#price"}>Pricing</a><a className={"l"} href={"/support"}>Support</a></span>
  <a className={"cta"} href={"/#start"}>Get started</a>
</div></nav>
<main className={"doc"} style={{"paddingTop": "88px"}}>
  <h1>How it works</h1>
  <p className={"intro"}>Context holds one day at a time and hands it back to you in pieces you can act on. Here is each part of that, and what each one deliberately will not do.</p>

<h2>Putting something in</h2>
<p>Type it the way you would say it to a person. &quot;Dentist Tuesday at three, bring the
   insurance card&quot; goes in as one sentence and comes out as an appointment with a
   preparation attached to it.</p>
<p>You can also speak it, or photograph a handwritten note, a letter or an appointment
   card. A photo of four lines usually becomes four separate things, each of which you
   tick or untick before any of it is saved.</p>
<h3>Why Context always shows you what it heard</h3>
<p>Speech recognition and handwriting reading both get things wrong, and a wrong
   appointment is worse than no appointment. So nothing is ever saved from a photo or a
   recording until you have seen it written out and agreed with it.</p>

<div className={"rule"}></div>
<h2>Being told at the right time</h2>
<p>A reminder that arrives at the moment something is due is a deadline notice. Context
   works backwards instead, so an appointment at two with a twenty-five minute journey
   tells you at 1:25 that it is time to leave.</p>
<table><tbody>
  <tr><th>What it is</th><th>When you hear about it</th></tr>
  <tr><td><b>An appointment with a journey</b></td>
      <td>The evening before, the morning of, and once when it is time to leave</td></tr>
  <tr><td><b>Medicine</b></td>
      <td>At the dose time, and once more if there is no answer</td></tr>
  <tr><td><b>A task with a time</b></td>
      <td>Once, early enough to do something about it</td></tr>
  <tr><td><b>A task with no time</b></td>
      <td>It sits in a separate group and never interrupts you</td></tr>
  <tr><td><b>A place</b></td>
      <td>When you arrive there, and never before</td></tr>
</tbody></table>
<p>Three messages a day is the ceiling for ordinary things. Appointments, medicines and
   changes sit outside that count, because a cap that silences a dose is not a cap worth
   having.</p>

<div className={"rule"}></div>
<h2>Answering</h2>
<p>Every item has one question attached to it and you are the only one who can answer it.
   For medicine there are four answers rather than two, because &quot;not sure&quot; is a real state
   and the one that matters most. If any current answer on a dose is Taken or Not sure,
   nothing in Context will ask anyone to take it again.</p>

<div className={"note"}>
<p><b>Nothing marks itself.</b> Not the clock, not a watch, not a sensor, not the person
   helping you. A thing with no answer is described as unmarked, which is different from
   undone, and Context never guesses between the two.</p>
</div>

<div className={"rule"}></div>
<h2>The end of the day</h2>
<p>At eight in the evening Context asks how the day went. Reply to the text in your own
   words and it saves itself into your recap. You can also write it in the app, or skip it
   entirely with nothing said about having skipped it.</p>
<p>Recaps are yours. There is no setting in Context that shares them with anyone, including
   the person helping you.</p>

<div className={"dark"}>
<h2>What happens to yesterday</h2>
<p>Nothing. Midnight does not clear your list, mark anything, or move anything. Whatever
   you did not get to is there in the morning, under its own heading, described as
   unfinished rather than missed.</p>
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
