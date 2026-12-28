'use client'

import { useEffect, useState } from 'react'
import { ActionPair, Card, Control } from '@/components/today/primitives'
import { inset } from '@/components/daily-loop/frame-style'

type Props = { profileId: string; onClose?: () => void; resetToken?: number }

const STEPS = [
  { title: 'Tell Context your plans', body: 'Type or speak what you want Context to remember.', target: 'capture-entry' },
  { title: 'See your day', body: 'Your Context tasks and calendar appointments appear together.', target: 'todays-plan' },
  { title: 'Mark it done or move it', body: 'Use Done when you finish, or Move when plans change.', target: 'todays-plan' },
  { title: 'Need help remembering?', body: 'Ask Context what you were doing or what comes next.', target: 'recovery-entry' },
  { title: 'You can also reply by SMS', body: 'You can send plans and simple replies by text message.', target: null },
]

export default function FeatureDiscoveryCard({ profileId, onClose, resetToken = 0 }: Props) {
  const storageKey = `context-feature-discovery:${profileId}`
  const [step, setStep] = useState(0)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (resetToken > 0) {
      window.localStorage.removeItem(storageKey)
      queueMicrotask(() => {
        setStep(0)
        setVisible(true)
      })
      return
    }
    const shouldShow = window.localStorage.getItem(storageKey) !== 'done' && window.localStorage.getItem(storageKey) !== 'skipped'
    queueMicrotask(() => setVisible(shouldShow))
  }, [storageKey, resetToken])

  function finish(value: 'done' | 'skipped') {
    window.localStorage.setItem(storageKey, value)
    setVisible(false)
    onClose?.()
  }

  function next() {
    if (step === STEPS.length - 1) finish('done')
    else setStep(current => current + 1)
  }

  function tryIt() {
    const target = STEPS[step].target
    if (target) document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    next()
  }

  if (!visible) return null
  const current = STEPS[step]
  return <Card title={current.title} description={current.body}>
    <div style={inset}>
      <p>Getting started · {step + 1} of {STEPS.length}</p>
      <ActionPair primary={{ label: 'Skip', onClick: () => finish('skipped') }}
        secondary={{ label: step === STEPS.length - 1 ? 'Finish' : 'Next', onClick: next }} />
      {current.target && <Control label="Try it" onClick={tryIt} />}
    </div>
  </Card>
}
