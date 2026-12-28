'use client'

import { useRef, useState } from 'react'
import TaskScheduleFields from './TaskScheduleFields'
import WebSpeechMicButton from './WebSpeechMicButton'
import { ActionPair, Advisory, Capture, Card, Control, SentenceConfirm, Sheet } from '@/components/today/primitives'
import { field, inset, stack, writtenDate } from '@/components/daily-loop/frame-style'
import { countPlanWords, PLAN_PRESERVATION_LIMIT, PLAN_PROCESSING_WORD_LIMIT, TIMELINE_CAPTURE_LIMIT } from '@/lib/natural-language-input'
import type { ActivityCategory, ExpectedPeriod, PlannedActivity, RepeatRule, TimelineEvent } from '@/types'

interface DraftPlan {
  category: ActivityCategory
  note: string
  expected_period: ExpectedPeriod
  expected_time?: string | null
  reminder_window_start?: string | null
  reminder_window_end?: string | null
  preparation_minutes?: number
  repeat_rule?: RepeatRule
  planned_for?: string
}

const repeatDescription = { none: 'just once', daily: 'every day', weekdays: 'on weekdays', weekly: 'every week' }

function describeClock(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  const clock = minute ? `${hour % 12 || 12}:${String(minute).padStart(2, '0')}` : String(hour % 12 || 12)
  return `${clock} in the ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}`
}

function describeDraftTime(draft: DraftPlan) {
  if (draft.reminder_window_start && draft.reminder_window_end) {
    return `between ${describeClock(draft.reminder_window_start)} and ${describeClock(draft.reminder_window_end)}`
  }
  if (draft.expected_time) return `at ${describeClock(draft.expected_time)}`
  return draft.expected_period === 'anytime' ? 'any time' : `in the ${draft.expected_period}`
}

interface Clarification {
  question: string
  suggestedMessage: string
}

interface DraftModification extends DraftPlan {
  id: string
  current_note: string
  planned_for?: string
}

interface DuplicateWarning {
  input_title: string
  id: string
  title: string
  source: 'Context' | 'Google Calendar'
  planned_for: string
  expected_time: string | null
}

interface Props {
  plannedFor: string
  initiallyOpen?: boolean
  initialMessage?: string
  confirmAsSentence?: boolean
  onSaved: (items: PlannedActivity[]) => void
  onTimelineSaved?: (event: TimelineEvent) => void
  onRecallRequested?: () => void
}

