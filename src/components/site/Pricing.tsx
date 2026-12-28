'use client'

import { useState } from 'react'
import { ChoiceGrid } from '@/components/today/primitives'
import { SiteLink } from './SiteFrame'
import styles from './site.module.css'

export function Pricing() {
  const [setup, setSetup] = useState<'solo' | 'shared'>('solo')
  return <section id="pricing" className={styles.pricing}>
    <p className={styles.eyebrow}>PRICING</p>
    <h2>Free is a real plan.</h2>
    <p>Start with the free plan. See what Context Plus is designed to add when paid plans become available.</p>
    <ChoiceGrid label="Who is using Context?" selected={setup} options={[
      { value: 'solo', label: 'On my own' }, { value: 'shared', label: 'With someone helping' },
    ] as const} onSelect={setSetup} />
    <div className={styles.two}>
      <article className={styles.panel}><h3>Free</h3><p><span className={styles.price}>$0</span> always</p>
        <p>{setup === 'solo' ? 'Your day, plans, reminders and recaps.' : 'Your own day, with the option to invite someone you trust.'}</p>
        <SiteLink href="/auth/login" primary>Start free</SiteLink>
      </article>
      <article className={styles.panel}><h3>Context Plus</h3><p><span className={styles.price}>$4.99</span> a month</p>
        <p>{setup === 'solo' ? 'Designed for more ways to add, connect and review your plans.' : 'Designed for people using Context with someone helping.'}</p>
        <p>Paid plans are not yet available.</p>
      </article>
    </div>
  </section>
}
