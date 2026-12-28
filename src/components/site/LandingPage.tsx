import { SiteFrame, SiteLink } from './SiteFrame'
import { Pricing } from './Pricing'
import styles from './site.module.css'

const scenes = [
  ['MORNING', 'Early enough to do something about it.', 'A reminder that arrives at the moment something is due is really just a deadline. Context tells you while there is still time to act.'],
  ['MIDDAY', 'An empty afternoon should look empty.', 'Most apps show you a blank screen when there is nothing on. Context shows the gap and how long it lasts.'],
  ['QUARTER PAST ONE', 'Two o’clock means leaving at 1:25.', 'Leave enough time for the journey. Set the reminder time you need for the appointment.'],
  ['AFTERNOON', 'Your errands, in your order.', 'Whatever you need to take with you sits beside the stop it belongs to. You choose the order.'],
  ['EVENING', 'Say how the day went.', 'Reply to the evening text or write a few words in Context. Your words are saved with your day.'],
] as const

function DayPhone() {
  return <div className={styles.phone} aria-label="Example of a day in Context">
    <div className={styles.phoneHeader}>Tuesday 22 December · 9 in the morning</div>
    <div className={styles.phoneNow}><strong>9:00</strong><p>Take the pills with breakfast</p></div>
    <div className={styles.phoneBody}>
      <p><strong>Physiotherapy</strong><br />2 in the afternoon · Elm Street clinic</p>
      <p><strong>Collect the dry cleaning</strong><br />4:30 in the afternoon</p>
    </div>
    <div className={styles.phoneNav}><span>Today</span><span>Add</span><span>Find</span><span>Help</span></div>
  </div>
}

export function LandingPage() {
  return <SiteFrame landing>
    <div className={styles.night}>
      <section className={styles.hero}><div className={`${styles.container} ${styles.heroGrid}`}>
        <div className={styles.heroCopy}>
          <h1>The day goes on.<br /><span>Context keeps it.</span></h1>
          <p>A place to put your day so that less of it has to be held in your head. Built with and for people living with memory changes, and the people who help them.</p>
          <div className={styles.actions}><SiteLink href="/auth/login" primary>Get started</SiteLink><SiteLink href="#day">See a day</SiteLink></div>
          <p>Free for one person.</p>
        </div>
        <DayPhone />
      </div></section>
      <div id="day">{scenes.map(([label, title, copy], i) => <section key={label} className={styles.scene}>
        <div className={`${styles.container} ${styles.sceneGrid}`}>
          <div className={styles.sceneCopy}><p className={styles.eyebrow}>{label}</p><h2>{title}</h2><p>{copy}</p></div>
          {i === 0 && <DayPhone />}
        </div>
      </section>)}</div>
    </div>
    <section className={styles.cream}><div className={`${styles.container} ${styles.creamInner}`}>
      <div><p className={styles.eyebrow}>TWO WAYS IN</p><h2>Whose day is it?</h2>
        <p>This is the first question Context asks, and the answer decides everything afterwards.</p></div>
      <div className={styles.two}>
        <article className={styles.panel}><h3>For myself</h3><p>Your day is private until you decide otherwise.</p>
          <SiteLink href="/auth/login">Start on your own</SiteLink></article>
        <article className={styles.panel}><h3>For someone I look after</h3><p>Set it up, then hand it over. They can decide which parts you see.</p>
          <SiteLink href="/care">For care partners</SiteLink></article>
      </div>
      <div className={styles.three}>
        <article className={styles.principle}><h3>Yesterday is still there</h3><p>You can look back at an earlier day.</p></article>
        <article className={styles.principle}><h3>You answer, not the app</h3><p>Context asks. You decide how to answer.</p></article>
        <article className={styles.principle}><h3>There is no scoreboard</h3><p>Your day is there to help you remember it.</p></article>
      </div>
      <Pricing />
      <section className={styles.closing}><h2>Start with one thing.</h2>
        <p>Put in the first thing you do not want to lose. It takes a minute.</p>
        <SiteLink href="/auth/login" primary>Get started</SiteLink></section>
    </div></section>
  </SiteFrame>
}
