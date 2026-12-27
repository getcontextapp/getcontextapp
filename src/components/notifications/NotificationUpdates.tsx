'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, Control, Sheet, Toggle } from '@/components/today/primitives'
import { inset, stack } from '@/components/daily-loop/frame-style'

type NotificationEvent = {
  id: string
  category: string
  title: string
  body: string
  url: string
  sent_at: string | null
  read_at: string | null
  created_at: string
}

type NotificationState = {
  eligible: boolean
  configured?: boolean
  publicKey?: string
  subscriptionCount?: number
  hasSmsNumber?: boolean
  profileRole?: 'mci_user' | 'care_partner'
  preferences?: {
    push_enabled: boolean
    sms_enabled: boolean
    detailed_content: boolean
    categories?: Record<string, boolean>
  }
  events?: NotificationEvent[]
}

function applicationServerKey(value: string) {
  const padding = '='.repeat((4 - value.length % 4) % 4)
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  return Uint8Array.from([...raw].map(character => character.charCodeAt(0)))
}

function isIosDevice() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
}

function isStandaloneApp() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
}

function categoryLabel(category: string) {
  const labels: Record<string, string> = {
    test: 'Test', morning: 'Morning', due: 'Reminder', reentry: 'Check-in',
    summary: 'Summary', calendar: 'Coming up', care_partner: 'Household', admin: 'Admin',
  }
  return labels[category] ?? 'Update'
}

function formatNotificationTime(value: string, timeZone?: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone,
  }).format(new Date(value))
}

