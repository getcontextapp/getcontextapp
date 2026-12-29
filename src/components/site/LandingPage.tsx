/* eslint-disable @next/next/no-img-element -- Preserve the approved image dimensions and loading behavior. */
import { SiteDocument } from '@/components/site/SiteDocument'
import { LandingBehavior } from './LandingBehavior'

export function LandingPage() {
  return <SiteDocument name="landing">
<div id={"sky"}></div>
<div id={"light"} aria-hidden={"true"}><img src={"/img/light.jpg"} alt={""} /></div>
<svg id={"grain"}><filter id={"n"}><feTurbulence type={"fractalNoise"} baseFrequency={".85"} numOctaves={"3"} />
<feColorMatrix type={"saturate"} values={"0"} /></filter><rect width={"100%"} height={"100%"} filter={"url(#n)"} opacity={".5"} /></svg>
<svg id={"arc"} viewBox={"0 0 1440 900"} preserveAspectRatio={"none"} aria-hidden={"true"}>
  <path id={"arcpath"} d={"M -120 860 Q 720 -140 1560 860"} fill={"none"} stroke={"rgba(255,255,255,.14)"} strokeWidth={"1.5"} strokeDasharray={"3 9"} />
  <circle id={"sun"} r={"46"} fill={"rgba(255,255,255,.10)"} />
  <circle id={"sun2"} r={"13"} fill={"rgba(255,255,255,.55)"} />
</svg>

<div className={"page"}>
<nav><div className={"wrap"}>
  <div className={"brand"}><i></i>Context</div>
  <span className={"navlinks"}>
    <a className={"l"} href={"/how"}>How it works</a>
    <a className={"l"} href={"/care"}>For care partners</a>
    <a className={"l"} href={"#price"}>Pricing</a>
  </span>
  <a className={"cta"} href={"/auth/login"}>Get started</a>
</div></nav>

<header className={"hero"}><div className={"wrap hero-row"}>
  <div>
    <h1><span className="hero-first-line">The day goes on.</span><span className={"em"} id={"emline"}>Context keeps it.</span></h1>
    <p className={"lede"}>A place to put your day so that less of it has to be held in your head.
      Built with and for people living with memory changes, and the people who help them.</p>
    <div className={"btns"}>
      <a className={"cta"} href={"/auth/login"}>Get started</a>
      <a className={"cta ghost"} href={"#how"}>See a day</a>
    </div>
    <p className={"fine"}>Free for one person. A phone number is all you need.</p>
  </div>
  <div className={"stage"}>
    <div className={"hand"}>
      <img src={"/img/hand.webp"} alt={"A hand holding a phone showing today"} />
      <div className={"hscreen"}><div className={"screen"} id={"screen"}></div></div>
    </div>
  </div>
</div></header>

<section id={"how"}>
  <div className={"wrap"}>
    <div className={"split"}>
      <div>
        <div className={"beat"} data-scene={"0"}><div className={"in"}>
          <div className={"kicker"}>Morning</div>
          <h2>Early enough to do something about it.</h2>
          <p>A reminder that arrives at the moment something is due is really just a
             deadline. Context tells you while there is still time to act, and at most
             three times a day.</p>
        </div></div>
        <div className={"beat"} data-scene={"1"}><div className={"in"}>
          <div className={"kicker"}>Midday</div>
          <h2>An empty afternoon should look empty.</h2>
          <p>Most apps show you a blank screen when there is nothing on, which leaves you
             wondering what you have lost. Context shows the gap and how long it lasts.</p>
        </div></div>
        <div className={"beat"} data-scene={"2"}><div className={"in"}>
          <div className={"kicker"}>Quarter past one</div>
          <h2>Two o&apos;clock means leaving at 1:25.</h2>
          <p>Context works backwards through the journey and tells you the part you
             actually need, which is when to pick up your coat.</p>
        </div></div>
        <div className={"beat"} data-scene={"3"}><div className={"in"}>
          <div className={"kicker"}>Afternoon</div>
          <h2>Your errands, in your order.</h2>
          <p>Whatever you need to take with you sits beside the stop it belongs to.
             Context will not rearrange your route into something more efficient that you
             then have to learn.</p>
        </div></div>
        <div className={"beat"} data-scene={"4"}><div className={"in"}>
          <div className={"kicker"}>Evening</div>
          <h2>Say how the day went.</h2>
          <p>Reply to the evening text and it saves itself. Nobody else can read it, and
             there is no setting that would let them.</p>
        </div></div>
        <div className={"beat"} data-scene={"4"}><div className={"in"}>
          <div className={"kicker"}>Any time</div>
          <h2>Photograph it and Context reads it.</h2>
          <p>A note you wrote this morning, a letter, an appointment card. Four lines
             become four things, and you tick or untick each one before any of it is
             saved.</p>
          <figure className={"shot"}><img src={"/img/note.jpg"} alt={"A handwritten note on a kitchen worktop"} loading={"lazy"} /></figure>
        </div></div>
      </div>
      <div className={"sticky"}><div className={"stage"}>
        <div className={"hand"}>
          <img src={"/img/hand.webp"} alt={"A hand holding a phone showing the day"} loading={"lazy"} />
          <div className={"hscreen"}><div className={"screen"} id={"screen2"}></div></div>
        </div>
      </div></div>
    </div>
  </div>
</section>

<section className={"light"}>
  <div className={"wrap"} id={"who"}>
    <div className={"kicker"} style={{"color": "#6B7076"}}>Two ways in</div>
    <h2>Whose day is it?</h2>
    <p style={{"fontSize": "20px", "maxWidth": "34em", "marginTop": "18px"}}>This is the first question Context asks,
       and the answer decides everything afterwards.</p>
    <div className={"doors"}>
      <figure className={"shot wide"}><img src={"/img/kitchens.jpg"} alt={"Two phones face down on two different tables"} loading={"lazy"} /></figure>
      <div className={"door"}>
        <h3>For myself</h3>
        <p>Your day is private until you decide otherwise. Letting someone see part of it
           takes one tap, and so does taking it back.</p>
        <a className={"go"} href={"/auth/login"}>Start on your own
          <svg width={"20"} height={"20"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.4"} strokeLinecap={"round"} strokeLinejoin={"round"}><path d={"M5 12h13M13 6l6 6-6 6"} /></svg></a>
      </div>
      <div className={"door"}>
        <h3>For someone I look after</h3>
        <p>Set it up, then hand it over. How much you can see is theirs to decide and
           theirs to change. Expect gaps in what you see, because a thing left unmarked
           has often still been done.</p>
        <a className={"go"} href={"/care"}>For care partners
          <svg width={"20"} height={"20"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.4"} strokeLinecap={"round"} strokeLinejoin={"round"}><path d={"M5 12h13M13 6l6 6-6 6"} /></svg></a>
      </div>
    </div>

    <div className={"facts"}>
      <div className={"fact"}><h4>Yesterday is still there</h4>
        <p>Midnight does nothing to your list. Anything you did not get to is waiting in
           the morning, described as unfinished rather than failed.</p></div>
      <div className={"fact"}><h4>You answer, not the app</h4>
        <p>Only you can say that a dose was taken. Your watch cannot decide it from your
           movement, and neither can the person helping you. If you are unsure, say so.</p></div>
      <div className={"fact"}><h4>There is no scoreboard</h4>
        <p>Context does not count what you missed or how fast you replied. Those numbers
           tend to end up in arguments, so they are not collected at all.</p></div>
    </div>

    <div id={"price"} style={{"marginTop": "110px"}}>
      <div className={"kicker"} style={{"color": "#6B7076"}}>Pricing</div>
      <h2>Free is a real plan.</h2>
      <p style={{"fontSize": "20px", "maxWidth": "36em", "marginTop": "18px"}}>Everything that costs us
         nothing to run is unlimited and always will be, medicine reminders included.
         The limits sit on the things we pay for each time you use them.</p>

      <div className={"toggle"} id={"toggle"}>
        <button className={"seg on"} data-k={"solo"}>On my own</button>
        <button className={"seg"} data-k={"dyad"}>With someone helping</button>
      </div>

      <div className={"plans"} id={"plans"}></div>

      <p className={"pfine"} style={{"marginTop": "30px", "maxWidth": "42em"}}>Starting on one and moving
         to the other later takes a tap and loses nothing. If the price is what is
         stopping you, write to us. Nobody should lose their day over nine dollars.</p>
    </div>

    <div className={"close"} id={"start"}>
      <h2>Start with one thing.</h2>
      <p style={{"fontSize": "20px", "margin": "18px auto 0", "maxWidth": "32em"}}>
        Put in the first thing you do not want to lose. It takes a minute.</p>
      <div style={{"marginTop": "38px"}}><a className={"cta dark"} href={"/auth/login"} style={{"minHeight": "62px", "padding": "0 42px", "fontSize": "19px"}}>Get started</a></div>
    </div>
  </div>

  <footer><div className={"wrap"}>
    <div className={"fgrid"}>
      <div><div className={"brand"} style={{"fontSize": "24px"}}><i></i>Context</div>
        <p className={"disc"} style={{"marginTop": "18px"}}>A place to put your day.</p></div>
      <div><h5>Product</h5><a href={"/how"}>How it works</a><a href={"/care"}>For care partners</a><a href={"#price"}>Pricing</a></div>
      <div><h5>Help</h5><a href={"/support"}>Support</a><a href={"/support#contact"}>Contact</a><a href={"/accessibility"}>Accessibility</a></div>
      <div><h5>Legal</h5><a href={"/privacy"}>Privacy</a><a href={"/terms"}>Terms</a><a href={"/privacy#keeps"}>What Context keeps</a></div>
    </div>
    <p className={"disc"}>&copy; 2026 Context. Not a medical device and not a substitute for
      care. For anything that matters, set an alarm on your phone as well.</p>
  </div></footer>
</section>
</div>
    <LandingBehavior />
  </SiteDocument>
}
