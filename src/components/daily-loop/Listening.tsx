'use client'

import { useState } from 'react'
import { Card } from '@/components/today/primitives'
import WebSpeechMicButton from '@/components/mci/WebSpeechMicButton'
import { Open } from '@/components/participant/Navigation'
import { Frame } from './Frame'
import { inset } from './frame-style'

import { useLiveWords } from './voice-preference'

export function Listening({ text, onTranscript, onStart }: {
  text: string; onTranscript: (value: string) => void; onStart: () => void
}) {
  const [notice, setNotice] = useState<string | null>(null)
  const showWords = useLiveWords()
  return <Frame title="Listening" back="/mci-user/add">
    <Card title="Speak to Context"><div style={inset}>
      <p>Keep going, or stop when you are done. You can check your words before saving.</p>
      {showWords && text && <blockquote className="whitespace-pre-wrap">{text}</blockquote>}
      <WebSpeechMicButton value={text} onChange={onTranscript} onStart={onStart} onNotice={setNotice}
        ariaLabel="Start listening" useControl listeningScreen showTranscript={showWords} />
      {notice && <p role="status">{notice}</p>}
      <Open href="/mci-user/add" label="Review or type your words" />
    </div></Card>
  </Frame>
}
