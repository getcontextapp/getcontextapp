'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import type { CalendarEvent } from '@/types'

type TaskAction = 'confirm' | 'not_now' | 'reopen' | 'in_progress' | 'stop_in_progress'
type AppointmentMark = 'attended' | 'did_not_attend' | null
type Change = { id: string; revision: string | null } & (
  { kind: 'task'; action: TaskAction } | { kind: 'appointment'; mark: AppointmentMark }
)
type Entry = Change & { key: string }
const storageEvent = 'context:pending-marks'
const activeSends = new Set<string>()

function subscribeOnline(notify: () => void) {
  window.addEventListener('online', notify)
  window.addEventListener('offline', notify)
  return () => {
    window.removeEventListener('online', notify)
    window.removeEventListener('offline', notify)
  }
}

function subscribeQueue(notify: () => void) {
  window.addEventListener(storageEvent, notify)
  window.addEventListener('storage', notify)
  return () => {
    window.removeEventListener(storageEvent, notify)
    window.removeEventListener('storage', notify)
  }
}

function read(key: string): string {
  try { return localStorage.getItem(key) ?? '[]' } catch { return '[]' }
}

function entries(raw: string): Entry[] {
  try {
    const items: unknown = JSON.parse(raw)
    return Array.isArray(items) ? items.filter(item => item && typeof item.key === 'string' && typeof item.id === 'string') : []
  } catch { return [] }
}

function write(key: string, pending: Entry[]) {
  if (pending.length) localStorage.setItem(key, JSON.stringify(pending))
  else localStorage.removeItem(key)
  window.dispatchEvent(new Event(storageEvent))
}

export function useOfflineMarks(profileId: string, refresh: () => void, updateCalendar: (events: CalendarEvent[]) => void) {
  const storageKey = `context:pending-marks:${profileId}`
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true)
  const raw = useSyncExternalStore(subscribeQueue, () => read(storageKey), () => '[]')
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  function queue(change: Change) {
    try {
      const current = entries(read(storageKey))
      if (current.some(item => item.kind === change.kind && item.id === change.id)) return true
      write(storageKey, [...current, { ...change, key: crypto.randomUUID() }])
      setError('')
      return true
    } catch {
      setError('This browser could not keep your change. Please try again when you are online.')
      return false
    }
  }

  const hasPending = raw !== '[]'
  useEffect(() => {
    if (!online || !hasPending || activeSends.has(storageKey)) return
    let released = false
    const flush = async () => {
      activeSends.add(storageKey)
      try {
        while (navigator.onLine && !released) {
          const next = entries(read(storageKey))[0]
          if (!next) break
          const change = next.kind === 'task' ? { kind: next.kind, id: next.id, action: next.action }
            : { kind: next.kind, id: next.id, mark: next.mark }
          const response = await fetch('/mci-user/offline/send', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
            body: JSON.stringify({ ...change, profileId, revision: next.revision }),
          })
          if (response.status === 409) {
            if (!released) setError('This item changed after you opened it. Cancel the waiting change and check the updated day.')
            if (!released) refresh()
            return
          }
          if (!response.ok) throw new Error()
          if (next.kind === 'appointment') {
            const result = await response.json().catch(() => null)
            if (Array.isArray(result?.calendar?.events) && !released) updateCalendar(result.calendar.events)
          }
          write(storageKey, entries(read(storageKey)).filter(item => item.key !== next.key))
        }
        if (!released) { setError(''); refresh() }
      } catch {
        if (!released) setError('Context could not send a change. It is still waiting.')
      } finally {
        activeSends.delete(storageKey)
      }
    }
    // Pair the tab guard with an origin-wide lock when the browser provides one.
    if ('locks' in navigator) {
      void navigator.locks.request(storageKey, () => released ? undefined : flush()).catch(() => {
        if (!released) setError('Context could not send a change. It is still waiting.')
      })
    } else void flush()
    return () => { released = true }
  }, [online, profileId, hasPending, refresh, retry, storageKey, updateCalendar])

  return {
    online, pending: entries(raw), error, queue,
    retry: () => setRetry(value => value + 1),
    cancel: (entry: Entry) => {
      if (online && !error) return
      try { write(storageKey, entries(read(storageKey)).filter(item => item.key !== entry.key)) }
      catch { setError('This browser could not remove the waiting change.') }
    },
  }
}