export default function NotificationUpdates({ timeZone }: { timeZone?: string } = {}) {
  const [state, setState] = useState<NotificationState | null>(null)
  const [open, setOpen] = useState(false)
  const [working, setWorking] = useState(false)
  const [message, setMessage] = useState('')
  const [supported, setSupported] = useState(true)
  const [iosNeedsInstall, setIosNeedsInstall] = useState(false)
  const [deviceSubscribed, setDeviceSubscribed] = useState(false)

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store' })
      if (!response.ok) return
      const result = await response.json() as NotificationState
      setState(result)
    } catch {
      // Notification setup must never block the primary Context experience.
    }
  }, [])

  useEffect(() => {
    const nextSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
    const nextIosNeedsInstall = isIosDevice() && !isStandaloneApp()
    queueMicrotask(() => {
      setSupported(nextSupported)
      setIosNeedsInstall(nextIosNeedsInstall)
    })
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.getRegistration('/sw.js')
        .then(registration => registration?.pushManager.getSubscription())
        .then(subscription => setDeviceSubscribed(Boolean(subscription)))
    }
    queueMicrotask(() => void load())
  }, [load])

  const events = useMemo(() => state?.events ?? [], [state?.events])
  const unread = events.some(event => !event.read_at)
  if (!state?.eligible) return null

  async function openUpdates() {
    setOpen(true)
    if (!unread) return
    setState(current => current ? {
      ...current,
      events: current.events?.map(event => ({ ...event, read_at: event.read_at ?? new Date().toISOString() })),
    } : current)
    await fetch('/api/notifications', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_all_read' }),
    })
  }

  async function enablePush() {
    const publicKey = state?.publicKey
    if (!supported || !publicKey || iosNeedsInstall) return
    setWorking(true)
    setMessage('')
    try {
      const registration = await navigator.serviceWorker.register('/sw.js')
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') throw new Error('Notifications were not allowed on this device.')
      const existing = await registration.pushManager.getSubscription()
      const subscription = existing ?? await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey(publicKey),
      })
      const response = await fetch('/api/notifications/subscription', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription.toJSON()),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not enable notifications.')
      setMessage('Notifications are enabled on this device.')
      setDeviceSubscribed(true)
      await load()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not enable notifications.')
    } finally {
      setWorking(false)
    }
  }

  async function disablePush() {
    setWorking(true)
    setMessage('')
    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw.js')
      const subscription = await registration?.pushManager.getSubscription()
      await fetch('/api/notifications/subscription', {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: subscription?.endpoint }),
      })
      await subscription?.unsubscribe()
      setMessage('Notifications are off on this device.')
      setDeviceSubscribed(false)
      await load()
    } finally {
      setWorking(false)
    }
  }

  async function sendTest() {
    setWorking(true)
    setMessage('')
    try {
      const response = await fetch('/api/notifications/test', { method: 'POST' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not send the test.')
      setMessage('Test sent. It may take a few seconds to arrive.')
      await load()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not send the test.')
    } finally {
      setWorking(false)
    }
  }

  async function setDetailedContent(enabled: boolean) {
    const response = await fetch('/api/notifications', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ detailedContent: enabled }),
    })
    if (response.ok) await load()
  }

  async function setDeliveryPreference(patch: { pushEnabled?: boolean; smsEnabled?: boolean; dueEnabled?: boolean; reentryEnabled?: boolean }) {
    setWorking(true)
    setMessage('')
    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not update notification settings.')
      setMessage('Your reminder settings are updated.')
      await load()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update notification settings.')
    } finally {
      setWorking(false)
    }
  }

  const close = () => setOpen(false)
  const prefs = state.preferences

  return <>
    <Control label={unread ? 'New updates' : 'Updates'} name={unread ? 'Open updates, new update available' : 'Open updates'} onClick={() => void openUpdates()} />
    {open && <Sheet open title="Updates" description="Recent updates and how reminders reach you."
      onCancel={close} cancelLabel="Back to Today">
      <div style={stack}>
        <Card title="Notifications on this device"><div style={inset}>
          {!state.configured && <p>Push delivery is being prepared for this pilot.</p>}
          {!supported && <p>This browser does not support app notifications.</p>}
          {iosNeedsInstall && <p>On iPhone, use Share → Add to Home Screen. Open Context from its icon, then return here.</p>}
          <Control label={deviceSubscribed ? 'Turn off on this device' : 'Enable notifications'} wrap
            disabled={working || !supported || iosNeedsInstall || (!deviceSubscribed && !state.configured)}
            onClick={() => void (deviceSubscribed ? disablePush() : enablePush())} />
          {deviceSubscribed && <Control label="Send a test notification" disabled={working} onClick={() => void sendTest()} />}
          {prefs && <Toggle label="Show details" description="Show the plan title on your lock screen. Anyone holding your phone may see it." checked={prefs.detailed_content}
            disabled={working} onChange={enabled => void setDetailedContent(enabled)} />}
        </div></Card>
        {prefs && <Card title="Reminder delivery"><div style={inset}>
          <Toggle label="App notifications" description="Send reminders to devices you have set up." checked={prefs.push_enabled}
            disabled={working || !state.subscriptionCount} onChange={enabled => void setDeliveryPreference({ pushEnabled: enabled })} />
          <Toggle label="Text messages" description={state.hasSmsNumber ? 'Send text reminders to your saved number.' : 'Add a mobile number in Settings first.'}
            checked={prefs.sms_enabled} disabled={working || !state.hasSmsNumber} onChange={enabled => void setDeliveryPreference({ smsEnabled: enabled })} />
          <Toggle label="Reminders for timed plans" description="Send reminders for plans with a specific time."
            checked={prefs.categories?.due !== false} disabled={working} onChange={enabled => void setDeliveryPreference({ dueEnabled: enabled })} />
          {state.profileRole === 'mci_user' && <Toggle label="Check-ins" description="Offer a next step when you might need it."
            checked={prefs.categories?.reentry !== false} disabled={working} onChange={enabled => void setDeliveryPreference({ reentryEnabled: enabled })} />}
        </div></Card>}
        {message && <p role="status">{message}</p>}
        <Card title="Recent updates"><div style={inset}>
          {events.length ? events.map(event => <article key={event.id} style={stack}>
            <p>{categoryLabel(event.category)} · <time dateTime={event.sent_at ?? event.created_at}>
              {formatNotificationTime(event.sent_at ?? event.created_at, timeZone)}</time></p>
            <strong>{event.title}</strong>
            <p>{event.body}</p>
          </article>) : <p>No recent updates.</p>}
        </div></Card>
      </div>
    </Sheet>}
  </>
}
