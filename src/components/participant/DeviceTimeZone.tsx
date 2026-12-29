'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { deviceTimeZoneCookie, validTimeZone } from '@/lib/device-time-zone'

const TimeZoneContext = createContext<string | undefined>(undefined)
const writes = new Map<string, Promise<void>>()
const desiredZones = new Map<string, string>()
const savedZones = new Map<string, string>()

function persistTimeZone(userId: string, zone: string) {
  const key = `context-timezone-sync:${userId}`
  desiredZones.set(key, zone)
  if (writes.has(key)) return
  const request = writeTimeZone(key, userId, zone).finally(() => {
    writes.delete(key)
    const next = desiredZones.get(key)
    if (next && next !== zone) persistTimeZone(userId, next)
  })
  writes.set(key, request)
}

async function writeTimeZone(key: string, userId: string, zone: string) {
  if (savedZones.get(key) === zone) return

  // A short pending entry covers a full-page navigation while keepalive finishes.
  const pending = `${zone}:${Date.now() + 30_000}`
  try {
    const entry = sessionStorage.getItem(key)
    if (entry === zone || (entry?.startsWith(`${zone}:`) && Number(entry.split(':')[1]) > Date.now())) return
    sessionStorage.setItem(key, pending)
  } catch {}

  let saved = false
  try {
    const response = await fetch('/api/profile/timezone', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ timezone: zone, userId }),
      keepalive: true,
    })
    saved = response.status === 204
  } catch {
    // A failed write can be retried when the participant returns online.
  } finally {
    if (saved) savedZones.set(key, zone)
    try {
      if (sessionStorage.getItem(key) === pending) {
        if (saved) sessionStorage.setItem(key, zone)
        else sessionStorage.removeItem(key)
      }
    } catch {}
  }
}

export function useDeviceTimeZone(fallback: string) {
  return useContext(TimeZoneContext) ?? fallback
}

export function DeviceTimeZone({ children, userId }: { children: ReactNode; userId?: string }) {
  const router = useRouter()
  const [zone, setZone] = useState<string>()

  useEffect(() => {
    function sync() {
      const current = validTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone)
      if (!current) return
      setZone(current)
      const cookie = `${deviceTimeZoneCookie}=${encodeURIComponent(current)}`
      if (!document.cookie.split('; ').includes(cookie)) {
        document.cookie = `${cookie}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
        router.refresh()
      }
      if (userId) void persistTimeZone(userId, current)
    }

    const initial = window.setTimeout(sync, 0)
    const onVisible = () => { if (document.visibilityState === 'visible') sync() }
    window.addEventListener('online', sync)
    window.addEventListener('pageshow', sync)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(initial)
      window.removeEventListener('online', sync)
      window.removeEventListener('pageshow', sync)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [router, userId])

  return <TimeZoneContext.Provider value={zone}>{children}</TimeZoneContext.Provider>
}
