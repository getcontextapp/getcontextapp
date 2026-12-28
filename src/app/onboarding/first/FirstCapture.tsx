'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import NaturalLanguagePlanComposer from '@/components/mci/NaturalLanguagePlanComposer'
import { onboardingStack } from '@/components/onboarding/OnboardingFrame'
import { inset } from '@/components/daily-loop/frame-style'
import { Card, Control } from '@/components/today/primitives'

const examples = ['My pills in the morning', 'Ring my daughter on Sunday', 'The dentist, Tuesday at 3']

export function FirstCapture({ plannedFor }: { plannedFor: string }) {
  const router = useRouter()
  const [example, setExample] = useState({ text: '', version: 0 })
  const [saved, setSaved] = useState(false)
  const goToToday = () => router.replace('/')

  if (saved) return <div style={onboardingStack}>
    <p role="status">Saved in Context.</p>
    <Control label="Go to Today" variant="hero" onClick={goToToday} />
  </div>

  return <div style={onboardingStack}>
    <NaturalLanguagePlanComposer key={example.version} plannedFor={plannedFor} initiallyOpen initialMessage={example.text} confirmAsSentence
      onSaved={() => setSaved(true)} onTimelineSaved={() => setSaved(true)} />
    <Card title="Or start with one of these"><div style={inset}>
      {examples.map(text => <Control key={text} label={text} wrap
        onClick={() => setExample(current => ({ text, version: current.version + 1 }))} />)}
    </div></Card>
    <Control label="Go to Today" onClick={goToToday} />
  </div>
}
