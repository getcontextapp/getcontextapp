'use client'

import { useRef, useState } from 'react'
import { ACTIVITY_TILES } from '@/types'
import TaskScheduleFields from './TaskScheduleFields'
import WebSpeechMicButton from './WebSpeechMicButton'
import { ActionPair, Capture, SentenceConfirm } from '@/components/today/primitives'
import tokens from '../../../docs/handoff/design-tokens.json'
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

  return (
    <>
      <div className="animate-fade-up">
        {!expanded && confirmAsSentence && <Capture onOpen={openComposer} />}
        {!expanded && !confirmAsSentence && (
          <button
            type="button"
            onClick={openComposer}
            className="w-full min-h-14 rounded-pill border-2 border-cream-300 bg-white px-5 py-3
                       shadow-card flex items-center gap-3 text-left active:scale-[0.99] transition-all
                       focus:outline-none focus:ring-2 focus:ring-terracotta-300/60"
            aria-expanded={expanded}
          >
            <span className="text-lg" aria-hidden="true">＋</span>
            <span className="flex-1 text-base font-medium text-warm-600">{message.trim() ? 'Draft saved — continue your message' : 'Tell Context your plans...'}</span>
            <span className="w-9 h-9 shrink-0 rounded-full bg-warm-700 text-cream-50 flex items-center justify-center text-lg" aria-hidden="true">→</span>
          </button>
        )}

        {expanded && (
          <div className="card p-5 border border-cream-200 animate-fade-up">
            <label htmlFor="natural-plan-input" className="font-serif text-lg font-semibold text-warm-900">
              What would you like to do today?
            </label>
            <p className="text-sm text-warm-400 mt-1">You can mention plans, what you’re doing now, or what you just did.</p>
            <div className="relative mt-4">
              <textarea
                ref={inputRef}
                id="natural-plan-input"
                value={message}
                onChange={event => {
                  inputModeRef.current = 'keyboard'
                  setMessage(event.target.value)
                }}
                rows={3}
                maxLength={PLAN_PRESERVATION_LIMIT}
                placeholder="For example: Making lunch, take my medicine after breakfast, or call my care partner at 4."
                className="w-full resize-none rounded-xl border border-cream-300 bg-cream-50 px-4 py-3 pr-12
                           text-base leading-relaxed text-warm-800 placeholder:text-warm-300
                           focus:outline-none focus:ring-2 focus:ring-terracotta-300/60"
              />
              <WebSpeechMicButton
                value={message}
                onChange={value => {
                  inputModeRef.current = 'voice'
                  setMessage(value)
                }}
                onStart={() => { inputModeRef.current = 'voice' }}
                surface="plan"
                onNotice={setVoiceNotice}
                className={`absolute bottom-3 right-3 flex items-center justify-center rounded-full bg-sage-100 text-base ${confirmAsSentence ? 'min-h-12 min-w-12' : 'h-8 w-8'}`}
                activeClassName="bg-terracotta-100"
                ariaLabel="Speak plan"
              />
            </div>
            <div className="mt-2 flex items-start justify-between gap-3 text-xs text-warm-400">
              <span>{wordCount > PLAN_PROCESSING_WORD_LIMIT ? 'Everything is preserved. Shorten it to make plans, or save the exact note.' : 'Long messages are kept while Context works.'}</span>
              <span className="shrink-0">{wordCount.toLocaleString()} / {PLAN_PROCESSING_WORD_LIMIT.toLocaleString()} words</span>
            </div>
            {voiceNotice && <p className="text-sm text-warm-400 mt-2">{voiceNotice}</p>}
            {error && drafts.length === 0 && <p className="text-sm text-terracotta-600 mt-2">{error}</p>}
            {exactSaved && <p className="mt-3 rounded-xl bg-sage-50 px-4 py-3 text-sm font-medium text-sage-700">Your exact words were saved as a note.</p>}
            {confirmAsSentence ? <div style={{ marginBlockStart: tokens.space.sectionGap }}>
              <ActionPair primary={{ label: 'Cancel', variant: 'secondary', onClick: () => {
                if (message.trim()) setCancelPrompt(true)
                else setExpanded(false)
              } }} secondary={{ label: parsing ? 'Checking…' : 'Check it', variant: 'primary',
                disabled: parsing || wordCount > PLAN_PROCESSING_WORD_LIMIT || !message.trim(),
                onClick: () => void interpretPlans(),
              }} />
            </div> : <div className="grid grid-cols-[1fr_2fr] gap-2 mt-4">
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  if (message.trim()) setCancelPrompt(true)
                  else setExpanded(false)
                }}
                className="rounded-xl border border-warm-200 py-3 text-sm font-medium text-warm-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => interpretPlans()}
                disabled={parsing || wordCount > PLAN_PROCESSING_WORD_LIMIT}
                className="rounded-xl bg-warm-700 py-3 text-sm font-medium text-cream-50 disabled:opacity-50"
              >
                {parsing ? 'Understanding...' : confirmAsSentence ? 'Check it' : 'Continue'}
              </button>
            </div>}
            {!confirmAsSentence && message.trim() && (
              <button
                type="button"
                onClick={saveExactWords}
                disabled={savingExact || message.length > PLAN_PRESERVATION_LIMIT}
                className="mt-2 min-h-12 w-full rounded-xl border border-cream-300 bg-white px-3 text-sm font-medium text-warm-600 disabled:opacity-50"
              >
                {savingExact ? 'Saving your words…' : 'Save my exact words as a note (no reminder)'}
              </button>
            )}
          </div>
        )}
      </div>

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

      {drafts.length > 0 && (!confirmAsSentence || editingDraft) && (
        <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true" aria-labelledby="plan-preview-title">
          <div className="absolute inset-0 bg-warm-900/30 backdrop-blur-sm" />
          <div className="relative w-full max-w-lg mx-auto max-h-[90svh] overflow-y-auto rounded-t-3xl bg-cream-50 px-5 pt-3 pb-8 shadow-float animate-fade-up safe-bottom">
            <div className="w-10 h-1 bg-warm-300/40 rounded-pill mx-auto mb-4" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="plan-preview-title" className="font-serif text-xl font-semibold text-warm-900">Please check what Context heard</h2>
                <p className="text-sm text-warm-500 mt-1">Nothing is saved until you confirm each plan.</p>
              </div>
              <button
                type="button"
                onClick={() => setDrafts([])}
                className="w-9 h-9 rounded-full bg-cream-200 text-warm-600 text-xl"
                aria-label="Close plan preview"
              >
                ×
              </button>
            </div>

            <div className="space-y-3 mt-5">
              {drafts.map((draft, index) => {
                const tile = ACTIVITY_TILES.find(item => item.category === draft.category)
                return (
                  <div key={`${index}-${draft.category}`} className="rounded-2xl border border-cream-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{tile?.icon ?? '✏️'}</span>
                      <input
                        value={draft.note}
                        onChange={event => updateDraft(index, { note: event.target.value })}
                        maxLength={160}
                        aria-label={`Plan ${index + 1}`}
                        className="min-w-0 flex-1 border-b border-cream-200 bg-transparent py-1 text-base font-semibold text-warm-900 focus:outline-none focus:border-terracotta-400"
                      />
                      <button
                        type="button"
                        onClick={() => setDrafts(current => current.filter((_, itemIndex) => itemIndex !== index))}
                        className="text-sm text-terracotta-700"
                        aria-label={`Remove ${draft.note}`}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="mt-3">
                      <label className="mb-3 flex min-h-12 items-center justify-between rounded-xl border border-cream-300 bg-white px-3 text-sm text-warm-600">
                        <span>Date</span>
                        <input
                          type="date"
                          value={draft.planned_for ?? plannedFor}
                          min={plannedFor}
                          onChange={event => updateDraft(index, { planned_for: event.target.value || plannedFor })}
                          className="bg-transparent text-base font-medium text-warm-800"
                        />
                      </label>
                      <TaskScheduleFields
                        period={draft.expected_period}
                        time={draft.expected_time ?? null}
                        windowStart={draft.reminder_window_start ?? null}
                        windowEnd={draft.reminder_window_end ?? null}
                        onWindowStart={value => updateDraft(index, { reminder_window_start: value })}
                        onWindowEnd={value => updateDraft(index, { reminder_window_end: value })}
                        repeat={draft.repeat_rule ?? 'none'}
                        onPeriod={value => updateDraft(index, { expected_period: value })}
                        onTime={value => updateDraft(index, { expected_time: value, reminder_window_start: null, reminder_window_end: null })}
                        onRepeat={value => updateDraft(index, { repeat_rule: value })}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            {duplicateWarning.length > 0 && <div className="mt-4 rounded-2xl border-2 border-terracotta-200 bg-terracotta-50 p-4">
              <p className="font-semibold text-warm-900">This looks like something already planned.</p>
              <p className="mt-1 text-sm leading-5 text-warm-600">Keep one to avoid duplicate reminders, or keep both if they are separate.</p>
              <div className="mt-3 space-y-2">
                {duplicateWarning.map(candidate => <p key={`${candidate.input_title}-${candidate.id}`} className="text-sm text-warm-700"><strong>{candidate.input_title}</strong> matches “{candidate.title}” ({candidate.source}).</p>)}
              </div>
            </div>}
            {error && <p className="text-sm text-terracotta-600 mt-3">{error}</p>}
            <button
              type="button"
              onClick={() => { if (confirmAsSentence) setEditingDraft(false); else void savePlans() }}
              disabled={saving || drafts.length === 0}
              className="w-full rounded-xl bg-warm-700 py-3.5 mt-5 text-base font-medium text-cream-50 disabled:opacity-50"
            >
              {confirmAsSentence ? 'Review sentence' : saving ? 'Adding plans...' : duplicateWarning.length > 0 ? 'Keep both and add' : `Add ${drafts.length} ${drafts.length === 1 ? 'plan' : 'plans'} to Context`}
            </button>
            <button
              type="button"
              onClick={() => {
                setDrafts([])
                window.setTimeout(() => inputRef.current?.focus(), 50)
              }}
              className="w-full py-3 mt-1 text-sm font-medium text-warm-500"
            >
              Go back and change my message
            </button>
          </div>
        </div>
      )}
      {capture && (
        <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true" aria-labelledby="capture-preview-title">
          <div className="absolute inset-0 bg-warm-900/30 backdrop-blur-sm" />
          <div className="relative w-full max-w-lg mx-auto rounded-t-3xl bg-cream-50 px-5 pt-3 pb-8 shadow-float animate-fade-up safe-bottom">
            <div className="w-10 h-1 bg-warm-300/40 rounded-pill mx-auto mb-4" />
            <h2 id="capture-preview-title" className="font-serif text-xl font-semibold text-warm-900">Please check what Context heard</h2>
            <p className="text-sm text-warm-500 mt-1">Nothing is saved yet. This note can help Context support recall later.</p>
            <div className="mt-5 rounded-2xl border border-cream-200 bg-white p-4 shadow-sm">
              <span className="inline-flex rounded-pill bg-sage-100 px-3 py-1 text-xs font-semibold text-sage-600">
                Please confirm
              </span>
              <input
                value={capture.text}
                onChange={event => setCapture(current => current ? { ...current, text: event.target.value } : current)}
                maxLength={TIMELINE_CAPTURE_LIMIT}
                className="mt-4 min-h-12 w-full rounded-xl border border-cream-300 bg-cream-50 px-4 text-base font-semibold text-warm-900"
                aria-label="What Context understood"
              />
              {capture.originalText && capture.originalText.trim() !== capture.text.trim() && (
                <details className="mt-3 rounded-xl border border-cream-200 bg-cream-50 px-3 py-2 text-sm text-warm-500">
                  <summary className="cursor-pointer font-medium text-warm-600">Show my original words</summary>
                  <p className="mt-2 leading-relaxed">{capture.originalText}</p>
                </details>
              )}
              <p className="mt-3 text-sm text-warm-400">
                {capture.type === 'doing_now' ? 'Right now.' : 'Just now.'}
              </p>
            </div>
            {error && <p className="text-sm text-terracotta-600 mt-3">{error}</p>}
            <button
              type="button"
              onClick={saveCapture}
              disabled={saving || !capture.text.trim()}
              className="w-full rounded-xl bg-warm-700 py-3.5 mt-5 text-base font-medium text-cream-50 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save note'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCapture(null)
                window.setTimeout(() => inputRef.current?.focus(), 50)
              }}
              className="w-full py-3 mt-1 text-sm font-medium text-warm-500"
            >
              Go back and change my message
            </button>
          </div>
        </div>
      )}
      {clarification && (
        <div className="fixed inset-0 z-[60] flex items-end" role="dialog" aria-modal="true" aria-labelledby="clarification-title">
          <div className="absolute inset-0 bg-warm-900/35 backdrop-blur-sm" />
          <div className="relative mx-auto w-full max-w-lg rounded-t-3xl bg-cream-50 px-5 pb-8 pt-5 shadow-float safe-bottom">
            <h2 id="clarification-title" className="font-serif text-xl font-semibold text-warm-900">One quick check</h2>
            <p className="mt-3 text-base leading-relaxed text-warm-700">{clarification.question}</p>
            <p className="mt-2 text-sm text-warm-500">Context will not save anything until you confirm it.</p>
            <button
              type="button"
              onClick={() => {
                const suggestedMessage = clarification.suggestedMessage
                setMessage(suggestedMessage)
                setClarification(null)
                void interpretPlans(suggestedMessage)
              }}
              disabled={parsing}
              className="mt-5 min-h-12 w-full rounded-xl bg-warm-700 px-4 text-base font-medium text-cream-50 disabled:opacity-50"
            >
              {parsing ? 'Understanding…' : 'Yes, use that time'}
            </button>
            <button
              type="button"
              onClick={() => {
                setClarification(null)
                window.setTimeout(() => inputRef.current?.focus(), 50)
              }}
              className="mt-2 min-h-11 w-full text-sm font-medium text-warm-600"
            >
              No, let me change it
            </button>
          </div>
        </div>
      )}
      {cancelPrompt && (
        <div className="fixed inset-0 z-[60] flex items-end" role="dialog" aria-modal="true" aria-labelledby="cancel-draft-title">
          <div className="absolute inset-0 bg-warm-900/35 backdrop-blur-sm" />
          <div className="relative mx-auto w-full max-w-lg rounded-t-3xl bg-cream-50 px-5 pb-8 pt-5 shadow-float safe-bottom">
            <h2 id="cancel-draft-title" className="font-serif text-xl font-semibold text-warm-900">Keep this draft?</h2>
            <p className="mt-2 text-sm leading-relaxed text-warm-500">You can keep your words and come back, or discard them.</p>
            <button
              type="button"
              onClick={() => {
                setCancelPrompt(false)
                setExpanded(false)
              }}
              className="mt-5 min-h-12 w-full rounded-xl bg-warm-700 px-4 text-base font-medium text-cream-50"
            >
              Keep draft
            </button>
            <button
              type="button"
              onClick={discardDraft}
              className="mt-2 min-h-11 w-full rounded-xl border border-terracotta-200 text-sm font-medium text-terracotta-700"
            >
              Discard draft
            </button>
            <button
              type="button"
              onClick={() => setCancelPrompt(false)}
              className="mt-2 min-h-11 w-full text-sm font-medium text-warm-500"
            >
              Keep editing
            </button>
          </div>
        </div>
      )}
      {savedCapture && (
        <div className="fixed inset-x-5 bottom-5 z-50 mx-auto max-w-sm rounded-2xl border border-sage-200 bg-sage-50 px-5 py-4 text-center shadow-float">
          <p className="font-serif text-lg font-semibold text-warm-900">
            {savedCapture.text}, {savedCapture.type === 'doing_now' ? 'right now' : 'just now'}.
          </p>
          <p className="mt-1 text-sm text-warm-500">
            Saved at {new Date(savedCapture.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}.
          </p>
        </div>
      )}
      {modification && (
        <div className="fixed inset-0 z-50 flex items-end bg-warm-900/35" role="dialog" aria-modal="true" aria-labelledby="change-preview-title">
          <div className="mx-auto w-full max-w-lg rounded-t-3xl bg-cream-50 px-5 pb-8 pt-5 shadow-float safe-bottom">
            <h2 id="change-preview-title" className="font-serif text-xl font-semibold text-warm-900">Change this task?</h2>
            <p className="mt-2 text-sm text-warm-500">From: {modification.current_note}</p>
            {modification.planned_for && modification.planned_for !== plannedFor && (
              <p className="mt-1 text-sm font-medium text-sage-600">
                Move to {new Date(`${modification.planned_for}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </p>
            )}
            <input value={modification.note} onChange={event => setModification(current => current ? { ...current, note: event.target.value } : current)}
              className="mt-4 min-h-12 w-full rounded-xl border border-cream-300 bg-white px-4 text-base font-semibold text-warm-900" />
            <div className="mt-4">
              <TaskScheduleFields period={modification.expected_period} time={modification.expected_time ?? null}
                repeat={modification.repeat_rule ?? 'none'}
                onPeriod={value => setModification(current => current ? { ...current, expected_period: value } : current)}
                onTime={value => setModification(current => current ? { ...current, expected_time: value } : current)}
                onRepeat={value => setModification(current => current ? { ...current, repeat_rule: value } : current)} />
            </div>
            {error && <p className="mt-3 text-sm text-terracotta-700">{error}</p>}
            <button onClick={saveModification} disabled={saving} className="mt-5 min-h-12 w-full rounded-xl bg-warm-700 text-base font-medium text-cream-50">
              {saving ? 'Saving...' : 'Confirm change'}
            </button>
            <button onClick={() => setModification(null)} className="mt-2 min-h-11 w-full text-sm font-medium text-warm-500">Cancel</button>
          </div>
        </div>
      )}
    </>
  )
}
