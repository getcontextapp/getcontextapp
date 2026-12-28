'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { countPlanWords, PLAN_PRESERVATION_LIMIT, PLAN_PROCESSING_WORD_LIMIT } from '@/lib/natural-language-input'
import { Card, Control } from '@/components/today/primitives'
import { Open } from '@/components/participant/Navigation'
import { Frame } from './Frame'
import { field, inset, stack } from './frame-style'

import tokens from '../../../docs/handoff/design-tokens.json'

const { color, radius, target, nav, space } = tokens
const photoPath = '/mci-user/add/photo'
type Detector = new () => { detect: (bitmap: ImageBitmap) => Promise<{ rawValue: string }[]> }

export function PhotoCapture({ items, photo, text, onPhoto, onText, onCheck, pending }: {
  items: boolean; photo: File | null; text: string; onPhoto: (file: File) => void
  onText: (value: string) => void; onCheck: (value: string) => void; pending: boolean
}) {
  const router = useRouter()
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState('')
  const [reading, setReading] = useState(false)
  const [status, setStatus] = useState('')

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
    onText('')
    router.push(`${photoPath}/items`)
  }

  async function readPhoto() {
    if (!photo || reading) return
    const TextDetector = (window as Window & { TextDetector?: Detector }).TextDetector
    if (!TextDetector) {
      setStatus('This browser cannot read the photo. You can type the words below.')
      return
    }
    setReading(true)
    setStatus('')
    try {
      const bitmap = await createImageBitmap(photo)
      try {
        const lines = await new TextDetector().detect(bitmap)
        const extracted = lines.map(line => line.rawValue).join('\n')
        if (extracted) onText(extracted)
        else setStatus('Context could not read the words. You can type them below.')
      } finally {
        bitmap.close()
      }
    } catch {
      setStatus('Context could not read the photo. You can type the words below.')
    } finally {
      setReading(false)
    }
  }

  return <Frame title={items ? 'What Context read' : 'Take a photo'} back={items ? photoPath : '/mci-user/add'}>
    {items && photo ? <Card title="Check each line"><div style={inset}>
      {/* The image is a local browser object URL. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <img src={preview} alt="Your selected note" style={{ maxWidth: '100%', height: 'auto' }} />}
      <Control label={reading ? 'Reading…' : 'Read the photo'} disabled={reading || pending} onClick={() => void readPhoto()} />
      <label>Words to check<textarea style={field} rows={5} value={text} onChange={e => onText(e.target.value)} disabled={reading || pending} /></label>
      {status && <p role="status">{status}</p>}
      {countPlanWords(text) > PLAN_PROCESSING_WORD_LIMIT && <p>Check a shorter part of the note at a time.</p>}
      <Control label="Check these plans" variant="hero" disabled={reading || pending || !text.trim() || text.length > PLAN_PRESERVATION_LIMIT || countPlanWords(text) > PLAN_PROCESSING_WORD_LIMIT}
        onClick={() => onCheck(text)} />
      <Open href={photoPath} label="Take the photo again" />
    </div></Card> : <section aria-label="Photograph your note" style={stack}>
      <p>Choose a handwritten note, letter or appointment card. You can check the words before saving a plan.</p>
      <div style={{ ...inset, background: color.text.ink.value, borderRadius: radius.card, color: color.surface.page.value }}>
        <p style={{ display: 'grid', placeItems: 'center', minBlockSize: target.mic * 2,
          border: `${nav.borderWidth}px dashed ${color.line.control.value}`, padding: space.cardPadding, textAlign: 'center' }}>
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
    <p>The photo is available while you work through this draft. Context saves the plans you confirm.</p>
  </Frame>
}
