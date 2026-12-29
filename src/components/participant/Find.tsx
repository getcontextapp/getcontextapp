'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { field, inset, writtenDate } from '@/components/daily-loop/frame-style'
import { Card, Control, Row } from '@/components/today/primitives'
import { Open } from './Navigation'

type Hidden = { id: string; title: string; day: string }

export function Find({ query, results, hidden, error }: {
  query: string; results: { id: string; title: string; day: string }[]; hidden: Hidden[]; error: boolean;
}) {
  const router = useRouter()
  const [removed, setRemoved] = useState<string[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  async function restore(id: string) {
    setPending(id)
    setMessage('')
    try {
      const response = await fetch('/api/calendar/hide', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: id, action: 'restore' }),
      })
      if (!response.ok) throw new Error()
      setRemoved(current => [...current, id])
      setMessage('Put back on your calendar.')
      router.refresh()
    } catch {
      setMessage('Context could not put that back. Please try again.')
    } finally {
      setPending(null)
    }
  }

  return <>
    <form action="/mci-user/find" style={inset} role="search">
      <label>Type a word you remember <input autoFocus type="search" name="q" defaultValue={query} maxLength={80} style={field} /></label>
      <Control label="Find" type="submit" variant="hero" />
    </form>
    {query && <Card title="Search results">
      {results.map(item => <Row key={item.id} title={item.title} time={writtenDate(item.day)}
        href={`/mci-user/day?date=${item.day}`} />)}
      {error ? <p>Some results could not be loaded.</p> : !results.length && <p>No plans matched. Try another word or pick a day.</p>}
    </Card>}
    {hidden.some(item => !removed.includes(item.id)) && <Card title="Things you took off">
      {hidden.filter(item => !removed.includes(item.id)).map(item => <Row key={item.id} title={item.title}
        time={`Taken off on ${writtenDate(item.day)}`} actions={<Control label="Put it back" name={`Put back ${item.title}`}
          disabled={pending !== null} onClick={() => void restore(item.id)} />} />)}
    </Card>}
    {message && <p role="status">{message}</p>}
    <Open href="/mci-user/calendar" label="Pick a day" />
  </>
}
