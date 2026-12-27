'use client'

import { useRef, useState, useSyncExternalStore } from 'react'
import { Card, Control } from '@/components/today/primitives'
import WebSpeechMicButton from '@/components/mci/WebSpeechMicButton'
import { field, inset, writtenDate } from '@/components/daily-loop/frame-style'

type Note = { id: string; day: string; text: string }
const changeEvent = 'context:journal'
function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(changeEvent, listener)
    window.removeEventListener('storage', listener)
  }
}
const empty = () => '[]'

export function Journal({ profileId, today, recap = false }: { profileId: string; today: string; recap?: boolean }) {
  const key = `context:journal:${profileId}`
  const raw = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key) ?? '[]' } catch { return '[]' }
  }, empty)
  const notes = JSON.parse(raw) as Note[]
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)

  function save() {
    if (!text.trim()) return
    const current = JSON.parse(localStorage.getItem(key) ?? '[]') as Note[]
    const next = editing ? current.map(note => note.id === editing ? { ...note, text } : note)
      : [{ id: crypto.randomUUID(), day: today, text }, ...current]
    localStorage.setItem(key, JSON.stringify(next))
    window.dispatchEvent(new Event(changeEvent))
    setEditing(null)
    setText('')
    setNotice('Saved in this browser.')
  }

  const title = recap ? 'How was your day?' : 'Add a note'
  const visible = recap ? notes.filter(note => note.day === today) : notes
  return <>
    <Card title={title} description="Saved in this browser. Context does not send these notes anywhere.">
      <form style={inset} onSubmit={event => {
        event.preventDefault()
        try { save() } catch { setNotice('This browser could not save your note. Your words are still here.') }
      }}>
        <label>{editing ? 'Edit your note' : title}
          <textarea ref={input} value={text} rows={4} style={field} onChange={event => setText(event.target.value)} />
        </label>
        <Control type="submit" label="Save it" variant="hero" disabled={!text.trim()} />
        <WebSpeechMicButton value={text} onChange={setText} onNotice={setNotice} ariaLabel="Speak instead" useControl />
        {editing && <Control label="Cancel edit" onClick={() => { setEditing(null); setText('') }} />}
        {notice && <p role="status">{notice}</p>}
      </form>
    </Card>
    {visible.length > 0 && <Card title={recap ? 'What you wrote today' : 'Earlier'}>
      <div style={inset}>{visible.map(note => <article key={note.id} style={inset}>
        <time dateTime={note.day}>{writtenDate(note.day)}</time>
        <blockquote className="whitespace-pre-wrap break-words">{note.text}</blockquote>
        <Control label="Edit" onClick={() => { setEditing(note.id); setText(note.text); input.current?.focus() }} />
      </article>)}</div>
    </Card>}
  </>
}