export default function NaturalLanguagePlanComposer({ plannedFor, onSaved, onTimelineSaved, onRecallRequested, initiallyOpen = false, initialMessage = '', confirmAsSentence = false }: Props) {
  const [expanded, setExpanded] = useState(initiallyOpen)
  const [message, setMessage] = useState(initialMessage)
  const [drafts, setDrafts] = useState<DraftPlan[]>([])
  const [editingDraft, setEditingDraft] = useState(false)
  const [modification, setModification] = useState<DraftModification | null>(null)
  const [capture, setCapture] = useState<{ type: 'doing_now' | 'did'; text: string; originalText?: string } | null>(null)
  const [savedCapture, setSavedCapture] = useState<TimelineEvent | null>(null)
  const [parsing, setParsing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null)
  const [clarification, setClarification] = useState<Clarification | null>(null)
  const [cancelPrompt, setCancelPrompt] = useState(false)
  const [savingExact, setSavingExact] = useState(false)
  const [exactSaved, setExactSaved] = useState(false)
  const [duplicateWarning, setDuplicateWarning] = useState<DuplicateWarning[]>([])
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const inputModeRef = useRef<'keyboard' | 'voice'>('keyboard')
  const parsedDraftsRef = useRef('')
  const wordCount = countPlanWords(message)

  function openComposer() {
    setExpanded(true)
    window.setTimeout(() => inputRef.current?.focus(), 50)
  }

  async function interpretPlans(messageOverride?: string) {
    const messageToInterpret = (messageOverride ?? message).trim()
    if (!messageToInterpret) {
      openComposer()
      setError('Tell Context what you are doing or planning.')
      return
    }

    setParsing(true)
    setEditingDraft(false)
    setError(null)
    setDuplicateWarning([])
    setSavedCapture(null)
    try {
      const response = await fetch('/api/planned-activities/natural-language', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'parse', message: messageToInterpret, input_mode: inputModeRef.current }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error ?? 'Context could not understand that yet.')
        return
      }
      if (result.recall_request) {
        setMessage('')
        setDrafts([])
        setCapture(null)
        setModification(null)
        setExpanded(false)
        onRecallRequested?.()
      } else if (result.clarification) {
        setClarification(result.clarification)
        setCapture(null)
        setModification(null)
        setDrafts([])
      } else if (result.capture) {
        setCapture({ ...result.capture, originalText: messageToInterpret })
        setModification(null)
        setDrafts([])
      } else if (result.modification) {
        setModification(result.modification)
        setDrafts([])
      } else {
        const nextDrafts = (result.items ?? []).map((item: DraftPlan) => ({
          ...item,
          planned_for: item.planned_for ?? plannedFor,
        }))
        setDrafts(nextDrafts)
        parsedDraftsRef.current = JSON.stringify(nextDrafts)
        setCapture(null)
      }
      setError(null)
    } catch {
      setError('Context could not connect. Please try again.')
    } finally {
      setParsing(false)
    }
  }

  async function saveExactWords() {
    if (!message.trim()) return
    setSavingExact(true)
    setError(null)
    try {
      const response = await fetch('/api/planned-activities/natural-language', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_exact', message, input_mode: inputModeRef.current }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.event) {
        setError(result.error ?? 'Context could not save your exact words.')
        return
      }
      onTimelineSaved?.(result.event)
      setMessage('')
      setDrafts([])
      setCapture(null)
      setClarification(null)
      setExactSaved(true)
      window.setTimeout(() => {
        setExactSaved(false)
        setExpanded(false)
      }, 2500)
    } catch {
      setError('Context could not connect. Your words are still here.')
    } finally {
      setSavingExact(false)
    }
  }

  function discardDraft() {
    if (message.trim()) {
      void fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_name: 'capture_abandoned', properties: { surface: 'plan', input_mode: inputModeRef.current, raw_length: message.length } }),
      }).catch(() => undefined)
    }
    setMessage('')
    setDrafts([])
    setCapture(null)
    setModification(null)
    setClarification(null)
    setError(null)
    setCancelPrompt(false)
    setExpanded(false)
  }

  async function saveModification() {
    if (!modification) return
    setSaving(true); setError(null)
    const response = await fetch('/api/planned-activities/natural-language', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'modify', modification, input_mode: inputModeRef.current }),
    })
    const result = await response.json()
    setSaving(false)
    if (!response.ok) return setError(result.error ?? 'Context could not change that task.')
    onSaved([result.item, result.previous].filter(Boolean))
    setModification(null); setMessage(''); setExpanded(false)
  }

  async function savePlans(confirmedDraft?: DraftPlan) {
    const validDrafts = (confirmedDraft ? [confirmedDraft] : drafts).filter(item => item.note.trim())
    if (validDrafts.length === 0) {
      setError('Keep at least one plan before saving.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const response = await fetch('/api/planned-activities/natural-language', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          planned_for: plannedFor,
          input_mode: inputModeRef.current,
          was_corrected: parsedDraftsRef.current !== JSON.stringify(validDrafts),
          confirm_duplicates: duplicateWarning.length > 0,
          items: validDrafts.map(item => ({ ...item, planned_for: item.planned_for ?? plannedFor })),
        }),
      })
      const result = await response.json()
      if (!response.ok) {
        if (response.status === 409 && result.duplicate_warning) {
          setDuplicateWarning(result.duplicates ?? [])
          setError(null)
          return
        }
        setError(result.error ?? 'Context could not save these plans.')
        return
      }

      const remainingDrafts = confirmedDraft ? drafts.filter(item => item !== confirmedDraft) : []
      if (remainingDrafts.length) {
        setDrafts(remainingDrafts)
        setDuplicateWarning([])
        setEditingDraft(false)
        return
      }
      onSaved(result.items)
      setMessage('')
      setDrafts([])
      setDuplicateWarning([])
      setClarification(null)
      setExpanded(false)
    } catch {
      setError('Context could not connect. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function saveCapture() {
    if (!capture?.text.trim()) return
    setSaving(true)
    setError(null)
    try {
      const response = await fetch('/api/timeline-events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: capture.text,
          type: capture.type,
          source: 'user-stated',
          confidence: 'high',
          input_mode: inputModeRef.current,
        }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error ?? 'Context could not save that note.')
        return
      }
      setSavedCapture(result.event)
      onTimelineSaved?.(result.event)
      setMessage('')
      setCapture(null)
      window.setTimeout(() => {
        setSavedCapture(null)
        setExpanded(false)
      }, 2500)
    } catch {
      setError('Context could not connect. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  function updateDraft(index: number, patch: Partial<DraftPlan>) {
    setDuplicateWarning([])
    setDrafts(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item))
  }

  function cancelInput() {
    setError(null)
    if (message.trim()) setCancelPrompt(true)
    else setExpanded(false)
  }

  function focusInput() {
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  return <div style={stack}>
    {!expanded && <Capture onOpen={openComposer} />}
    {expanded && <Card title="Tell Context your plan" description="Use your own words. You can check it before it is saved.">
      <div style={inset}>
        <textarea ref={inputRef} aria-label="Your plan" value={message} rows={4}
          maxLength={PLAN_PRESERVATION_LIMIT} style={field}
          onChange={event => { inputModeRef.current = 'keyboard'; setMessage(event.target.value) }} />
        <ActionPair primary={{ label: 'Cancel', variant: 'secondary', onClick: cancelInput }}
          secondary={{ label: parsing ? 'Checking…' : 'Check it', variant: 'primary',
            disabled: parsing || wordCount > PLAN_PROCESSING_WORD_LIMIT || !message.trim(),
            onClick: () => void interpretPlans() }} />
        <WebSpeechMicButton value={message} onChange={value => {
          inputModeRef.current = 'voice'
          setMessage(value)
        }} onStart={() => { inputModeRef.current = 'voice' }} surface="plan" onNotice={setVoiceNotice}
          ariaLabel="Speak instead" useControl />
        <p>{wordCount > PLAN_PROCESSING_WORD_LIMIT
          ? 'Your words are still here. Shorten your message to make plans.'
          : 'You can add more than one thing at a time. Just keep typing.'}</p>
        {voiceNotice && <p role="status">{voiceNotice}</p>}
        {error && drafts.length === 0 && <p role="alert">{error}</p>}
        {exactSaved && <p role="status">Your exact words were saved as a note.</p>}
        {!confirmAsSentence && message.trim() && <Control
          label={savingExact ? 'Saving your words…' : 'Save my exact words as a note'}
          disabled={savingExact || message.length > PLAN_PRESERVATION_LIMIT} wrap onClick={saveExactWords} />}
      </div>
    </Card>}
      {confirmAsSentence && !editingDraft && drafts[0] && <section aria-label="Check your plan">
        {saving ? <p role="status">Saving your plan…</p> : <SentenceConfirm
          sentences={[{ id: 'first-plan', parts: [
            `“${drafts[0].note}”`,
            ' is for ',
            { field: 'day', text: new Intl.DateTimeFormat('en', { dateStyle: 'full', timeZone: 'UTC' })
              .format(new Date(`${drafts[0].planned_for ?? plannedFor}T12:00:00Z`)) },
            ', ',
            { field: 'time', text: describeDraftTime(drafts[0]) },
            ', ',
            { field: 'repeat', text: repeatDescription[drafts[0].repeat_rule ?? 'none'] },
            ...(drafts[0].preparation_minutes ? [`, with ${drafts[0].preparation_minutes} minutes to get ready`] : []),
            '.',
          ] }]}
          onConfirm={() => void savePlans(drafts[0])}
          onEdit={() => setEditingDraft(true)}
          onChange={() => { setDrafts([]); inputRef.current?.focus() }}
        />}
        {duplicateWarning.length > 0 && <p role="alert">This looks like something already on your day. Confirm again to keep both, or choose Change.</p>}
        {error && <p role="alert">{error}</p>}
      </section>}


    {drafts.length > 0 && (!confirmAsSentence || editingDraft) && <Sheet open
      title="Please check what Context heard" description="Nothing is saved until you confirm."
      onCancel={() => { setDrafts([]); focusInput() }}
      action={{
        label: confirmAsSentence ? 'Review sentence' : saving ? 'Saving…' : duplicateWarning.length ? 'Keep both and add' : 'Add to Context',
        onClick: () => { if (confirmAsSentence) setEditingDraft(false); else void savePlans() }, disabled: saving, wrap: true,
      }}>
      <div style={stack}>
        {drafts.map((draft, index) => <Card key={index} title={`Plan ${index + 1}`}>
          <div style={inset}>
            <input value={draft.note} onChange={event => updateDraft(index, { note: event.target.value })}
              maxLength={160} aria-label={`Plan ${index + 1}`} style={field} />
            <label>Date <input type="date" value={draft.planned_for ?? plannedFor} min={plannedFor}
              style={field} onChange={event => updateDraft(index, { planned_for: event.target.value || plannedFor })} /></label>
            <TaskScheduleFields period={draft.expected_period} time={draft.expected_time ?? null}
              windowStart={draft.reminder_window_start ?? null} windowEnd={draft.reminder_window_end ?? null}
              onWindowStart={value => updateDraft(index, { reminder_window_start: value })}
              onWindowEnd={value => updateDraft(index, { reminder_window_end: value })}
              repeat={draft.repeat_rule ?? 'none'}
              onPeriod={value => updateDraft(index, { expected_period: value })}
              onTime={value => updateDraft(index, { expected_time: value, reminder_window_start: null, reminder_window_end: null })}
              onRepeat={value => updateDraft(index, { repeat_rule: value })} />
            <Control label="Remove" name={`Remove plan ${index + 1}`}
              onClick={() => setDrafts(current => current.filter((_, itemIndex) => itemIndex !== index))} />
          </div>
        </Card>)}
        {duplicateWarning.length > 0 && <Advisory tone="conflict" message="This looks like something already planned."
          limit="Keep one to avoid duplicate reminders, or keep both if they are separate."
          actions={<ul>{duplicateWarning.map(candidate => <li key={`${candidate.input_title}-${candidate.id}`}>
            <strong>{candidate.input_title}</strong> matches “{candidate.title}” ({candidate.source}).
          </li>)}</ul>} />}
        {error && <p role="alert">{error}</p>}
      </div>
    </Sheet>}
    {capture && <Sheet open title="Please check what Context heard" description="Nothing is saved yet."
      onCancel={() => { setCapture(null); focusInput() }}
      action={{ label: saving ? 'Saving…' : 'Save note', onClick: saveCapture, disabled: saving || !capture.text.trim() }}>
      <div style={stack}>
        <input value={capture.text} onChange={event => setCapture(current => current ? { ...current, text: event.target.value } : current)}
          maxLength={TIMELINE_CAPTURE_LIMIT} style={field} aria-label="What Context understood" />
        {capture.originalText && capture.originalText.trim() !== capture.text.trim() && <details>
          <summary>Show my original words</summary><blockquote>{capture.originalText}</blockquote>
        </details>}
        <p>{capture.type === 'doing_now' ? 'Right now.' : 'Just now.'}</p>
        {error && <p role="alert">{error}</p>}
      </div>
    </Sheet>}
    {clarification && <Sheet open title="One quick check" description={clarification.question}
      onCancel={() => { setClarification(null); focusInput() }}
      action={{ label: parsing ? 'Checking…' : 'Yes, use that time', disabled: parsing, wrap: true, onClick: () => {
        const message = clarification.suggestedMessage
        setMessage(message)
        setClarification(null)
        void interpretPlans(message)
      } }}>
      <p>Context will save it once you confirm.</p>
    </Sheet>}
    {cancelPrompt && <Sheet open title="Keep this draft?" description="You can keep your words and come back, or discard them."
      onCancel={() => { setCancelPrompt(false); focusInput() }}
      action={{ label: 'Keep draft', onClick: () => { setCancelPrompt(false); setExpanded(false) } }}>
      <Control label="Discard draft" onClick={discardDraft} />
    </Sheet>}
    {savedCapture && <p role="status">{savedCapture.text}, {savedCapture.type === 'doing_now' ? 'right now' : 'just now'}. Saved in Context.</p>}
    {modification && <Sheet open title="Change this task?" description={`From: ${modification.current_note}`}
      onCancel={() => setModification(null)}
      action={{ label: saving ? 'Saving…' : 'Confirm change', onClick: saveModification, disabled: saving }}>
      <div style={stack}>
        {modification.planned_for && modification.planned_for !== plannedFor && <p>Move to {writtenDate(modification.planned_for)}</p>}
        <input aria-label="Task name" style={field} value={modification.note}
          onChange={event => setModification(current => current ? { ...current, note: event.target.value } : current)} />
        <TaskScheduleFields period={modification.expected_period} time={modification.expected_time ?? null}
          repeat={modification.repeat_rule ?? 'none'}
          onPeriod={value => setModification(current => current ? { ...current, expected_period: value } : current)}
          onTime={value => setModification(current => current ? { ...current, expected_time: value } : current)}
          onRepeat={value => setModification(current => current ? { ...current, repeat_rule: value } : current)} />
        {error && <p role="alert">{error}</p>}
      </div>
    </Sheet>}
  </div>
}
