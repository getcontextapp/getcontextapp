'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { type PhotoItem } from '@/lib/photo-items'
import { Card, Control } from '@/components/today/primitives'
import { Open } from '@/components/participant/Navigation'
import { Frame } from './Frame'
import { field, inset, stack } from './frame-style'

import tokens from '../../../docs/handoff/design-tokens.json'

const { color, radius, target, nav, space } = tokens
const photoPath = '/mci-user/add/photo'
const photoEndpoint = '/api/capture/photo'

async function preparePhoto(file: File) {
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1568 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error()
    context.fillStyle = color.surface.page.value
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]
  } finally {
    bitmap.close()
  }
}

export function PhotoCapture({ items, photo, onPhoto, onCheck, pending }: {
  items: boolean; photo: File | null; onPhoto: (file: File) => void
  onCheck: (items: PhotoItem[]) => void; pending: boolean
}) {
  const router = useRouter()
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const id = useRef<string | null>(null)
  const active = useRef(false)
  const [preview, setPreview] = useState('')
  const [reading, setReading] = useState(false)
  const [status, setStatus] = useState('')
  const [kept, setKept] = useState(false)
  const [candidates, setCandidates] = useState<(PhotoItem & { selected: boolean })[]>([])

  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    let current = true
    queueMicrotask(() => { if (current) setPreview(url) })
    return () => { current = false; URL.revokeObjectURL(url) }
  }, [photo])

  function choose(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) { setStatus('Choose a photo or image.'); return }
    onPhoto(file)
    router.push(`${photoPath}/items`)
  }

  async function readPhoto(keepOnly: boolean) {
    if (!photo || active.current) return
    if (keepOnly && kept) { router.push('/mci-user/settings/photos'); return }
    active.current = true
    setReading(true)
    setStatus('')
    try {
      id.current ??= crypto.randomUUID()
      const response = await fetch(photoEndpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: await preparePhoto(photo), id: id.current, keepOnly }),
      })
      const result = await response.json()
      if (response.status === 429 && result.limit === 'photos') {
        router.push(result.kept ? '/mci-user/limit/photos?kept=1' : '/mci-user/limit/photos')
        return
      }
      if (response.status === 409) id.current = null
      if (!response.ok) throw new Error(result.error || 'Context could not keep the photo.')
      setKept(true)
      if (keepOnly) { router.push('/mci-user/settings/photos'); return }
      const found: PhotoItem[] = result.items ?? []
      setCandidates(found.map(item => ({ ...item, selected: true })))
      if (!found.length) setStatus('Context could not read the words. Your photo is saved.')
    } catch (error) {
      setStatus(error instanceof Error && error.message ? error.message : 'Context could not keep the photo. Try again.')
    } finally {
      setReading(false)
      active.current = false
    }
  }

  function edit(index: number, patch: Partial<PhotoItem & { selected: boolean }>) {
    setCandidates(current => current.map((item, itemIndex) => index === itemIndex ? { ...item, ...patch } : item))
  }

  const selected = candidates.filter(item => item.selected && item.title.trim())
  return <Frame title={items ? 'What Context read' : 'Take a photo'} back={items ? photoPath : '/mci-user/add'}>
    {items && photo ? <Card title="Check each line"><div style={inset}>
      {/* The image is a local browser object URL. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <img src={preview} alt="Your selected note" style={{ maxWidth: '100%', height: 'auto' }} />}
      <p>The photo is kept either way.</p>
      {!candidates.length && <Control label={reading ? 'Reading…' : 'Read the photo'} disabled={reading || pending}
        onClick={() => void readPhoto(false)} />}
      {candidates.map((item, index) => <fieldset key={index} style={stack}>
        <legend>{item.kind === 'medicine' ? 'Medicine' : item.kind === 'appointment' ? 'Appointment' : item.kind === 'note' ? 'Note' : 'Task'} {index + 1}</legend>
        <label style={{ display: 'flex', alignItems: 'center', gap: space.gap.default, minHeight: target.standard }}>
          <input type="checkbox" checked={item.selected} onChange={e => edit(index, { selected: e.target.checked })} /> Keep this item
        </label>
        <label>What it says <input value={item.title} style={field} maxLength={160}
          onChange={e => edit(index, { title: e.target.value })} /></label>
        <label>Day <input type="date" value={item.date ?? ''} style={field} onChange={e => edit(index, { date: e.target.value || null })} /></label>
        <label>Time <input type="time" value={item.time ?? ''} style={field} onChange={e => edit(index, { time: e.target.value || null })} /></label>
      </fieldset>)}
      {status && <p role="status">{status}</p>}
      {candidates.length > 0 && <Control label="Check selected items" variant="hero" disabled={reading || pending || !selected.length}
        onClick={() => onCheck(selected)} />}
      <Control label="Keep the photo only" disabled={reading || pending} onClick={() => void readPhoto(true)} />
      <Open href={photoPath} label="Take the photo again" />
    </div></Card> : <section aria-label="Photograph your note" style={stack}>
      <p>Choose a handwritten note, letter or appointment card. You can check the words before saving a plan.</p>
      <div style={{ ...inset, background: color.text.ink.value, borderRadius: radius.card, color: color.surface.page.value }}>
        <p style={{ display: 'grid', placeItems: 'center', minBlockSize: target.mic * 2,
          border: `${nav.borderWidth}px dashed ${color.line.border.value}`, padding: space.cardPadding, textAlign: 'center' }}>
          Put the whole note inside the frame when the camera opens.
        </p>
      </div>
      <input ref={camera} hidden type="file" accept="image/*" capture="environment" onChange={e => choose(e.target.files?.[0])} />
      <input ref={gallery} hidden type="file" accept="image/*" onChange={e => choose(e.target.files?.[0])} />
      <Control label="Take the photo" variant="hero" onClick={() => camera.current?.click()} />
      <Control label="Choose one I already have" onClick={() => gallery.current?.click()} wrap />
      <Open href="/mci-user/add" label="Type it instead" />
      {status && <p role="status">{status}</p>}
    </section>}
    <p>Context keeps the photograph separately. It saves the items only after you confirm them.</p>
  </Frame>
}
