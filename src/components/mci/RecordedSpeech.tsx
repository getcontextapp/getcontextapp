'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Control } from '@/components/today/primitives'
import { stack } from '@/components/daily-loop/frame-style'

const mimeTypes = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']

export function RecordedSpeech({ onText, onStart, onType }: {
  onText: (text: string) => void; onStart?: () => void; onType?: () => void
}) {
  const router = useRouter()
  const recorder = useRef<MediaRecorder | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const audio = useRef<AudioContext | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const recording = useRef<Blob | null>(null)
  const request = useRef<AbortController | null>(null)
  const active = useRef(false)
  const [phase, setPhase] = useState<'ready' | 'starting' | 'recording' | 'sending' | 'failed'>('ready')
  const [seconds, setSeconds] = useState(0)
  const [level, setLevel] = useState(0)
  const [retryable, setRetryable] = useState(false)

  function releaseDevices() {
    window.clearInterval(timer.current)
    stream.current?.getTracks().forEach(track => track.stop())
    stream.current = null
    void audio.current?.close().catch(() => undefined)
    audio.current = null
  }

  useEffect(() => {
    active.current = true
    function clear() {
      active.current = false
      request.current?.abort()
      if (recorder.current) {
        recorder.current.ondataavailable = null
        recorder.current.onstop = null
        recorder.current.onerror = null
        if (recorder.current.state !== 'inactive') recorder.current.stop()
        recorder.current = null
      }
      recording.current = null
      releaseDevices()
    }
    window.addEventListener('pagehide', clear)
    return () => {
      window.removeEventListener('pagehide', clear)
      clear()
    }
  }, [])

  async function transcribe(blob: Blob) {
    setPhase('sending')
    const controller = new AbortController()
    request.current = controller
    try {
      const response = await fetch('/api/speech/transcribe', {
        method: 'POST', body: blob, headers: { 'Content-Type': blob.type }, signal: controller.signal,
      })
      const result = await response.json()
      if (response.status === 429 && result.limit === 'spoken') { router.push('/mci-user/limit/spoken'); return }
      if (!response.ok || typeof result.text !== 'string' || !result.text.trim()) throw new Error()
      if (!active.current) return
      onText(result.text.trim())
      recording.current = null
      setRetryable(false)
      setPhase('ready')
    } catch {
      if (active.current && !controller.signal.aborted) setPhase('failed')
    } finally {
      request.current = null
    }
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setPhase('failed')
      return
    }
    setPhase('starting')
    setRetryable(false)
    setSeconds(0)
    setLevel(0)
    try {
      const input = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, sampleRate: 16_000 } })
      if (!active.current) { input.getTracks().forEach(track => track.stop()); return }
      stream.current = input
      const mimeType = mimeTypes.find(type => MediaRecorder.isTypeSupported(type))
      const capture = new MediaRecorder(input, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 24_000 })
      recorder.current = capture
      const chunks: Blob[] = []
      capture.ondataavailable = event => { if (event.data.size) chunks.push(event.data) }
      capture.onstop = () => {
        releaseDevices()
        recorder.current = null
        if (!active.current) return
        const blob = new Blob(chunks, { type: capture.mimeType.split(';')[0] })
        chunks.length = 0
        if (!blob.size) { setPhase('failed'); return }
        recording.current = blob
        setRetryable(true)
        void transcribe(blob)
      }
      capture.onerror = () => {
        capture.onstop = null
        releaseDevices()
        if (active.current) setPhase('failed')
      }
      const context = new AudioContext()
      audio.current = context
      const meter = context.createAnalyser()
      meter.fftSize = 256
      context.createMediaStreamSource(input).connect(meter)
      const samples = new Uint8Array(meter.fftSize)
      const started = Date.now()
      capture.start()
      onStart?.()
      setPhase('recording')
      timer.current = window.setInterval(() => {
        setSeconds(Math.floor((Date.now() - started) / 1000))
        meter.getByteTimeDomainData(samples)
        setLevel(Math.min(1, Math.max(...samples.map(value => Math.abs(value - 128))) / 64))
      }, 100)
    } catch {
      releaseDevices()
      if (active.current) setPhase('failed')
    }
  }

  function typeInstead() {
    recording.current = null
    setRetryable(false)
    setPhase('ready')
    onText('')
    onType?.()
  }

  if (phase === 'recording') return <div style={stack}>
    <p>Listening · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</p>
    <meter aria-label="Microphone level" min={0} max={1} value={level} />
    <Control label="Stop" variant="hero" onClick={() => {
      if (recorder.current?.state === 'recording') { setPhase('sending'); recorder.current.stop() }
    }} />
  </div>
  if (phase === 'failed') return <div style={stack}>
    <p role="status">Context could not hear that clearly</p>
    <Control label="Try again" onClick={() => {
      if (recording.current) void transcribe(recording.current)
      else void start()
    }} />
    {retryable && <p>You can try again with the same recording.</p>}
    <Control label="Type it instead" onClick={typeInstead} />
  </div>
  return <Control label={phase === 'starting' ? 'Opening microphone…' : phase === 'sending' ? 'Writing your words…' : 'Start listening'}
    variant="hero" disabled={phase !== 'ready'} onClick={() => void start()} />
}
