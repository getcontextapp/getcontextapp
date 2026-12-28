'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { normalizePhone } from '@/lib/sms'
import { Control, SwitchControl } from '@/components/today/primitives'
import { field, stack } from '@/components/daily-loop/frame-style'
import type { Profile } from '@/types'

export type Setting = 'summary' | 'follow-up' | 'mobile' | 'name' | 'calendar-access'

export function EditPreference({ profile, setting, carePartner }: {
  profile: Pick<Profile, 'id' | 'display_name' | 'daily_summary_time' | 'reminder_gap_minutes' | 'phone_e164' | 'care_partner_calendar_management'>
  setting: Setting
  carePartner?: string
}) {
  const values = {
    summary: profile.daily_summary_time?.slice(0, 5) ?? '', 'follow-up': String(profile.reminder_gap_minutes),
    mobile: profile.phone_e164 ?? '', name: profile.display_name,
    'calendar-access': String(Boolean(profile.care_partner_calendar_management)),
  }
  const [value, setValue] = useState(values[setting])
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const [consent, setConsent] = useState(Boolean(profile.phone_e164))

  async function save() {
    if (pending) return
    const phone = setting === 'mobile' && value.trim() ? normalizePhone(value) : null
    if (setting === 'mobile' && value.trim() && (!phone || !/^\+[1-9]\d{6,14}$/.test(phone) || !consent)) {
      setNotice('Enter a valid mobile number and agree to receive text messages.')
      return
    }
    const updates = {
      summary: { daily_summary_time: value }, 'follow-up': { reminder_gap_minutes: Number(value) },
      mobile: { phone_e164: phone }, name: { display_name: value.trim() },
      'calendar-access': { care_partner_calendar_management: value === 'true' },
    }
    setPending(true)
    setNotice('')
    try {
      const { error } = await createClient().from('profiles').update(updates[setting]).eq('id', profile.id)
      if (error) throw error
      setNotice('Settings saved.')
    } catch {
      setNotice('Context could not save this setting. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return <form style={stack} onSubmit={event => { event.preventDefault(); void save() }}>
    {setting === 'calendar-access' ? <>
      <p>When this is on, {carePartner} can change Context tasks and manage the Google Calendar connection.</p>
      <div><SwitchControl label={`Let ${carePartner} manage my calendar`} checked={value === 'true'}
        disabled={pending} onChange={checked => setValue(String(checked))} /></div>
    </> : setting === 'follow-up' ? <label>Time between follow-up reminders
      <select style={field} value={value} disabled={pending} onChange={event => setValue(event.target.value)}>
        {[...new Set([30, 60, 90, 120, 180, 240, Number(value)])].sort((a, b) => a - b)
          .map(minutes => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
      </select>
    </label> : <label>{setting === 'summary' ? 'Daily summary time' : setting === 'mobile' ? 'Mobile number' : 'Your name'}
      <input style={field} type={setting === 'summary' ? 'time' : setting === 'mobile' ? 'tel' : 'text'}
        value={value} required={setting !== 'mobile'} maxLength={setting === 'name' ? 60 : undefined}
        disabled={pending} onChange={event => setValue(event.target.value)} />
    </label>}
    {setting === 'mobile' && <label><input type="checkbox" checked={consent}
      onChange={event => setConsent(event.target.checked)} /> I agree to receive Context text messages. Message frequency varies.
      Message and data rates may apply. Reply HELP for help or STOP to opt out.</label>}
    <Control label={pending ? 'Saving…' : 'Save'} type="submit" variant="hero" disabled={pending || (setting === 'name' && !value.trim())} />
    {notice && <p role="status">{notice}</p>}
  </form>
}

export function TextMessageSwitch({ hasPhone }: { hasPhone: boolean }) {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [working, setWorking] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!hasPhone) return
    const controller = new AbortController()
    void fetch('/api/notifications', { cache: 'no-store', signal: controller.signal }).then(async response => {
      const result = await response.json()
      if (!response.ok || !result.eligible || typeof result.preferences?.sms_enabled !== 'boolean') throw new Error()
      setEnabled(result.preferences.sms_enabled)
    }).catch(() => { if (!controller.signal.aborted) setMessage('Text settings unavailable.') })
    return () => controller.abort()
  }, [hasPhone])

  async function change(value: boolean) {
    setWorking(true)
    setMessage('')
    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ smsEnabled: value }),
      })
      const result = await response.json()
      if (!response.ok || typeof result.preferences?.sms_enabled !== 'boolean') throw new Error()
      setEnabled(result.preferences.sms_enabled)
    } catch {
      setMessage('Could not save. Try again.')
    } finally {
      setWorking(false)
    }
  }
  return <div style={stack}>
    <SwitchControl label="Text messages" checked={enabled === true} disabled={!hasPhone || enabled === null || working}
      onChange={value => void change(value)} />
    {message && <p role="status">{message}</p>}
  </div>
}

export function SignOut() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function signOut() {
    setPending(true)
    setError('')
    try {
      const result = await createClient().auth.signOut({ scope: 'local' })
      if (result.error) throw result.error
      router.replace('/auth/login')
      router.refresh()
    } catch {
      setError('Context could not sign out. Please try again.')
    } finally {
      setPending(false)
    }
  }
  return <div style={stack}>
    <Control label="Sign out" disabled={pending} onClick={() => void signOut()} />
    {error && <p role="alert">{error}</p>}
  </div>
}
