'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { trackClientEvent } from '@/lib/client-analytics'
import { getPhoneSaveErrorMessage, normalizePhone } from '@/lib/sms'
import { ActionPair, Control, Toggle } from '@/components/today/primitives'
import { OnboardingFrame, onboardingField, onboardingStack } from '@/components/onboarding/OnboardingFrame'
import tokens from '../../../docs/handoff/design-tokens.json'
import type { UserRole } from '@/types'

type Step = 'role' | 'profile'
type SupportMode = 'solo' | 'shared'

export default function OnboardingPage() {
  const router = useRouter()
  const [supabase] = useState(createClient)

  const [step, setStep] = useState<Step>('role')
  const [role, setRole] = useState<UserRole | null>(null)
  const [supportMode, setSupportMode] = useState<SupportMode | null>(null)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [userHasEmail, setUserHasEmail] = useState(false)
  const [phone, setPhone] = useState('')
  const [smsConsent, setSmsConsent] = useState(false)
  const [timezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!active || !user) return
      setUserHasEmail(Boolean(user.email))
      setEmail(user.email ?? '')
      setPhone(user.phone ?? '')
    })

    return () => {
      active = false
    }
  }, [supabase])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!role) return
    setLoading(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth/login'); return }

    const phoneValue = phone.trim()
    const phoneE164 = phoneValue ? normalizePhone(phoneValue) : null
    const emailValue = email.trim().toLowerCase()

    if (!user.email && !emailValue) {
      setError('Please add an email address as a backup way to sign in.')
      setLoading(false)
      return
    }

    if (phoneE164 && !smsConsent) {
      setError('Please check the SMS consent box to receive text reminders, or leave the phone number blank.')
      setLoading(false)
      return
    }

    if (!user.email && emailValue) {
      const { error: emailError } = await supabase.auth.updateUser({ email: emailValue })
      if (emailError) {
        setError(emailError.message)
        setLoading(false)
        return
      }
    }

    const { data: profile, error: insertError } = await supabase.from('profiles').insert({
      user_id: user.id,
      role,
      display_name: displayName.trim(),
      phone_e164: phoneE164,
      timezone,
    }).select('id').single()

    if (insertError) {
      setError(getPhoneSaveErrorMessage(insertError))
      setLoading(false)
      return
    }

    trackClientEvent('profile_created', {
      profile_id: profile?.id,
      role,
      has_phone: Boolean(phoneE164),
      timezone,
      support_mode: role === 'mci_user' ? supportMode : 'care_partner',
    })

    const setup = role === 'care_partner' ? 'care-partner' : supportMode ?? 'solo'
    window.sessionStorage.setItem('context-onboarding-setup', setup)
    const invitation = window.sessionStorage.getItem('context-pending-invite')
    const code = setup === 'care-partner' && invitation && /^[A-Z0-9]{6}$/.test(invitation) ? `&code=${invitation}` : ''
    router.push(`/onboarding/household?setup=${setup}${code}`)
  }

  if (step === 'role') {
    const { color, type, space, radius } = tokens
    const choice = (label: string, note: string, selectedRole: UserRole) =>
      <button type="button" onClick={() => { setRole(selectedRole); setSupportMode(selectedRole === 'mci_user' ? 'solo' : null); setStep('profile') }}
        style={{ display: 'grid', gap: space.gap.default, padding: space.pageGutter, textAlign: 'left',
          border: `2px solid ${color.text.ink.value}`, borderRadius: radius.control }}>
        <span style={{ fontSize: type.scale.screen.size, lineHeight: tokens.calendar.headingLineHeight,
          fontWeight: type.scale.screen.weight }}>{label}</span>
        <span style={{ color: color.text.secondary.value, lineHeight: type.scale.bodyText.lineHeight }}>{note}</span>
      </button>
    return <OnboardingFrame title="Who is Context for?"
      description="This decides whose day it is. It is not about who is holding the phone right now.">
      {choice('It is for me', 'You keep your own day. If you want someone to help, you can ask them later.', 'mci_user')}
      {choice('I am helping someone', 'They send you a code. You set up your side and pay, and they decide what you can see.', 'care_partner')}
      <p>Context cannot be set up for someone who is not there. The person has to answer a few questions themselves, on their own phone, before anyone can see anything of theirs.</p>
      <Control label="This is a new phone" variant="bare" height="comfortable" onClick={() => router.push('/auth/new-phone')} />
      <p>Some people who would benefit cannot answer those questions. For them, Context works on its own, without anyone sharing.</p>
    </OnboardingFrame>
  }

  const { color, type, space } = tokens
  const fieldGroup = { ...onboardingStack, gap: space.gap.default }
  const hintStyle = { color: color.text.muted.value, fontSize: type.scale.bodyText.size, lineHeight: type.scale.bodyText.lineHeight }
  const legalLink = { color: color.text.ink.value, textDecoration: 'underline' }

  return <OnboardingFrame title="Tell us a little about yourself">
    <form onSubmit={handleSubmit} style={onboardingStack}>
      <div style={fieldGroup}>
        <label htmlFor="onboarding-name">Your first name</label>
        <input autoFocus id="onboarding-name" required value={displayName}
          onChange={event => setDisplayName(event.target.value)}
          autoComplete="given-name" style={onboardingField} />
      </div>
      <div style={fieldGroup}>
        <label htmlFor="onboarding-email">{userHasEmail ? 'Sign-in email address' : 'Email address'}</label>
        <input id="onboarding-email" type="email" required readOnly={userHasEmail} value={email}
          onChange={event => setEmail(event.target.value)} autoComplete="email" style={onboardingField}
          aria-describedby={userHasEmail ? undefined : 'onboarding-email-hint'} />
        {!userHasEmail && <p id="onboarding-email-hint" style={hintStyle}>
          This gives you a backup way to sign in. We may ask you to confirm it by email.
        </p>}
      </div>
      <div style={fieldGroup}>
        <label htmlFor="onboarding-phone">Mobile phone</label>
        <input id="onboarding-phone" type="tel" required value={phone} autoComplete="tel" inputMode="tel"
          aria-describedby="onboarding-phone-hint" style={onboardingField}
          onChange={event => {
            setPhone(event.target.value)
            if (!event.target.value.trim()) setSmsConsent(false)
          }} />
        <p id="onboarding-phone-hint" style={hintStyle}>For sign-in and SMS reminders. US numbers only during beta.</p>
      </div>
      <Toggle label="SMS consent" checked={smsConsent} onChange={setSmsConsent}
        description="I agree to receive Context texts for daily planning prompts, reminder cues, activity confirmations, no-response notices, and daily summaries." />
      <p style={hintStyle}>
        Message frequency varies. Message and data rates may apply. Reply HELP for help or STOP to opt out.
        See the <a href="/privacy" target="_blank" rel="noreferrer" style={legalLink}>Privacy</a>
        {' and '}<a href="/terms" target="_blank" rel="noreferrer" style={legalLink}>Terms</a>.
      </p>
      {error && <p role="alert" style={{ color: color.caution.ink.value }}>{error}</p>}
      <ActionPair primary={{ label: 'Back', variant: 'secondary', disabled: loading,
        onClick: () => setStep('role') }}
        secondary={{ label: loading ? 'Saving…' : 'Continue', type: 'submit', variant: 'primary',
          disabled: loading || !displayName.trim() || !email.trim() || !phone.trim() || !smsConsent }} />
    </form>
  </OnboardingFrame>
}
