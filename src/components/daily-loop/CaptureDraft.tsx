'use client'

import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Card, ChoiceGrid, Control, SentenceConfirm } from '@/components/today/primitives'
import { Open } from '@/components/participant/Navigation'
import { countPlanWords, PLAN_PRESERVATION_LIMIT, PLAN_PROCESSING_WORD_LIMIT } from '@/lib/natural-language-input'
import type { PhotoItem } from '@/lib/photo-items'
import type { CreatePlannedActivityPayload } from '@/types'
import { Frame, inset, stack, writtenClock, writtenDate } from './Frame'
import { writingField } from './frame-style'
import { PhotoCapture } from './PhotoCapture'
import { Listening } from './Listening'
import tokens from '../../../docs/handoff/design-tokens.json'

const inputIcons = {
  microphone: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zm-4 5a7 7 0 0 0 14 0m-7 7v3m-3 0h6',
  camera: 'M4 7h4l2-3h4l2 3h4v13H4z M15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
}
function InputLabel({ icon, text }: { icon: keyof typeof inputIcons; text: string }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: tokens.space.gap.default }}>
    <svg aria-hidden="true" width={tokens.icon.sizes.standard} height={tokens.icon.sizes.standard}
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={tokens.icon.strokeWidth.default}
      strokeLinecap="round" strokeLinejoin="round"><path d={inputIcons[icon]} /></svg>
    {text}
  </span>
}

const plansUrl = '/api/planned-activities/natural-language'
const add = '/mci-user/add'
const today = '/mci-user'
type Draft = Pick<CreatePlannedActivityPayload, 'category' | 'note' | 'expected_period' | 'expected_time' |
  'reminder_window_start' | 'reminder_window_end' | 'repeat_rule'> & {
    planned_for?: string; preparation_minutes?: number; photoKind?: PhotoItem['kind']
  }
const repeat = { none: 'just once', daily: 'every day', weekdays: 'on weekdays', weekly: 'every week' }

function useDraftState(plannedFor: string) {
  const router = useRouter()
  const [photo, setPhoto] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [clarification, setClarification] = useState<{ question: string; suggestedMessage?: string } | null>(null)
  const [items, setItems] = useState<Draft[]>([])
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [duplicate, setDuplicate] = useState(false)
  const [manual, setManual] = useState(false)
  const active = useRef(false)
  const inputMode = useRef<'keyboard' | 'voice'>('keyboard')
  const [voiceReview, setVoiceReview] = useState(false)
  const [checkedTranscript, setCheckedTranscript] = useState<string>()

  function write(value: string) {
    inputMode.current = 'keyboard'
    setText(value)
    setVoiceReview(false)
  }

  function startVoice() {
    inputMode.current = 'voice'
    setVoiceReview(true)
  }

  function reviseTranscript(value: string) {
    setText(value)
  }

  async function request(body: object, onSuccess: (data: { items?: Draft[]; clarification?: { question: string; suggestedMessage?: string } }) => void) {
    if (active.current) return
    active.current = true
    setPending(true)
    setError('')
    try {
      const response = await fetch(plansUrl, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, input_mode: inputMode.current }),
      })
      const result = await response.json()
      if (response.status === 409 && result.duplicate_warning) {
        setDuplicate(true)
      } else if (!response.ok) {
        setError(result.error ?? 'Context could not complete that. Please try again.')
      } else {
        onSuccess(result)
      }
    } catch {
      setError('Context could not connect. Your words are still here.')
    } finally {
      active.current = false
      setPending(false)
    }
  }

  function review(drafts: Draft[]) {
    setItems(drafts)
    setDuplicate(false)
    router.push(`${add}/check`)
  }

  function check() {
    const note = text.trim()
    if (!note) return
    if (manual) {
      setCheckedTranscript(text)
      return review([{ category: 'custom', note, expected_period: 'anytime', planned_for: plannedFor }])
    }
    parse(note)
  }

  function parse(message: string) {
    void request({ action: 'parse', message }, result => {
      setClarification(result.clarification ?? null)
      if (result.items?.length) {
        setCheckedTranscript(text)
        review(result.items)
      }
      else if (result.clarification) router.push(`${add}/check`)
      else {
        setError('Context did not find a plan. You can write one manually.')
        router.push(add)
      }
    })
  }

  function reviseTime(time: 'morning' | 'afternoon') {
    setItems(current => {
      const [item, ...rest] = current
      if (!item?.expected_time) return current
      const [hour, minute] = item.expected_time.split(':')
      const newHour = Number(hour) % 12 + (time === 'afternoon' ? 12 : 0)
      return [{ ...item, expected_time: `${String(newHour).padStart(2, '0')}:${minute}`, expected_period: time }, ...rest]
    })
    setDuplicate(false)
  }

  function save() {
    const [first, ...rest] = items
    if (!first) return
    const { photoKind, ...plan } = first
    const body = photoKind === 'note' ? { action: 'save_exact', message: plan.note }
      : { action: 'save', planned_for: plannedFor, confirm_duplicates: duplicate,
          items: [{ ...plan, planned_for: plan.planned_for ?? plannedFor }] }
    void request(body, () => {
      setDuplicate(false)
      setItems(rest)
      if (!rest.length) {
        setText('')
        setPhoto(null)
        router.push(today)
        router.refresh()
      }
    })
  }

  function change() {
    setItems([])
    setClarification(null)
    setDuplicate(false)
    setError('')
    router.push(add)
  }

  return { text, setText, items, plannedFor, pending, error, duplicate, write, startVoice, voiceReview, checkedTranscript, reviseTranscript, manual, setManual, check, review, save, change, clarification, parse, reviseTime, photo, setPhoto }
}

