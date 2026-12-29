import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'
import { participantIdForUser, releaseUsage, reserveUsage } from '@/lib/entitlements'

const MAX_AUDIO = 25_000_000

export async function POST(request: Request) {
  const db = await createServerClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in to use voice capture.' }, { status: 401 })
  const key = process.env.GROQ_API_KEY
  if (!key) return NextResponse.json({ error: 'Voice transcription is unavailable.' }, { status: 503 })

  const mime = request.headers.get('content-type')?.split(';')[0].trim()
  const extension = mime === 'audio/webm' ? 'webm' : mime === 'audio/mp4' ? 'm4a' : mime === 'audio/ogg' ? 'ogg' : null
  if (!mime || !extension || !request.body) return NextResponse.json({ error: 'Choose a supported audio recording.' }, { status: 415 })
  if (Number(request.headers.get('content-length')) > MAX_AUDIO) {
    return NextResponse.json({ error: 'This recording is too large.' }, { status: 413 })
  }

  let accountId: string
  let period: string | null
  try {
    accountId = await participantIdForUser(user.id)
    period = await reserveUsage(accountId, 'spoken')
    if (!period) {
      return NextResponse.json({ error: 'Your spoken entries limit has been reached.', limit: 'spoken' }, { status: 429 })
    }
  } catch {
    return NextResponse.json({ error: 'Context could not check your plan.' }, { status: 503 })
  }

  const boundary = 'context-' + crypto.randomUUID()
  const encoder = new TextEncoder()
  const reader = request.body.getReader()
  let size = 0
  const multipart = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(`--${boundary}\r\nContent-Disposition: form-data; name="model"\r\n\r\nwhisper-large-v3-turbo\r\n--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="capture.${extension}"\r\nContent-Type: ${mime}\r\n\r\n`))
    },
    async pull(controller) {
      const next = await reader.read()
      if (next.done) {
        controller.enqueue(encoder.encode(`\r\n--${boundary}--\r\n`))
        controller.close()
        return
      }
      size += next.value.byteLength
      if (size > MAX_AUDIO) {
        controller.error(new Error('Audio limit exceeded'))
        await reader.cancel()
        return
      }
      controller.enqueue(next.value)
    },
    cancel() { return reader.cancel() },
  })

  try {
    const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': `multipart/form-data; boundary=${boundary}` },
      body: multipart, duplex: 'half', signal: AbortSignal.any([request.signal, AbortSignal.timeout(45_000)]),
    } as RequestInit & { duplex: 'half' })
    if (!response.ok) throw new Error()
    const result: { text?: unknown } = await response.json()
    const text = typeof result.text === 'string' ? result.text.trim() : ''
    if (!text) {
      await releaseUsage(accountId, 'spoken', period)
      return NextResponse.json({ error: 'Context could not hear that clearly' }, { status: 422 })
    }
    return NextResponse.json({ text }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    await releaseUsage(accountId, 'spoken', period)
    return NextResponse.json({ error: size > MAX_AUDIO ? 'This recording is too large.' : 'Context could not hear that clearly' },
      { status: size > MAX_AUDIO ? 413 : 502 })
  }
}
