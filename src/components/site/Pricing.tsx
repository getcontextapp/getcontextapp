'use client'

import { useState } from 'react'
import { SiteLink } from './SiteFrame'
import styles from './site.module.css'

const free = [
  'Your whole day, with no limit on what goes in it',
  'Reminders on your phone, as many as you need',
  'Medicine times and the evening recap',
  '2 text messages a day',
  'Speak something in 3 times a day',
  'Photograph a note 5 times a month',
  'One calendar, read only',
]
const plus = [
  'Everything on free',
  'Speak and photograph as much as you like',
  'Five calendar accounts',
  'More ways to add a plan',
  'Places that open when you arrive',
  'A file you can take to your doctor',
]

function Features({ items, included }: { items: string[]; included: number }) {
  return <ul className={styles.features}>{items.map((item, index) =>
    <li key={item}><span data-included={index < included} aria-hidden="true">{index < included ? '✓' : '—'}</span>{item}</li>)}</ul>
}

export function Pricing() {
  const [shared, setShared] = useState(false)
  return <section id="pricing" className={styles.pricing}>
    <p className={styles.eyebrow}>PRICING</p>
    <h2>Free is a real plan.</h2>
    <p className={styles.pricingIntro}>Everything that costs us nothing to run is unlimited and always will be, medicine reminders included. The limits sit on the things we pay for each time you use them.</p>
    <div role="group" aria-label="Who is using Context?" className={styles.priceToggle}>
      <button type="button" aria-pressed={!shared} onClick={() => setShared(false)}>On my own</button>
      <button type="button" aria-pressed={shared} onClick={() => setShared(true)}>With someone helping</button>
    </div>
    <div className={styles.priceGrid}>
      <article className={styles.priceCard}><h3>Free</h3><p><span className={styles.price}>$0</span> always</p>
        <Features items={shared ? [...free.slice(0, 3), 'Invite a care partner', ...free.slice(3)] : free} included={shared ? 4 : 3} />
        <SiteLink href="/auth/login" primary>Start free</SiteLink>
      </article>
      <article className={styles.priceCard} data-plus="true">
        <span className={styles.trial}>30 days free</span>
        <h3>Context Plus</h3><p><span className={styles.price}>$4.99</span> a month</p>
        <p>or $44 a year <span className={styles.savings}>Save 27%</span></p>
        <Features items={shared ? [...plus, 'Support for a shared day'] : plus} included={shared ? 7 : 6} />
        <button className={styles.pill} type="button" disabled aria-describedby="paid-plan-status">Try 30 days free</button>
      </article>
    </div>
    <p id="paid-plan-status" className={styles.priceNote}>Context Plus is shown for preview. Paid signup is not available yet. If the price is what is stopping you, write to us.</p>
  </section>
}