const DraftContext = createContext<ReturnType<typeof useDraftState> | null>(null)
function useDraft() {
  const draft = useContext(DraftContext)
  if (!draft) throw new Error('Missing capture draft')
  return draft
}

export function CaptureDraft({ plannedFor, children }: { plannedFor: string; children: ReactNode }) {
  const draft = useDraftState(plannedFor)
  return <DraftContext.Provider value={draft}>{children}</DraftContext.Provider>
}

export function AddScreen() {
  const draft = useDraft()
  const limit = draft.manual ? 160 : PLAN_PRESERVATION_LIMIT
  const canCheck = draft.text.trim() && draft.text.trim().length <= limit &&
    (draft.manual || countPlanWords(draft.text) <= PLAN_PROCESSING_WORD_LIMIT)
  return <Frame title="Tell Context your plan" back={today}>
    <section aria-label="Tell Context your plan" style={stack}>
      <p>Use your own words. You can check it before it is saved.</p>
      <form style={stack} onSubmit={event => { event.preventDefault(); draft.check() }}>
        <textarea aria-label={draft.voiceReview ? "Your transcript" : "Your plan"} autoFocus style={writingField} rows={4} maxLength={limit} value={draft.text}
          disabled={draft.pending} onChange={event => (draft.voiceReview ? draft.reviseTranscript : draft.write)(event.target.value)} />
        <Control label={draft.pending ? 'Checking…' : 'Check it'} variant="hero" type="submit" disabled={!canCheck || draft.pending} />
        <Open href={`${add}/listening`} label={<InputLabel icon="microphone" text="Speak instead" />} height="comfortable" />
        <Open href={`${add}/photo`} label={<InputLabel icon="camera" text="Take a photo" />} height="comfortable" />
        {draft.error && <p role="alert">{draft.error}</p>}
        {draft.error && !draft.manual && <Control label="Write one plan manually" onClick={() => draft.setManual(true)} />}
      </form>
      <p>You can add more than one thing at a time. Just keep typing.</p>
    </section>
  </Frame>
}

