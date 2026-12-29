'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Control } from '@/components/today/primitives'
import { Frame } from '@/components/daily-loop/Frame'
import tokens from '../../../docs/handoff/design-tokens.json'

const soloFree = ['Your whole day, with nothing held back', 'Reminders on this phone, as many as you need',
  'Medicine times and the evening recap', '2 text messages a day', 'Speak something in 3 times a day',
  'Photograph a note 5 times a month', 'One calendar, read only']
const soloPlus = ['Everything on free', 'Text messages up to the daily limit of 3',
  'Speak and photograph as much as you like', 'Five accounts, read and write',
  'Notebooks and reminder apps', 'Places that open when you arrive', 'A file you can take to your doctor']

export function PlanLadder({ together = false, partnerName, fromSettings = false, trialAvailable = true }: {
  together?: boolean; partnerName?: string; fromSettings?: boolean; trialAvailable?: boolean
}) {
  const router = useRouter()
  const [pendingAction, setPendingAction] = useState<'free' | 'trial' | null>(null)
  const busy = pendingAction !== null
  const submitting = useRef(false)
  const activeRequest = useRef<AbortController | null>(null)
  useEffect(() => () => activeRequest.current?.abort(), [])
  const [feedback, setFeedback] = useState<{ area: 'free' | 'paid'; text: string; offerFree?: boolean } | null>(null)
  const paidFeedback = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (feedback?.area === 'paid') paidFeedback.current?.scrollIntoView({ block: 'nearest' })
  }, [feedback])
  const name = partnerName || 'The person helping you'
  const free = together ? ['Everything on the solo free plan', `${name} can see what is on your day`,
    `${name} can send you 1 reminder a day`, `${name} cannot add or change anything`,
    `${name} has no private notes`] : soloFree
  const paid = together ? ['Everything on Context Plus', `${name} can add and change things, with your say so`,
    `${name} can send 2 reminders a day`, `${name} keeps private notes you never see`,
    'You decide each thing they can do, one at a time'] : soloPlus

  async function choose(action: 'free' | 'trial') {
    if (submitting.current) return
    submitting.current = true
    const request = new AbortController()
    activeRequest.current = request
    setPendingAction(action)
    if (action === 'trial' || !feedback?.offerFree) setFeedback(null)
    try {
      const res = await fetch('/api/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }), signal: request.signal })
      if (!res.ok) {
        const result = await res.json().catch(() => null)
        throw new Error(result?.error || 'Context could not check your plan. Please try again.')
      }
      if (request.signal.aborted) return
      router.replace(fromSettings ? '/mci-user/settings/plan' : '/onboarding/intro')
    } catch (e) {
      if (request.signal.aborted) return
      setFeedback({
        area: action === 'trial' || feedback?.offerFree ? 'paid' : 'free',
        text: action === 'trial' ? 'Context could not start your trial. You can try again or stay on free.'
          : e instanceof Error ? e.message : 'Context could not check your plan. Please try again.',
        offerFree: action === 'trial' || feedback?.offerFree,
      })
      submitting.current = false
      setPendingAction(null)
    } finally {
      activeRequest.current = null
    }
  }

  const { color, space, radius, type, icon } = tokens
  const card = { border: `2px solid ${color.line.faint.value}`, borderRadius: radius.control,
    padding: space.pageGutter, marginBlockStart: space.pageGutter }
  const explanation = { color: color.text.secondary.value, lineHeight: tokens.calendar.legendLineHeight }
  const list = (items: string[]) => <ul style={{ marginBlockStart: space.pageGutter }}>
    {items.map(item => <li key={item} style={{ display: 'flex', gap: space.gap.related, paddingBlockEnd: space.gap.related }}>
      <svg aria-hidden="true" width={icon.sizes.small} height={icon.sizes.small} viewBox="0 0 24 24" fill="none"
        stroke={color.affirm.green.value} strokeWidth={icon.strokeWidth.heavy} strokeLinecap="round" strokeLinejoin="round"
        style={{ flexShrink: 0 }}><path d="m5 12.5 5 5L19 7" /></svg>
      <span style={explanation}>{item}</span>
    </li>)}
  </ul>
  const planLabel = { color: color.text.muted.value, fontWeight: type.scale.rowTitle.weight, lineHeight: type.scale.rowTitle.lineHeight }
  const price = (value: string, period: string) => <p style={{ ...planLabel, display: 'flex', alignItems: 'baseline',
    gap: space.gap.default, marginBlockStart: space.gap.related }}>
    <strong style={{ fontSize: type.scale.screen.size, color: color.text.ink.value }}>{value}</strong>{period}
  </p>
  return <Frame title="Choose a plan" back={fromSettings ? "/mci-user/settings/plan" : "/onboarding"} layout="calendar">
    <p style={explanation}>{together
      ? 'One payment covers you both, and the person helping you is the one who pays it.'
      : 'You can change or stop at any time. Nothing you have saved is lost either way.'}</p>
    <section style={card} aria-label="Free">
      <h2 style={planLabel}>Free</h2>
      {price('Free', 'always')}
      {list(free)}
      <div style={{ display: 'grid', marginBlockStart: space.gap.related }}>
        <Control label={pendingAction === 'free' ? 'Continuing…' : 'Stay on free'} outline="faint-full" height="comfortable" disabled={busy} onClick={() => void choose('free')} />
      </div>
      <p aria-live="polite" aria-atomic="true">{feedback?.area === 'free' ? feedback.text : ''}</p>
    </section>
    <section style={{ ...card, borderColor: color.text.ink.value }} aria-label={together ? 'Context Together' : 'Context Plus'}>
      <h2 style={planLabel}>{together ? 'Context Together' : 'Context Plus'}</h2>
      {price(together ? '$8.99' : '$4.99', 'a month')}
      {list(paid)}
      <p style={explanation}>{together ? `Or $79 a year. ${name} pays for this one. You never need a card.`
        : 'Or $44 a year, which is 8 months at the monthly price.'}</p>
      <div style={{ display: 'grid', marginBlockStart: space.gap.related }}>
        {(together || trialAvailable) && <Control label={together ? 'Choose this' : pendingAction === 'trial' ? 'Starting your trial…' : 'Try it for 30 days'} variant="hero" disabled={busy}
          onClick={() => together ? setFeedback({ area: 'paid', text: 'The care partner payment setup is not available yet.' }) : void choose('trial')} />}
      </div>
      <div ref={paidFeedback} style={feedback?.area === 'paid' ? { display: 'grid', gap: space.gap.related, marginBlockStart: space.gap.related } : undefined}>
        <p aria-live="polite" aria-atomic="true">{feedback?.area === 'paid' ? feedback.text
          : pendingAction === 'trial' ? 'Starting your trial…' : ''}</p>
        {feedback?.offerFree &&
          <Control label={pendingAction === 'free' ? 'Continuing…' : 'Continue on free'} outline="faint-full"
            height="comfortable" disabled={busy} onClick={() => void choose('free')} />}
      </div>
    </section>
    <p style={{ ...explanation, marginBlock: space.pageGutter }}>{together
      ? 'Moving from the solo plan brings everything with you. Nothing is set up again and nothing is lost.'
      : 'No card needed to start the trial. If you stop paying you go back to free with everything still here.'}</p>
  </Frame>
}
