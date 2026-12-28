'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { getPhoneSaveErrorMessage, normalizePhone } from '@/lib/sms'
import { ChoiceGrid, Control, Sheet, Toggle } from '@/components/today/primitives'
import { field, stack } from '@/components/daily-loop/frame-style'
import type { Profile } from '@/types'

interface Props {
  profile: Profile
  carePartner: Profile | null
  onOpenHousehold: () => void
  onClose: () => void
  onSignOut: () => void
  onOpenDiscovery?: () => void
}

const GAP_OPTIONS = [
  { value: 30,  label: '30 minutes' },
  { value: 60,  label: '1 hour' },
  { value: 90,  label: '1.5 hours' },
  { value: 120, label: '2 hours' },
  { value: 180, label: '3 hours' },
  { value: 240, label: '4 hours' },
]

const DEFAULT_SUMMARY_TIME = '20:00'

export default function ReminderSettings({ profile, carePartner, onOpenHousehold, onClose, onSignOut, onOpenDiscovery }: Props) {
  const supabase = createClient()
  const [firstName, setFirstName] = useState(profile.display_name)
  const [gap, setGap] = useState(profile.reminder_gap_minutes)
  const [summaryTime, setSummaryTime] = useState(profile.daily_summary_time || DEFAULT_SUMMARY_TIME)
  const [phone, setPhone] = useState(profile.phone_e164 ?? '')
  const [smsConsent, setSmsConsent] = useState(Boolean(profile.phone_e164))
  const [carePartnerCanManage, setCarePartnerCanManage] = useState(Boolean(profile.care_partner_calendar_management))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function handleSave() {
    const displayName = firstName.trim().replace(/\s+/g, ' ')
    const phoneValue = phone.trim()
    const phoneE164 = phoneValue ? normalizePhone(phoneValue) : null

    if (!displayName) {
      setError('Please enter your first name.')
      return
    }

    if (phoneE164 && !smsConsent) {
      setError('Please check the SMS consent box to receive text reminders, or leave the phone number blank.')
      return
    }

    setError(null)
    setSaving(true)
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        display_name: displayName,
        reminder_gap_minutes: gap,
        daily_summary_time: summaryTime,
        phone_e164: phoneE164,
        care_partner_calendar_management: carePartnerCanManage,
      })
      .eq('id', profile.id)
    setSaving(false)

    if (updateError) {
      setError(getPhoneSaveErrorMessage(updateError))
      return
    }

    const nameChanged = displayName !== profile.display_name
    setFirstName(displayName)
    if (phoneE164) setPhone(phoneE164)
    setSaved(true)
    if (nameChanged) {
      setTimeout(() => window.location.reload(), 500)
      return
    }
    setTimeout(() => setSaved(false), 2000)
  }

  const partnerName = carePartner?.display_name.split(/\s+/)[0]
  return <Sheet open title="Settings" description="Choose how Context reminds you." onCancel={onClose}
    action={{ label: saving ? 'Saving…' : saved ? 'Saved' : 'Save settings', onClick: () => void handleSave(), disabled: saving, wrap: true }}>
    <div style={stack}>
      {onOpenDiscovery && <Control label="Show Getting started again" wrap onClick={() => { onClose(); onOpenDiscovery() }} />}
      <section aria-label="People using Context" style={stack}>
        <p>{partnerName ? `You and ${partnerName} use Context together.` : 'You are using Context by yourself.'}</p>
        <Control label={partnerName ? 'View shared household' : 'Invite someone to support me'} onClick={onOpenHousehold} wrap />
        {partnerName && <Toggle label={`Let ${partnerName} manage my calendar`}
          description="When on, they can change Context tasks and manage the Google Calendar connection. When off, they can view your schedule."
          checked={carePartnerCanManage} onChange={setCarePartnerCanManage} />}
      </section>
      <label>First name
        <input autoFocus type="text" required maxLength={60} autoComplete="given-name" style={field}
          value={firstName} onChange={event => setFirstName(event.target.value)} />
      </label>
      <label>Mobile phone
        <input type="tel" autoComplete="tel" inputMode="tel" style={field} value={phone} onChange={event => {
          setPhone(event.target.value)
          if (!event.target.value.trim()) setSmsConsent(false)
        }} />
      </label>
      <Toggle label="Agree to receive text messages" checked={smsConsent} onChange={setSmsConsent}
        description="Message frequency varies. Message and data rates may apply. Reply HELP for help or STOP to opt out." />
      <section aria-label="Follow-up reminder timing" style={stack}>
        <p>How long should Context wait before checking back?</p>
        <ChoiceGrid label="Time between follow-up reminders" selected={String(gap)}
          options={GAP_OPTIONS.map(option => ({ ...option, value: String(option.value) }))}
          onSelect={value => setGap(Number(value))} />
      </section>
      <div>
        <p>Morning plan text at 8 in the morning.</p>
        <p>Reminder checks only when something is still waiting.</p>
        <p>Final follow-up around 8 in the evening.</p>
      </div>
      {partnerName && <label>Daily summary time for {partnerName}
        <input type="time" style={field} value={summaryTime} onChange={event => setSummaryTime(event.target.value)} />
      </label>}
      {error && <p role="alert">{error}</p>}
      <Control label="Sign out" onClick={onSignOut} />
    </div>
  </Sheet>
}
