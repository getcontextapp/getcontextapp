'use client'

import { useEffect, useState } from 'react'
import { Control, Sheet } from '@/components/today/primitives'
import { stack } from '@/components/daily-loop/frame-style'

type SavedPhoto = { id: string; createdAt: string }
const endpoint = '/api/capture/photo'

export function SavedPhotos() {
  const [items, setItems] = useState<SavedPhoto[]>([])
  const [nextOffset, setNextOffset] = useState<number | null>(null)
  const [preview, setPreview] = useState<{ id: string; url: string } | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void fetch(endpoint, { signal: controller.signal, cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error()
      const result = await response.json()
      if (!controller.signal.aborted) { setItems(result.photos); setNextOffset(result.nextOffset) }
    }).catch(() => { if (!controller.signal.aborted) setMessage('Context could not load your photographs.') })
    return () => controller.abort()
  }, [])

  async function perform(action: 'open' | 'delete' | 'more', id?: string) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      const params: Record<string, string> = action === 'more' ? { offset: String(nextOffset) } : { id: id ?? '' }
      const response = await fetch(endpoint + '?' + new URLSearchParams(params), {
        method: action === 'delete' ? 'DELETE' : 'GET', cache: 'no-store',
      })
      if (!response.ok) throw new Error()
      if (action === 'delete') {
        setItems(current => current.filter(item => item.id !== id))
        setDeleting(null)
        setPreview(current => current?.id === id ? null : current)
        setMessage('Photograph deleted.')
      } else {
        const result = await response.json()
        if (action === 'open' && id) setPreview({ id, url: result.url })
        if (action === 'more') { setItems(current => [...current, ...result.photos]); setNextOffset(result.nextOffset) }
      }
    } catch {
      setMessage('Context could not complete that. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <div style={stack}>
    {!items.length && !message && <p>No saved photographs to show.</p>}
    {items.map((item, index) => <section key={item.id} aria-label={`Photograph ${index + 1}`} style={stack}>
      <p>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : `Photograph ${index + 1}`}</p>
      <Control label="Open photograph" disabled={busy} onClick={() => void perform('open', item.id)} />
      <Control label="Delete photograph" disabled={busy} onClick={() => setDeleting(item.id)} />
      {preview?.id === item.id && (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="Your photograph" src={preview.url} style={{ maxWidth: '100%', height: 'auto' }} onError={() => {
          setPreview(null)
          setMessage('This picture link expired. Open the photograph again.')
        }} />
      )}
    </section>)}
    {nextOffset !== null && <Control label="Load earlier photographs" disabled={busy} onClick={() => void perform('more')} />}
    {message && <p role="status">{message}</p>}
    {deleting && <Sheet open title="Delete this photograph?" description="Items you confirmed from it stay in Context."
      onCancel={() => { if (!busy) setDeleting(null) }}
      action={{ label: 'Delete photograph', disabled: busy, onClick: () => void perform('delete', deleting) }}>
      {message && <p role="alert">{message}</p>}
    </Sheet>}
  </div>
}
