import { SiteFrame, SiteLink } from './SiteFrame'
import { DayPhone, DayStory } from './DayStory'
import { Pricing } from './Pricing'
import styles from './site.module.css'

export function LandingPage() {
  return <SiteFrame landing>
    <div className={styles.night}>
      <section className={styles.hero}><div className={`${styles.container} ${styles.heroGrid}`}>
        <div className={styles.heroCopy}>
          <h1><span>The day<br className={styles.desktopBreak} /> goes on.</span><span>Context<br className={styles.desktopBreak} /> keeps it.</span></h1>
          <p>A place to put your day so that less of it has to be held in your head. Built with and for people living with memory changes, and the people who help them.</p>
          <div className={styles.actions}><SiteLink href="/auth/login" primary>Get started</SiteLink><a href="#day" className={styles.outline}>See a day</a></div>
          <p className={styles.subline}>Free for one person. A phone number is all you need.</p>
        </div>
        <div className={styles.heroDevice}><DayPhone /></div>
      </div></section>
      <DayStory />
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
