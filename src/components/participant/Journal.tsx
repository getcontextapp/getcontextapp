'use client'

import { useEffect, useRef, useState } from 'react'
import { Card, Control } from '@/components/today/primitives'
import WebSpeechMicButton from '@/components/mci/WebSpeechMicButton'
import { detailRow, field, inset, stack, writingField, writtenDate } from '@/components/daily-loop/frame-style'
import type { Reflection } from '@/types'

import tokens from '../../../docs/handoff/design-tokens.json'

const recapHeading = {
  fontFamily: `${tokens.type.display.family}, ${tokens.type.display.fallback}`,
  fontSize: tokens.type.scale.screen.size, fontWeight: tokens.type.scale.screen.weight,
  lineHeight: tokens.type.scale.screen.lineHeight,
}

const endpoint = '/api/reflections'

async function loadReflections(recap: boolean, before?: string, signal?: AbortSignal): Promise<{
  entries: Reflection[]; nextBefore: string | null
}> {
  const params = new URLSearchParams()
  if (!recap) params.set('view', 'journal')
  if (before) params.set('before', before)
  const response = await fetch(`${endpoint}?${params}`, { signal, cache: 'no-store' })
  if (!response.ok) throw new Error('Unable to load reflections')
  const result = await response.json()
  return recap
    ? { entries: result.reflection ? [result.reflection] : [], nextBefore: null }
    : { entries: result.reflections, nextBefore: result.nextBefore }
}

export function Journal({ recap = false, journalPage = false, initialReflection = null }: { recap?: boolean; journalPage?: boolean; initialReflection?: Reflection | null }) {
  const [entries, setEntries] = useState<Reflection[]>(initialReflection ? [initialReflection] : [])
  const [nextBefore, setNextBefore] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const inputMode = useRef<'keyboard' | 'voice'>('keyboard')
  const saveInFlight = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    void loadReflections(recap, undefined, controller.signal).then(result => {
      if (controller.signal.aborted) return
      setEntries(result.entries)
      setNextBefore(result.nextBefore)
    }).catch(() => {
      if (!controller.signal.aborted) setLoadError(true)
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [recap, retry])

  async function loadEarlier() {
    if (!nextBefore || loading) return
    setLoading(true)
    setLoadError(false)
    try {
      const result = await loadReflections(false, nextBefore)
      setEntries(current => [...current, ...result.entries])
      setNextBefore(result.nextBefore)
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  async function save() {
    if (!text.trim() || loading || saveInFlight.current) return
    saveInFlight.current = true
    setSaving(true)
    setNotice(null)
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw_input: text, input_mode: inputMode.current }),
      })
      if (!response.ok) throw new Error('Unable to save reflection')
      const { reflection }: { reflection: Reflection } = await response.json()
      setEntries(current => recap ? [reflection] : [reflection, ...current.filter(entry => entry.reflection_date !== reflection.reflection_date)])
      setText('')
      inputMode.current = 'keyboard'
      setNotice('Saved in Context.')
    } catch {
      setNotice('Context could not save your note. Your words are still here.')
    } finally {
      saveInFlight.current = false
      setSaving(false)
    }
  }

  const title = recap ? 'How was your day?' : 'Add a note'
  const editor = <form style={recap || journalPage ? stack : inset} onSubmit={event => { event.preventDefault(); void save() }}>
    <textarea autoFocus aria-label={title} value={text} rows={4} style={recap || journalPage ? writingField : field}
      placeholder={recap ? 'Type or speak.' : journalPage ? 'Write about today.' : undefined} disabled={saving}
      onChange={event => { inputMode.current = 'keyboard'; setText(event.target.value) }} />
    <Control type="submit" label={saving ? 'Saving…' : 'Save it'} variant="hero" disabled={!text.trim() || loading || saving} />
    {!saving && <WebSpeechMicButton value={text} onChange={setText} onNotice={setNotice}
      onStart={() => { inputMode.current = 'voice' }} ariaLabel="Speak instead" useControl />}
    {notice && <p role="status">{notice}</p>}
  </form>
  const entriesTitle = recap ? 'What you wrote today' : 'Your reflections'
  const history = <div style={journalPage ? stack : inset}>
    {entries.map(entry => <article key={entry.id} style={detailRow}>
      <time dateTime={entry.reflection_date}>{writtenDate(entry.reflection_date)}</time>
      <blockquote className="whitespace-pre-wrap break-words">{entry.raw_input}</blockquote>
    </article>)}
    {loading && <p role="status">Loading your reflections…</p>}
    {!loading && !loadError && entries.length === 0 && <p>No reflections yet.</p>}
    {loadError && <p role="alert">Context could not load your reflections.</p>}
    {nextBefore && <Control label={loadError ? 'Try loading earlier reflections again' : 'Load earlier reflections'}
      disabled={loading || saving} onClick={() => void loadEarlier()} />}
    {loadError && !nextBefore && <Control label="Try again" disabled={saving}
      onClick={() => { setLoadError(false); setLoading(true); setRetry(value => value + 1) }} />}
  </div>
  return <>
    {recap || journalPage ? <section aria-label={title} style={stack}><h2 style={recapHeading}>{title}</h2>{editor}</section>
      : <Card title={title} description="New words are added to today’s reflection.">{editor}</Card>}
    {(!recap || entries.length > 0 || loadError) && (journalPage
      ? <section aria-label={entriesTitle} style={stack}><h2 style={recapHeading}>{entriesTitle}</h2>{history}</section>
      : <Card title={entriesTitle}>{history}</Card>)}
  </>
}
