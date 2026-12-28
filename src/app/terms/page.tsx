import { SiteDocument } from '@/components/site/SiteDocument'

export const metadata = { title: "Terms · Context" }

export default function TermsPage() {
  return <SiteDocument name="terms">
<nav><div className={"wrap"}>
  <a className={"brand"} href={"/"} style={{"textDecoration": "none", "color": "inherit"}}><i></i>Context</a>
  <span className={"navlinks"}><a className={"l"} href={"/how"}>How it works</a><a className={"l"} href={"/care"}>For care partners</a><a className={"l"} href={"/#price"}>Pricing</a><a className={"l"} href={"/support"}>Support</a></span>
  <a className={"cta"} href={"/#start"}>Get started</a>
</div></nav>
<main className={"doc"} style={{"paddingTop": "88px"}}>
  <h1>Terms</h1>
  <p className={"intro"}>The agreement between you and us, in sentences rather than clauses.</p>

<h2>What Context is</h2>
<p>A place to keep your day. It is not a medical device, it does not treat anything, and
   it is not a substitute for care from a person. For anything where the consequence of
   missing it is serious, set an alarm on your phone as well.</p>

<h2>What we promise</h2>
<ul>
  <li>To keep what you put in, and to give it all back to you whenever you ask</li>
  <li>To tell you plainly if something we promised stops being true</li>
  <li>Not to sell or give away what you write</li>
  <li>Not to delete your days because a payment stopped</li>
</ul>

<h2>What we cannot promise</h2>
<p>That a reminder will always arrive. Phones get switched off, put on silent, run out of
   battery and lose signal, and none of that is in our control. A silent phone silences a
   notification and a text message equally.</p>
<p>That what Context reads from your handwriting or your speech is correct. That is why it
   shows you before it saves.</p>

<h2>Paying</h2>
<p>The free plan is free for as long as you use it, and the parts of Context that keep
   someone safe are in it. Paid plans are billed monthly or yearly and you can stop at any
   time in one tap. Stopping puts you back on free with everything still there.</p>
<p>If the price is the thing stopping you, write to us and we will sort something out.</p>

<h2>If you stop using Context</h2>
<p>Close your account whenever you like. Take a copy first if you want one, because thirty
   days after closing it is gone and we cannot bring it back.</p>

<h2>If we stop</h2>
<p>If Context were ever to shut down we would give at least ninety days&apos; notice and a way
   to download everything, in a format that opens without us.</p>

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
