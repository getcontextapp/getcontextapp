'use client'

import { useState } from 'react'
import { Card, Control, Toggle } from '@/components/today/primitives'
import { setLiveWords, useLiveWords } from '@/components/daily-loop/voice-preference'
import { inset } from '@/components/daily-loop/frame-style'

export function VoiceSettings({ day }: { day: string }) {
  const words = useLiveWords()
  const [notice, setNotice] = useState('')

  return <Card title="Settings"><div style={inset}>
    <Toggle label="Show the words as I speak" description="Choose whether to see the transcript while listening in this tab."
      checked={words} onChange={checked => {
        setNotice(setLiveWords(checked) ? '' : 'This browser could not save the preference.')
      }} />
    <Control label="Read my day back to me" onClick={() => {
      if (!('speechSynthesis' in window)) {
        setNotice('This browser cannot read your day aloud.')
        return
      }
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(day))
    }} />
    {notice && <p role="status">{notice}</p>}
  </div></Card>
}
