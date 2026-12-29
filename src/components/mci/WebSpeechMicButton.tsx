'use client'

import { useEffect, useRef, useState } from 'react'
import { Control } from '@/components/today/primitives'
import { mergeSpeechResults } from '@/lib/speech-transcript'

type SpeechRecognitionAlternative = { transcript: string }
type SpeechRecognitionResult = {
  isFinal: boolean
  0: SpeechRecognitionAlternative
}
type SpeechRecognitionResultList = {
  length: number
  item(index: number): SpeechRecognitionResult
  [index: number]: SpeechRecognitionResult
}
type SpeechRecognitionEvent = {
  resultIndex: number
  results: SpeechRecognitionResultList
}
type SpeechRecognitionErrorEvent = {
  error?: string
}
type SpeechRecognitionInstance = {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onend: (() => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
}

interface Props {
  value: string
  onChange: (value: string) => void
  onNotice?: (message: string | null) => void
  className?: string
  activeClassName?: string
  ariaLabel?: string
  surface?: 'plan' | 'reflection'
  onStart?: () => void
  onLimit?: () => void
  useControl?: boolean
  showTranscript?: boolean
  listeningScreen?: boolean
}

function joinSpeech(base: string, transcript: string) {
  const left = base.trimEnd()
  const right = transcript.trim()
  if (!left) return right
  if (!right) return left
  return `${left} ${right}`
}

export default function WebSpeechMicButton({
  value,
  onChange,
  onNotice,
  className = '',
  activeClassName = '',
  ariaLabel = 'Speak',
  surface = 'plan',
  onStart,
  onLimit,
  useControl = false,
  showTranscript = true,
  listeningScreen = false,
}: Props) {
  const [listening, setListening] = useState(false)
  const startingRef = useRef(false)
  const startRequest = useRef<AbortController | null>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const baseTextRef = useRef('')
  const sessionTranscriptRef = useRef('')
  const finalSegmentsRef = useRef<Record<number, string>>({})
  const latestValueRef = useRef(value)
  const lastEmittedValueRef = useRef(value)
  const startedAtRef = useRef<number | null>(null)
  const resultEventCountRef = useRef(0)

  function trackVoiceEvent(eventName: string, properties: Record<string, unknown> = {}) {
    const userAgent = window.navigator.userAgent
    const platform = /Android/i.test(userAgent) ? 'android' : /iPhone|iPad|iPod/i.test(userAgent) ? 'ios' : 'other'
    void fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_name: eventName, properties: { surface, platform, ...properties } }),
    }).catch(() => undefined)
  }

  useEffect(() => {
    latestValueRef.current = value
    // If the person edits or clears the field while recognition is active,
    // the next browser result must continue from the edited text—not from the
    // text that was present when the microphone started.
    if (listening && value !== lastEmittedValueRef.current) {
      baseTextRef.current = value
      sessionTranscriptRef.current = ''
      finalSegmentsRef.current = {}
      lastEmittedValueRef.current = value
    }
  }, [value, listening])

  useEffect(() => {
    return () => {
      startRequest.current?.abort()
      recognitionRef.current?.stop()
    }
  }, [])

  function stopListening() {
    recognitionRef.current?.stop()
    setListening(false)
  }

  async function startRecognition(baseText: string) {
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Recognition) {
      onNotice?.('Voice not available on this browser. Please type instead.')
      window.setTimeout(() => onNotice?.(null), 3500)
      return
    }

    if (startingRef.current || recognitionRef.current) return
    startingRef.current = true
    const controller = new AbortController()
    startRequest.current = controller
    try {
      const response = await fetch('/api/plan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start_browser_speech' }), signal: controller.signal,
      })
      if (controller.signal.aborted) return
      if (response.status === 429) {
        if (onLimit) onLimit()
        else onNotice?.('You have reached today’s spoken entry limit.')
        return
      }
      if (!response.ok) throw new Error()
    } catch {
      if (!controller.signal.aborted) onNotice?.('Context could not check your plan. Please type instead.')
      return
    } finally {
      startingRef.current = false
      startRequest.current = null
    }
    onNotice?.(null)
    const recognition = new Recognition()
    recognitionRef.current = recognition
    baseTextRef.current = baseText
    lastEmittedValueRef.current = baseText
    sessionTranscriptRef.current = ''
    finalSegmentsRef.current = {}
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onresult = event => {
      resultEventCountRef.current += 1
      const merged = mergeSpeechResults(
        finalSegmentsRef.current,
        Array.from({ length: event.results.length - event.resultIndex }, (_, offset) => ({
          isFinal: event.results[event.resultIndex + offset].isFinal,
          transcript: event.results[event.resultIndex + offset][0]?.transcript ?? '',
        })),
        event.resultIndex,
      )
      finalSegmentsRef.current = merged.finalSegments
      sessionTranscriptRef.current = merged.transcript
      if (merged.duplicateSuppressed) trackVoiceEvent('voice_duplicate_result_suppressed')
      const nextValue = joinSpeech(baseTextRef.current, sessionTranscriptRef.current)
      lastEmittedValueRef.current = nextValue
      if (showTranscript) onChange(nextValue)
    }

    recognition.onerror = event => {
      const errorName = event.error ?? ''
      trackVoiceEvent('voice_input_failed', { error: errorName || 'unknown' })
      if (errorName !== 'aborted') onNotice?.('Context could not hear that clearly. You can keep typing.')
      if (errorName === 'not-allowed' || errorName === 'service-not-allowed') {
        onNotice?.('Voice permission was blocked. Please type instead.')
        window.setTimeout(() => onNotice?.(null), 3500)
        setListening(false)
        recognitionRef.current = null
      }
    }

    recognition.onend = () => {
      const committedText = joinSpeech(baseTextRef.current, sessionTranscriptRef.current)
      lastEmittedValueRef.current = committedText
      onChange(committedText)
      latestValueRef.current = committedText
      setListening(false)
      recognitionRef.current = null
      trackVoiceEvent('voice_input_completed', {
        duration_ms: startedAtRef.current ? Date.now() - startedAtRef.current : null,
        result_events: resultEventCountRef.current,
        captured_characters: sessionTranscriptRef.current.length,
      })
      startedAtRef.current = null
    }

    try {
      recognition.start()
      setListening(true)
      startedAtRef.current = Date.now()
      resultEventCountRef.current = 0
      onStart?.()
      trackVoiceEvent('voice_input_started')
    } catch {
      setListening(false)
      recognitionRef.current = null
      onNotice?.('Context could not start listening. You can type instead.')
    }
  }

  function startListening() {
    void startRecognition(latestValueRef.current)
  }

  if (useControl) return <Control label={listening ? (listeningScreen ? 'Stop' : 'Stop voice input') : ariaLabel}
    variant={listeningScreen ? 'hero' : 'secondary'} pressed={listening}
    onClick={listening ? stopListening : startListening} />

  return (
    <button
      type="button"
      onClick={listening ? stopListening : startListening}
      className={`${className} ${listening ? activeClassName : ''}`}
      aria-label={listening ? 'Stop voice input' : ariaLabel}
      aria-pressed={listening}
      title={listening ? 'Stop voice input' : ariaLabel}
    >
      {listening ? <span className="h-2.5 w-2.5 rounded-full bg-terracotta-600 animate-pulse-soft" aria-hidden="true" /> : '🎙'}
    </button>
  )
}
