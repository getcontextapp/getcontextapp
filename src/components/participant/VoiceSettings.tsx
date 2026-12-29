'use client'

import { useState } from 'react'
import { Control, SwitchControl } from '@/components/today/primitives'
import { setLiveWords, useLiveWords } from '@/components/daily-loop/voice-preference'
import { FlatGroup, FlatRow } from './FlatList'

export function VoiceSettings({ day }: { day: string }) {
  const words = useLiveWords()
  const [notice, setNotice] = useState('')

  return <FlatGroup title="Settings">
    <FlatRow title="Show the words as I speak" description="So you can see it is hearing you."
      action={<SwitchControl label="Show the words as I speak" checked={words} onChange={checked => {
        setNotice(setLiveWords(checked) ? '' : 'This browser could not save the preference.')
      }} />} />
    <FlatRow title="Read my day back to me" description="Context says today out loud when you ask."
      action={<Control label="Read it" onClick={() => {
      if (!('speechSynthesis' in window)) {
        setNotice('This browser cannot read your day aloud.')
        return
      }
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(day))
    }} />} />
    {notice && <p role="status">{notice}</p>}
  </FlatGroup>
}
