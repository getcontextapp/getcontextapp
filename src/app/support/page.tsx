import { SiteDocument } from '@/components/site/SiteDocument'

export const metadata = { title: "Support · Context" }

export default function SupportPage() {
  return <SiteDocument name="support">
<nav><div className={"wrap"}>
  <a className={"brand"} href={"/"} style={{"textDecoration": "none", "color": "inherit"}}><i></i>Context</a>
  <span className={"navlinks"}><a className={"l"} href={"/how"}>How it works</a><a className={"l"} href={"/care"}>For care partners</a><a className={"l"} href={"/#price"}>Pricing</a><a className={"l"} href={"/support"}>Support</a></span>
  <a className={"cta"} href={"/#start"}>Get started</a>
</div></nav>
<main className={"doc"} style={{"paddingTop": "88px"}}>
  <h1>Support</h1>
  <p className={"intro"}>A person answers these, usually the same day.</p>

<h2 id={"contact"}>Getting hold of us</h2>
<p>Write to hello@getcontextapp.com. If it is easier to talk, say so and we will ring you.
   We would rather spend twenty minutes on the phone than have somebody give up on this.</p>

<div className={"rule"}></div>
<h2>Questions we get</h2>

<h3>I did not get the code to sign in</h3>
<p>Wait two minutes, then ask for it again. If it still does not come and your number has
   changed since you signed up, we have to do it with you on the phone, because the old
   number was how we knew it was you. That call is free and takes a few minutes.</p>

<h3>Does it work without the internet?</h3>
<p>Your day is on your phone and you can read it and answer things with no signal. It
   catches up when you are back online. A reminder set while you were offline still fires.</p>

<h3>Can I use it on a tablet and a phone?</h3>
<p>Yes, on as many devices as you like, with the same number.</p>

<h3>What if my care partner and I disagree about something?</h3>
<p>Your answer stands. If they marked something done and you say otherwise, Context keeps
   both and shows that the answers differ rather than picking one.</p>

<h3>Can my doctor get access?</h3>
<p>No, and that is deliberate. You can make a file and give it to them yourself. Nobody
   gets a login to your account.</p>

<h3>I am setting this up for my mother and she is not here</h3>
<p>You can start it, but she has to answer the permission questions herself on her own
   phone before you can see anything of hers. There is no way around that and no support
   request will unlock it.</p>

<h3>The price is a problem</h3>
<p>Write to us. The free plan is genuinely usable and if you need more than it gives, say
   so and we will work something out.</p>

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
