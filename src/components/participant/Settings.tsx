'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { normalizePhone } from '@/lib/sms'
import { Card, Control, Toggle } from '@/components/today/primitives'
import { field, inset } from '@/components/daily-loop/frame-style'
import type { Profile } from '@/types'

export function ReminderPreferences({ profile, carePartner }: {
  profile: Pick<Profile, 'id' | 'display_name' | 'daily_summary_time' | 'reminder_gap_minutes' | 'phone_e164' | 'care_partner_calendar_management'>
  carePartner?: string
}) {
  const [displayName, setDisplayName] = useState(profile.display_name)
  const [canManage, setCanManage] = useState(Boolean(profile.care_partner_calendar_management))
  const [summary, setSummary] = useState(profile.daily_summary_time.slice(0, 5))
  const [gap, setGap] = useState(profile.reminder_gap_minutes)
  const [sms, setSms] = useState(Boolean(profile.phone_e164))
  const [phone, setPhone] = useState(profile.phone_e164 ?? '')
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')

  async function save() {
    if (pending) return
    const normalized = sms ? normalizePhone(phone) : null
    if (sms && (!normalized || !/^\+[1-9]\d{6,14}$/.test(normalized))) {
      setNotice('Enter a phone number to turn on text messages.')
      return
    }
    setPending(true)
    try {
      const { error } = await createClient().from('profiles').update({
        display_name: displayName.trim(), daily_summary_time: summary, reminder_gap_minutes: gap, phone_e164: normalized,
        ...(carePartner ? { care_partner_calendar_management: canManage } : {}),
      }).eq('id', profile.id)
      if (error) throw new Error()
      setNotice('Settings saved.')
    } catch {
      setNotice('Context could not save your settings. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return <Card title="Reminders"><form style={inset} onSubmit={event => { event.preventDefault(); void save() }}>
    <label>Your name <input type="text" style={field} required maxLength={60} value={displayName}
      onChange={event => setDisplayName(event.target.value)} /></label>
    {carePartner && <Toggle label={`Let ${carePartner} manage my calendar`}
      description="They can change Context tasks and manage the Google Calendar connection when this is on."
      checked={canManage} disabled={pending} onChange={setCanManage} />}
    <label>Daily summary time <input type="time" style={field} required value={summary} onChange={e => setSummary(e.target.value)} /></label>
    <label>Time between follow-up reminders
      <select style={field} value={gap} onChange={e => setGap(Number(e.target.value))}>
        {[...new Set([30, 60, 90, 120, 180, 240, gap])].sort((a, b) => a - b)
          .map(minutes => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
      </select>
    </label>
    <Toggle label="Text messages" description="Receive Context reminders by text." checked={sms} onChange={setSms} />
    {sms && <label>Phone number <input type="tel" style={field} required value={phone} onChange={e => setPhone(e.target.value)} /></label>}
    <Control label={pending ? 'Saving…' : 'Save reminder settings'} disabled={pending || !displayName.trim()} type="submit" variant="hero" />
    {notice && <p role="status">{notice}</p>}
  </form></Card>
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
  return <>
    <Control label="Sign out" disabled={pending} onClick={() => void signOut()} />
    {error && <p role="alert">{error}</p>}
  </>
}