export function CheckScreen() {
  const draft = useDraft()
  const item = draft.items[0]
  const [timeQuestion, setTimeQuestion] = useState(false)
  const transcriptChanged = draft.voiceReview && draft.checkedTranscript !== draft.text
  const clarification = draft.clarification
  const timeLabel = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return writtenClock(hours, minutes)
  }
  const timing = item?.reminder_window_start && item.reminder_window_end
    ? `between ${timeLabel(item.reminder_window_start)} and ${timeLabel(item.reminder_window_end)}`
    : item?.expected_time ? `at ${timeLabel(item.expected_time)}`
      : item?.expected_period === 'anytime' ? 'any time' : `in the ${item?.expected_period}`
  return <Frame title="Check your plan" back={add}>
    {clarification ? <Card title="What you told Context"><div style={inset}>
      <blockquote>“{draft.text}”</blockquote>
      <p>{clarification.question.replace(/ AM\b/g, ' in the morning').replace(/ PM\b/g, ' in the afternoon')}</p>
      {clarification.suggestedMessage && <Control label="Yes, check that time" disabled={draft.pending}
        onClick={() => draft.parse(clarification.suggestedMessage!)} />}
      <Control label="Change" onClick={draft.change} disabled={draft.pending} />
      {draft.error && <p role="alert">{draft.error}</p>}
    </div></Card> : !item ? <p>Add a plan before checking it.</p> : <Card title="What you told Context">
      <div style={inset}>
        {draft.voiceReview ? <label style={stack}>Your transcript
          <textarea autoFocus readOnly={draft.pending} value={draft.text} rows={3} style={writingField} maxLength={PLAN_PRESERVATION_LIMIT}
            onChange={event => draft.reviseTranscript(event.target.value)} />
          {transcriptChanged && <Control label="Check these words" disabled={draft.pending || !draft.text.trim()}
            onClick={() => draft.parse(draft.text)} />}
        </label> : <blockquote>“{draft.text}”</blockquote>}
        {draft.pending ? <p role="status">Working on your plan…</p> : transcriptChanged ? null : timeQuestion && item.expected_time ? <>
          <p>Morning or afternoon?</p>
          <ChoiceGrid label="Morning or afternoon?" selected={null}
            options={[{ value: 'morning', label: 'In the morning' }, { value: 'afternoon', label: 'In the afternoon' }] as const}
            onSelect={value => { draft.reviseTime(value); setTimeQuestion(false) }} />
          <Control label="Change something else" onClick={draft.change} />
        </> : <SentenceConfirm
          sentences={[{ id: 'current', parts: [
            ...(item.photoKind === 'note' ? [`Save “${item.note}” as a note.`] : [
            `${item.photoKind === 'appointment' ? 'Save as a plan: ' : ''}${item.note}, ${writtenDate(item.planned_for ?? draft.plannedFor)}, `,
            item.expected_time ? { field: 'time', text: timing } : timing,
            `, ${repeat[item.repeat_rule ?? 'none']}`,
            item.preparation_minutes ? `, with ${item.preparation_minutes} minutes to get ready.` : '.',]),
          ] }]}
          onConfirm={draft.save} onChange={draft.change} onEdit={() => setTimeQuestion(true)} />}
        {draft.duplicate && <p role="alert">This looks like a plan you already have. Confirm again to keep both, or choose Change.</p>}
        {draft.error && <p role="alert">{draft.error}</p>}
      </div>
    </Card>}
  </Frame>
}

export function PhotoScreen({ items = false }: { items?: boolean }) {
  const draft = useDraft()
  return <PhotoCapture items={items} photo={draft.photo} onPhoto={draft.setPhoto}
    onCheck={selected => {
      draft.write(selected.map(item => item.title).join('\n'))
      draft.review(selected.map(item => ({
        category: item.kind === 'medicine' ? 'medication' : 'custom',
        note: item.title, expected_period: 'anytime', expected_time: item.time,
        planned_for: item.date ?? draft.plannedFor, photoKind: item.kind,
      })))
    }} pending={draft.pending} />
}

export function ListeningScreen() {
  const draft = useDraft()
  return <Listening text={draft.text} onTranscript={draft.setText} onStart={draft.startVoice} />
}
