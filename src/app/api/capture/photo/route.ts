import { NextResponse } from 'next/server'
import { createServerClient, createServiceClient } from '@/lib/supabase-server'
import { extractPhotoItems } from '@/lib/anthropic'
import { readPhotoItems } from '@/lib/photo-items'
import { participantIdForUser, releaseUsage, reserveUsage } from '@/lib/entitlements'

const bucket = 'capture-photos'
const maxBytes = 2_500_000

export async function POST(request: Request) {
  const db = await createServerClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in to keep a photo.' }, { status: 401 })
  if (Number(request.headers.get('content-length')) > 3_400_000) {
    return NextResponse.json({ error: 'This photo is too large.' }, { status: 413 })
  }

  const input = await request.json().catch(() => null)
  const image = input?.image
  const id = input?.id
  if (typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
    || typeof image !== 'string' || image.length > 3_340_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    return NextResponse.json({ error: 'Choose a JPEG photo.' }, { status: 400 })
  }
  const data = Buffer.from(image, 'base64')
  if (data.length > maxBytes || data[0] !== 255 || data[1] !== 216 || data[2] !== 255) {
    return NextResponse.json({ error: 'Choose a smaller JPEG photo.' }, { status: 400 })
  }

  const path = `${user.id}/${id}.jpg`
  const photos = db.storage.from(bucket)
  const { error } = await photos.upload(path, data, { contentType: 'image/jpeg', cacheControl: '0', upsert: false })
  if (error) {
    const existing = await createServiceClient().storage.from(bucket).download(path)
    if (existing.error) return NextResponse.json({ error: 'Context could not keep your photo. Try again.' }, { status: 503 })
    if (!data.equals(Buffer.from(await existing.data.arrayBuffer()))) {
      return NextResponse.json({ error: 'Context kept a different photo. Choose the photo again.' }, { status: 409 })
    }
  }
  const headers = { 'Cache-Control': 'no-store' }
  if (input.keepOnly === true) return NextResponse.json({ id, items: [] }, { headers })
  let accountId: string
  let period: string | null
  try {
    accountId = await participantIdForUser(user.id)
    period = await reserveUsage(accountId, 'photos')
    if (!period) {
      return NextResponse.json({ error: 'Your photograph limit has been reached.', limit: 'photos', kept: true }, { status: 429 })
    }
  } catch {
    return NextResponse.json({ error: 'Context could not check your plan.' }, { status: 503 })
  }
  try {
    return NextResponse.json({ id, items: readPhotoItems(await extractPhotoItems(image)) }, { headers })
  } catch {
    await releaseUsage(accountId, 'photos', period)
    return NextResponse.json({ id, items: [], extractionFailed: true }, { headers })
  }
}

export async function GET(request: Request) {
  const db = await createServerClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in to see your photos.' }, { status: 401 })
  const photos = db.storage.from(bucket)
  const id = new URL(request.url).searchParams.get('id')
  if (id === null) {
    const offset = Math.max(0, Math.min(10_000, Math.floor(Number(new URL(request.url).searchParams.get('offset')) || 0)))
    const { data, error } = await photos.list(user.id, { limit: 30, offset, sortBy: { column: 'created_at', order: 'desc' } })
    if (error) return NextResponse.json({ error: 'Context could not load your photos.' }, { status: 503 })
    return NextResponse.json({ photos: data.map(item => ({ id: item.name.replace(/\.jpg$/, ''), createdAt: item.created_at })),
      nextOffset: data.length === 30 ? offset + 30 : null }, { headers: { 'Cache-Control': 'no-store' } })
  }
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'Choose a photo.' }, { status: 400 })
  }
  const { data, error } = await createServiceClient().storage.from(bucket).createSignedUrl(`${user.id}/${id}.jpg`, 60)
  if (error) return NextResponse.json({ error: 'Context could not open this photo.' }, { status: 404 })
  return NextResponse.json({ url: data.signedUrl }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function DELETE(request: Request) {
  const db = await createServerClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in to delete a photo.' }, { status: 401 })
  const id = new URL(request.url).searchParams.get('id')
  if (!id || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'Choose a photo.' }, { status: 400 })
  }
  const { error } = await db.storage.from(bucket).remove([`${user.id}/${id}.jpg`])
  if (error) return NextResponse.json({ error: 'Context could not delete this photo.' }, { status: 503 })
  return new Response(null, { status: 204 })
}
