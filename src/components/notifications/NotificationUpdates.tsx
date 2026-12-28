'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActionPair, Card, Control, Sheet, Toggle } from '@/components/today/primitives'
import { detailRow, inset, stack } from '@/components/daily-loop/frame-style'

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

function formatNotificationTime(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(value))
}

export default function NotificationUpdates({ preferencesOnly = false }: { preferencesOnly?: boolean } = {}) {
  const [loadFailed, setLoadFailed] = useState(false)
  const [state, setState] = useState<NotificationState | null>(null)
  const [open, setOpen] = useState(false)
  const [working, setWorking] = useState(false)
  const [message, setMessage] = useState('')
  const [supported, setSupported] = useState(true)
  const [iosNeedsInstall, setIosNeedsInstall] = useState(false)
  const [deviceSubscribed, setDeviceSubscribed] = useState(false)

  const load = useCallback(async () => {
    setLoadFailed(false)
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store' })
      if (!response.ok) throw new Error()
      const result = await response.json() as NotificationState
      setState(result)
    } catch {
      setLoadFailed(true)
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
  if (preferencesOnly && loadFailed && !state) return <div style={stack}>
    <p role="alert">Context could not load your notification settings.</p>
    <Control label="Try again" onClick={() => void load()} />
  </div>
  if (!state?.eligible) return preferencesOnly ? <p role="status">
    {state ? 'App notification setup is not available for this account.' : 'Checking notification settings…'}
  </p> : null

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
      if (subscription) {
        const response = await fetch('/api/notifications/subscription', {
          method: 'DELETE', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        })
        if (!response.ok) throw new Error()
        await subscription.unsubscribe()
      }
      setMessage('Notifications are off on this device.')
      setDeviceSubscribed(false)
      await load()
    } catch {
      setMessage('Context could not turn off notifications on this device. Please try again.')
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

  const enabled = deviceSubscribed
  const canEnable = supported && state.configured && !iosNeedsInstall
  const deviceHelp = !supported ? 'This browser does not support app notifications.'
    : iosNeedsInstall ? 'On iPhone, use Share and Add to Home Screen. Open Context from that icon to set up reminders.'
    : !state.configured ? 'App notification setup is not available right now.' : null

  if (preferencesOnly) return <div style={stack}>
    <ActionPair primary={{ label: 'Not for now', onClick: () => window.location.assign('/mci-user/settings') }}
      secondary={{ label: 'Yes, remind me', variant: 'primary',
        disabled: working || !canEnable, onClick: () => void enablePush() }} />
    {deviceHelp && <p>{deviceHelp}</p>}
    <section aria-label="What a reminder cannot do" style={detailRow}>
      <h2>What a reminder cannot do</h2>
      <p>If your phone is on silent, a reminder is silent too. So is a text message.</p>
      <p>For medicines, set an alarm on your phone as well. Context is not a medical alarm.</p>
    </section>
    {state.hasSmsNumber
      ? <Control label={state.preferences?.sms_enabled ? 'Turn off text messages' : 'Also send me text messages'}
          disabled={working} onClick={() => void setDeliveryPreference({ smsEnabled: !state.preferences?.sms_enabled })} wrap />
      : <p>Add a mobile number in Settings to receive text messages.</p>}
    {enabled && <Control label="Turn off on this device" disabled={working} onClick={() => void disablePush()} />}
    {message && <p role="status">{message}</p>}
    <p>You can change your reminder settings later.</p>
  </div>

  return <>
    <Control label="Updates" name={unread ? 'Open updates, new update available' : 'Open updates'} onClick={() => void openUpdates()} />
    {open && <Sheet open title="Updates" description="Notifications and reminder settings." onCancel={() => setOpen(false)}
      action={{ label: 'Done', onClick: () => setOpen(false) }}>
      <div style={stack}>
        <Card title="Notifications on this device" description="Reminders can appear when Context is closed.">
          <div style={inset}>
            {deviceHelp && <p>{deviceHelp}</p>}
            <Control label={working ? 'Please wait…' : enabled ? 'Turn off on this device' : 'Enable notifications'}
              disabled={working || !canEnable} onClick={() => void (enabled ? disablePush() : enablePush())} wrap />
            {enabled && <>
              <Control label="Send me a test notification" disabled={working} onClick={() => void sendTest()} wrap />
              <Toggle label="Show details on the lock screen" description="Leave this off for more privacy."
                checked={Boolean(state.preferences?.detailed_content)} onChange={value => void setDetailedContent(value)} />
            </>}
            {message && <p role="status">{message}</p>}
          </div>
        </Card>
        <Card title="Reminder delivery"><div style={inset}>
          {(state.subscriptionCount ?? 0) > 0
            ? <Toggle label="App notifications" description="Receive reminders on enabled devices."
                checked={Boolean(state.preferences?.push_enabled)} disabled={working}
                onChange={value => void setDeliveryPreference({ pushEnabled: value })} />
            : <p>Enable notifications on a device first.</p>}
          {state.hasSmsNumber
            ? <Toggle label="Text messages" description="Receive reminders by text." checked={Boolean(state.preferences?.sms_enabled)}
                disabled={working} onChange={value => void setDeliveryPreference({ smsEnabled: value })} />
            : <p>Add a mobile number in reminder settings to use text messages.</p>}
          <Toggle label="Exact-time reminders" description="For plans with a specific time."
            checked={state.preferences?.categories?.due !== false} disabled={working}
            onChange={value => void setDeliveryPreference({ dueEnabled: value })} />
          {state.profileRole === 'mci_user' && <Toggle label="Personalized check-ins" description="A reminder about one next step."
            checked={state.preferences?.categories?.reentry !== false} disabled={working}
            onChange={value => void setDeliveryPreference({ reentryEnabled: value })} />}
        </div></Card>
        <Card title="Recent updates"><div style={inset}>
          {!events.length && <p>No recent updates.</p>}
          {events.map(event => <article key={event.id} style={detailRow}>
            <p>{categoryLabel(event.category)} · <time dateTime={event.sent_at ?? event.created_at}>{formatNotificationTime(event.sent_at ?? event.created_at)}</time></p>
            <strong>{event.title}</strong><p>{event.body}</p>
          </article>)}
        </div></Card>
      </div>
    </Sheet>}
  </>
}
