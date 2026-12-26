'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { getPhoneSaveErrorMessage, normalizePhone } from '@/lib/sms'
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
  const [carePartnerCanManage, setCarePartnerCanManage] = useState(profile.care_partner_calendar_management)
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

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="absolute inset-0 bg-warm-900/30 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg mx-auto bg-cream-50 rounded-t-3xl sm:rounded-3xl pt-2 pb-10 px-6 shadow-float animate-fade-up max-h-[92svh] overflow-y-auto">
        <div className="w-10 h-1 bg-warm-300 rounded-pill mx-auto mb-6" />

        <div className="flex items-center justify-between mb-6">
          <h2 className="font-serif text-xl font-semibold text-warm-900">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-cream-300 bg-cream-100 text-2xl leading-none text-warm-700 hover:bg-cream-200 focus:outline-none focus:ring-4 focus:ring-sage-300/60"
          >
            ×
          </button>
        </div>

        <div className="space-y-6">
          {onOpenDiscovery && <button type="button" onClick={() => { onClose(); onOpenDiscovery() }} className="min-h-12 w-full rounded-xl border border-sage-300 bg-sage-50 px-4 text-sm font-semibold text-sage-800">Show Getting started again</button>}
          <div>
            <p className="block text-sm font-medium text-warm-700 mb-1">People using Context</p>
            <div className="mt-3 rounded-2xl border border-cream-300 bg-white p-4">
              <p className="font-medium text-warm-900">
                {carePartner ? `You and ${carePartner.display_name.split(/\s+/)[0]} use Context together.` : 'You are using Context by yourself.'}
              </p>
              <p className="mt-1 text-xs leading-5 text-warm-400">
                {carePartner ? 'You can view the household connection and invite details.' : 'You can invite someone you trust whenever you are ready.'}
              </p>
              <button
                type="button"
                onClick={onOpenHousehold}
                className="mt-3 min-h-11 w-full rounded-xl border border-sage-300 bg-sage-50 px-4 text-sm font-semibold text-sage-700"
              >
                {carePartner ? 'View shared household' : 'Invite someone to support me'}
              </button>
            </div>
            {carePartner && (
              <div className="mt-3 rounded-2xl border border-cream-300 bg-white p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-warm-900">Let {carePartner.display_name.split(/\s+/)[0]} manage my calendar</p>
                    <p className="mt-1 text-xs leading-5 text-warm-400">
                      When on, they can add or change Context tasks and connect, change, or remove Google Calendar. When off, they can only view your schedule.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={carePartnerCanManage}
                    aria-label={`Allow ${carePartner.display_name.split(/\s+/)[0]} to manage my calendar`}
                    onClick={() => setCarePartnerCanManage(current => !current)}
                    className={`relative mt-1 h-8 w-14 shrink-0 rounded-full transition-colors focus:outline-none focus:ring-4 focus:ring-sage-300/60 ${carePartnerCanManage ? 'bg-sage-600' : 'bg-warm-300'}`}
                  >
                    <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${carePartnerCanManage ? 'translate-x-6' : 'translate-x-0'}`} />
                  </button>
                </div>
                <p className={`mt-3 text-sm font-semibold ${carePartnerCanManage ? 'text-sage-700' : 'text-warm-500'}`}>
                  {carePartnerCanManage ? 'On — calendar management allowed' : 'Off — view only'}
                </p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="mci-first-name" className="block text-sm font-medium text-warm-700 mb-1">
              First name
            </label>
            <p className="text-xs text-warm-400 mb-3">Used in greetings and personal reminders.</p>
            <input
              id="mci-first-name"
              type="text"
              required
              maxLength={60}
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-cream-300 bg-cream-50 text-warm-900
                         focus:outline-none focus:border-terracotta-400 focus:ring-2 focus:ring-terracotta-100"
              autoComplete="given-name"
            />
          </div>

          {/* Phone number */}
          <div>
            <label htmlFor="mci-phone" className="block text-sm font-medium text-warm-700 mb-1">
              Mobile phone
            </label>
            <p className="text-xs text-warm-400 mb-3">
              Used for daily plan texts, reminder cues, and summaries. Optional.
            </p>
            <input
              id="mci-phone"
              type="tel"
              value={phone}
              onChange={e => {
                setPhone(e.target.value)
                if (!e.target.value.trim()) setSmsConsent(false)
              }}
              className="w-full px-4 py-3 rounded-xl border border-cream-300 bg-cream-50 text-warm-900
                         focus:outline-none focus:border-terracotta-400 focus:ring-2 focus:ring-terracotta-100"
              placeholder="(555) 555-0100"
              autoComplete="tel"
              inputMode="tel"
            />
            <label className="mt-3 flex gap-3 rounded-xl border border-cream-300 bg-white/70 p-3 text-xs leading-5 text-warm-600">
              <input
                type="checkbox"
                checked={smsConsent}
                required={Boolean(phone.trim())}
                onChange={e => setSmsConsent(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-warm-500 text-warm-700 focus:ring-warm-500"
              />
              <span>
                Optional SMS opt-in: I agree to receive Context SMS messages. Message frequency varies.
                Message and data rates may apply. Reply HELP for help or STOP to opt out.
              </span>
            </label>
          </div>

          {/* Re-entry reminder gap */}
          <div>
            <label className="block text-sm font-medium text-warm-700 mb-1">
              Follow-up reminder timing
            </label>
            <p className="text-xs text-warm-400 mb-3">
              If something is still waiting, Context gently checks back after this long. Mark it done, choose later, or leave it for the next check.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {GAP_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setGap(opt.value)}
                  className={`py-2.5 px-3 rounded-xl text-sm font-medium border-2 transition-all ${
                    gap === opt.value
                      ? 'bg-warm-700 text-cream-100 border-warm-700'
                      : 'bg-cream-100 text-warm-600 border-cream-200 hover:border-warm-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Daily summary time */}
          <div>
            <label className="block text-sm font-medium text-warm-700 mb-1">
              Daily text rhythm
            </label>
            <div className="rounded-xl border border-cream-200 bg-cream-100 px-4 py-3 text-xs leading-5 text-warm-500">
              <p>Morning plan text: 8:00 AM</p>
              <p>Reminder checks: only when something is still waiting</p>
              <p>Final follow-up window: around 8:00 PM</p>
            </div>
          </div>

          {carePartner && <div>
            <label htmlFor="summary-time" className="block text-sm font-medium text-warm-700 mb-1">
              Daily summary time
            </label>
            <p className="text-xs text-warm-400 mb-3">
              When your support person receives the end-of-day SMS summary.
            </p>
            <input
              id="summary-time"
              type="time"
              value={summaryTime}
              onChange={e => setSummaryTime(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-cream-300 bg-cream-50 text-warm-900
                         focus:outline-none focus:border-terracotta-400 focus:ring-2 focus:ring-terracotta-100"
            />
          </div>}

          {error && (
            <p className="text-terracotta-500 text-sm bg-terracotta-50 px-3 py-2 rounded-lg">{error}</p>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-warm-700 text-cream-100 font-medium hover:bg-warm-900 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {saving ? 'Saving…' : saved ? 'Saved ✓' : 'Save settings'}
          </button>

          <div className="border-t border-cream-200 pt-4">
            <button
              onClick={onSignOut}
              className="w-full py-3 text-warm-400 text-sm hover:text-terracotta-500 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
