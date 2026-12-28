import { SiteDocument } from '@/components/site/SiteDocument'

export const metadata = { title: "Accessibility · Context" }

export default function AccessibilityPage() {
  return <SiteDocument name="accessibility">
<nav><div className={"wrap"}>
  <a className={"brand"} href={"/"} style={{"textDecoration": "none", "color": "inherit"}}><i></i>Context</a>
  <span className={"navlinks"}><a className={"l"} href={"/how"}>How it works</a><a className={"l"} href={"/care"}>For care partners</a><a className={"l"} href={"/#price"}>Pricing</a><a className={"l"} href={"/support"}>Support</a></span>
  <a className={"cta"} href={"/#start"}>Get started</a>
</div></nav>
<main className={"doc"} style={{"paddingTop": "88px"}}>
  <h1>Accessibility</h1>
  <p className={"intro"}>Context is built for people whose sight, hearing or memory has changed. This page says what we actually did about that, with the numbers, so you can check rather than trust.</p>

<h2>Text</h2>
<p>Body text in the app is 17 points and the app follows the text size set on your phone,
   up to the largest. There are four text sizes in the whole product and no more, so a
   screen never has six slightly different sizes competing for your eye.</p>
<p>The typeface is Atkinson Hyperlegible, made by the Braille Institute for readers with
   low vision. We should say that no typeface has been tested with people living with mild
   cognitive impairment, so this is a reasonable choice rather than a proven one.</p>

<h2>Contrast</h2>
<p>Every piece of text in the app is measured against the colour actually behind it, by a
   script that runs before anything ships. Nothing goes out below 4.5 to 1, and large text
   nothing below 3 to 1. Body text runs at 8 to 1 and headings at 18.8 to 1, well past the
   requirement.</p>

<h2>Targets</h2>
<p>Everything you can tap is at least 48 by 48 pixels. That is the Android guideline and it
   is larger than Apple&apos;s 44 points, which we treat as a floor rather than a target.</p>

<h2>Nothing is hidden</h2>
<p>There is no hamburger menu anywhere in Context and no horizontally scrolling row of
   tabs. In one study of 22 adults aged 60 to 84, all but one missed a scrolling tab bar
   entirely and half did not know what the hamburger icon was for. Every destination in
   Context is a word you can read.</p>

<h2>Colour is never the only signal</h2>
<p>The app uses one coloured element, green, for one job, which is what is happening now.
   Everything else is black, white and grey. We check that any two filled shapes are
   distinguishable in greyscale, so the interface works on a monochrome screen and for
   anyone who sees colour differently.</p>

<h2>Movement</h2>
<p>Nothing in the app animates by default. This website respects the reduced motion setting
   on your device and stops moving if you have it on.</p>

<h2>Hearing</h2>
<p>Among older adults living with cognitive impairment, roughly 22 percent have a hearing
   loss alone, 10 percent a vision loss alone, and 16 percent both. So nothing in Context
   depends on hearing a sound. Every reminder is on the screen as well, and the app says
   plainly that a phone on silent silences both a notification and a text.</p>

<div className={"note"}>
<p><b>What we have not done.</b> Context has not been formally audited against WCAG by an
   outside firm. The checks described here run automatically on every screen before it
   ships, which is not the same thing. If you need a conformance statement for an
   organisation, write to us and we will tell you where we actually stand.</p>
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
