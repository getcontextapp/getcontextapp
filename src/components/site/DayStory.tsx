'use client'

import { useEffect, useRef, useState } from 'react'
import styles from './site.module.css'

const scenes = [
  ['MORNING', 'Early enough to do something about it.', 'A reminder that arrives at the moment something is due is really just a deadline. Context tells you while there is still time to act, and at most three times a day.'],
  ['MIDDAY', 'An empty afternoon should look empty.', 'Most apps show you a blank screen when there is nothing on, which leaves you wondering what you have lost. Context shows the gap and how long it lasts.'],
  ['QUARTER PAST ONE', 'Two o’clock means leaving at 1:25.', 'Context works backwards through the journey and tells you the part you actually need, which is when to pick up your coat.'],
  ['AFTERNOON', 'Your errands, in your order.', 'Whatever you need to take with you sits beside the stop it belongs to. Context puts nothing in a new order for you.'],
  ['EVENING', 'Say how the day went.', 'Reply to the evening text and it saves to your recap. You can also write it in the app.'],
] as const

const moments = [
  { clock: '9:00', part: 'am', title: 'Take the pills with breakfast', buttons: ['Mark taken', 'Not sure'] },
  { clock: '12:00', part: 'pm', title: 'Nothing else until the afternoon' },
  { clock: '1:25', part: 'pm', title: 'Time to leave for physiotherapy', detail: 'Elm Street clinic' },
  { clock: '4:30', part: 'pm', title: 'Collect the dry cleaning', detail: 'Bring the blue ticket' },
  { clock: '8:00', part: 'pm', title: 'Tell Context about your day', detail: 'It saves your recap' },
]

const icons = [
  ['Today', 'M4 7h16v14H4z M4 11h16 M8 4v5 M16 4v5'],
  ['Add', 'M12 5v14 M5 12h14'],
  ['Find', 'M15.5 15.5 21 21 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z'],
  ['Help', 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z M12 8a2 2 0 1 0 0 4 2 2 0 1 0 0-4'],
] as const

export function DayPhone({ stage = 0 }: { stage?: number }) {
  const moment = moments[stage]
  return <div className={styles.phone} role="img" aria-label={`Context example at ${moment.clock}${moment.part}: ${moment.title}`}>
    <div className={styles.phoneHeader}><span>Tuesday 22 December</span><strong>{moment.clock}{moment.part}</strong></div>
    <div className={styles.phoneNow} data-stage={stage}>
      <strong>{moment.clock}<small>{moment.part}</small></strong>
      <p>{moment.title}</p>
      {moment.detail && <small>{moment.detail}</small>}
      {moment.buttons && <div className={styles.phoneButtons}>{moment.buttons.map(label => <span key={label}>{label}</span>)}</div>}
    </div>
    <div className={styles.phoneBody}>
      {stage < 3 && <div><b>2pm</b><p><strong>Physiotherapy</strong><small>Elm Street clinic</small></p></div>}
      {stage < 4 && <div><b>4:30pm</b><p><strong>Collect the dry cleaning</strong></p></div>}
      {stage === 4 && <div><b>9am</b><p><strong>Morning walk</strong><small>Finished today</small></p></div>}
    </div>
    <div className={styles.phoneNav}>{icons.map(([label, path]) => <span key={label}>
      <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d={path} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {label}
    </span>)}</div>
  </div>
}

export function DayStory() {
  const story = useRef<HTMLDivElement>(null)
  const [stage, setStage] = useState(0)

  useEffect(() => {
    const sections = Array.from(story.current?.querySelectorAll('section[data-scene]') ?? [])
    let frame = 0
    function update() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const middle = window.innerHeight * 0.55
        const index = sections.findLastIndex(section => section.getBoundingClientRect().top < middle)
        setStage(Math.max(0, index))
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return <div id="day" ref={story} className={`${styles.container} ${styles.story}`}>
    <div>
      {scenes.map(([label, title, copy], index) => <section key={label} data-scene={index} className={styles.scene}>
        <div className={styles.sceneCopy}><p className={styles.eyebrow}>{label}</p><h2>{title}</h2><p>{copy}</p></div>
      </section>)}
    </div>
    <div className={styles.storyPhone}><DayPhone stage={stage} /></div>
  </div>
}
