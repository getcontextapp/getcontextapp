'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, Control } from '@/components/today/primitives'
import { inset } from '@/components/daily-loop/frame-style'
import type { CalendarConnectionSummary } from '@/types'

export function CalendarConnection({ connection, enabled, timeZone }: {
  connection: CalendarConnectionSummary | null; enabled: boolean; timeZone: string
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [status, setStatus] = useState('')
  const busy = useRef(false)
  const connected = connection?.status === 'active'
  const synced = connection?.last_synced_at
  const syncedLabel = synced ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(new Date(synced)) : null

  async function act(action: 'google/start' | 'disconnect' | 'sync') {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setStatus('')
    try {
      const response = await fetch(`/api/calendar/${action}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      if (!response.ok) throw new Error()
      if (action === 'google/start') {
        const { url } = await response.json()
        window.location.assign(url)
      } else {
        setConfirm(false)
        setStatus(action === 'sync' ? 'Calendar checked.' : 'Calendar disconnected.')
        router.refresh()
      }
    } catch {
      setStatus('Context could not update the calendar connection. Please try again.')
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return <Card title="Google Calendar" description={connected ? connection.provider_account_email ?? 'Connected' : 'No calendar is connected.'}>
    <div style={inset}>
      {syncedLabel && <p>Last checked {syncedLabel}.</p>}
      <p>Context can read your linked calendar. Plans and marks you make in Context stay here.</p>
      {!enabled && <p>Calendar connection is not available for this account.</p>}
      {enabled && <Control label={connected ? 'Change Google account' : 'Connect Google Calendar'} disabled={pending}
        onClick={() => void act('google/start')} />}
      {connected && <>
        <Control label="Check for new events" disabled={pending} onClick={() => void act('sync')} />
        {confirm ? <>
          <p>Your Google calendar stays the same. Its events will stop showing in Context.</p>
          <Control label="Disconnect Google Calendar" disabled={pending} onClick={() => void act('disconnect')} />
          <Control label="Keep it connected" disabled={pending} onClick={() => setConfirm(false)} />
        </> : <Control label="Disconnect" disabled={pending} onClick={() => setConfirm(true)} />}
      </>}
      {status && <p role="status">{status}</p>}
    </div>
  </Card>
}
