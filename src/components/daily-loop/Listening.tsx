'use client'

import { useEffect, useState } from 'react'
import { Card } from '@/components/today/primitives'
import WebSpeechMicButton from '@/components/mci/WebSpeechMicButton'
import { useRouter } from 'next/navigation'
import { RecordedSpeech } from '@/components/mci/RecordedSpeech'
import { Open } from '@/components/participant/Navigation'
import { Frame } from './Frame'
import { inset } from './frame-style'

import { useLiveWords } from './voice-preference'

export function Listening({ text, onTranscript, onStart }: {
  text: string; onTranscript: (value: string) => void; onStart: () => void
}) {
  const router = useRouter()
  const [record, setRecord] = useState(false)
  useEffect(() => {
    const browserSpeech = /(?:Chrome|Edg)\//.test(navigator.userAgent)
      && !/Android|Mobile|iPad/i.test(navigator.userAgent)
      && Boolean(window.SpeechRecognition ?? window.webkitSpeechRecognition)
    queueMicrotask(() => setRecord(!browserSpeech))
  }, [])
  const [notice, setNotice] = useState<string | null>(null)
  const showWords = useLiveWords()
  return <Frame title="Listening" back="/mci-user/add">
    <Card title="Speak to Context"><div style={inset}>
      <p>Keep going, or stop when you are done. You can check your words before saving.</p>
      {showWords && text && <blockquote className="whitespace-pre-wrap">{text}</blockquote>}
      {record ? <RecordedSpeech onStart={onStart} onType={() => router.push('/mci-user/add')}
        onText={words => {
          onTranscript(words)
          if (words) router.push('/mci-user/add')
        }} /> : <WebSpeechMicButton value={text} onChange={onTranscript} onStart={onStart} onLimit={() => router.push('/mci-user/limit/spoken')} onNotice={setNotice}
          ariaLabel="Start listening" useControl listeningScreen showTranscript={showWords} />}
      {notice && <p role="status">{notice}</p>}
      <Open href="/mci-user/add" label="Review or type your words" />
    </div></Card>
  </Frame>
}
