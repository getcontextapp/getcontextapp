'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { ActionPair, Control } from '@/components/today/primitives'
import { OnboardingFrame, onboardingField, onboardingStack } from '@/components/onboarding/OnboardingFrame'
import { normalizePhone } from '@/lib/sms'
import tokens from '../../../../docs/handoff/design-tokens.json'
import type { EmailOtpType } from '@supabase/supabase-js'

type DeliveryMethod = 'email' | 'phone'
type DemoAccount = 'solo' | 'shared' | 'care_partner'

export default function LoginPage() {
  const router = useRouter()
  const [emailRecovery, setEmailRecovery] = useState(false)
  const [emailRegistration, setEmailRegistration] = useState(false)
  const [identifier, setIdentifier] = useState('')
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('phone')
  const [code, setCode] = useState('')
  const [codeHelp, setCodeHelp] = useState(false)
  const [step, setStep] = useState<'number' | 'code' | 'stay'>('number')
  const [loading, setLoading] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [demoLoading, setDemoLoading] = useState<DemoAccount | null>(null)

  const supabase = createClient()

  useEffect(() => {
    let current = true
    const params = new URLSearchParams(location.search)
    if (params.get('method') === 'email') queueMicrotask(() => {
      if (!current) return
      setEmailRecovery(true)
      setEmailRegistration(params.get('new') === '1')
    })
    if (params.get('verified') === '1') {
      void supabase.auth.getUser().then(({ data }) => {
        if (current && data.user) setStep('stay')
      }).catch(() => { if (current) setError('Please sign in again.') })
    }
    return () => { current = false }
  }, [supabase])

  const trimmedIdentifier = identifier.trim()
  const isEmail = emailRecovery
  const destination = isEmail ? trimmedIdentifier.toLowerCase() : normalizePhone(trimmedIdentifier)
  const getNextPath = () => {
    const requested = new URLSearchParams(window.location.search).get('next')
    if (!requested?.startsWith('/') || requested.startsWith('//')) return '/'
    const target = new URL(requested, window.location.origin)
    if (target.origin !== window.location.origin || target.pathname.startsWith('//')) return '/'
    if (target.pathname === '/auth/login' || target.pathname === '/auth/callback') return '/'
    return target.pathname + target.search + target.hash
  }

  function continueToAccount() {
    router.replace(getNextPath())
    router.refresh()
  }

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault()
    await sendCode()
  }

  async function sendCode() {
    if (loading || verifying || !trimmedIdentifier) return
    setLoading(true)
    setError(null)
    setNotice(null)

    if (!isEmail && !/^\+[1-9]\d{6,14}$/.test(destination)) {
      setError('Enter a mobile number, including the country code if needed.')
      setLoading(false)
      return
    }

    try {
      const next = new URLSearchParams({ verified: '1', next: getNextPath() })
      const callback = new URL('/auth/callback', location.origin)
      callback.searchParams.set('next', '/auth/login?' + next.toString())
      const { error } = isEmail
        ? await supabase.auth.signInWithOtp({
            email: destination,
            options: { emailRedirectTo: callback.href, shouldCreateUser: emailRegistration },
          })
        : await supabase.auth.signInWithOtp({ phone: destination, options: { shouldCreateUser: true } })

      if (error) {
        setError('Context could not send a code. Check what you entered and try again.')
      } else {
        setDeliveryMethod(isEmail ? 'email' : 'phone')
        setStep('code')
      }
    } catch {
      setError('Context could not send a code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleCodeLogin(e: React.FormEvent) {
    e.preventDefault()
    if (verifying || loading || code.length < 6) return
    setVerifying(true)
    setError(null)

    try {
      const token = code.replace(/\D/g, '')
      if (deliveryMethod === 'phone') {
        const { data, error } = await supabase.auth.verifyOtp({
          phone: destination,
          token,
          type: 'sms',
        })

        if (!error) {
          // Send the freshly verified session explicitly. Some mobile browsers do
          // not make the new auth cookie visible to the immediately following
          // request, even though Supabase has already accepted the OTP.
          const accessToken = data.session?.access_token
          const response = await fetch('/api/auth/reconcile-phone', {
            method: 'POST',
            headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
          })
          const result = await response.json().catch(() => ({}))

          if (!response.ok) {
            await supabase.auth.signOut({ scope: 'local' })
          setError(result.error || 'We could not connect this phone number to your existing account.')
            setVerifying(false)
            return
          }

          if (result.reconciled) {
            await supabase.auth.signOut({ scope: 'local' })
            const { error: resendError } = await supabase.auth.signInWithOtp({
              phone: destination,
              options: { shouldCreateUser: false },
            })

            setCode('')
            setVerifying(false)
            if (resendError) {
              setError(resendError.message)
            } else {
              setNotice('Your phone is now connected to your existing Context account. Enter the new code we just sent.')
            }
            return
          }

          setVerifying(false)
          setStep('stay')
          return
        }

        setError(error.message || 'That code did not work. Please check the text message and try again.')
        setVerifying(false)
        return
      }

      const otpTypes: EmailOtpType[] = ['email', 'signup', 'magiclink']
      let lastError: Error | null = null

      for (const type of otpTypes) {
        const { error } = await supabase.auth.verifyOtp({
          email: destination,
          token,
          type,
        })
        if (!error) {
          setVerifying(false)
          setStep('stay')
          return
        }
        lastError = error
      }

      setError(lastError?.message || 'That code did not work. Please check the email and try again.')
    } catch {
      setError('Context could not check that code. Please try again.')
    } finally {
      setVerifying(false)
    }
  }

  async function handleDemoLogin(account: DemoAccount) {
    setDemoLoading(account)
    setError(null)
    try {
      const response = await fetch('/api/auth/staging-demo', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ account }),
      })
      const result = await response.json().catch(() => ({})) as { access_token?: string; refresh_token?: string; error?: string }
      if (!response.ok || !result.access_token || !result.refresh_token) {
        setError(result.error || 'The staging demo account could not be opened.')
        setDemoLoading(null)
        return
      }
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: result.access_token,
        refresh_token: result.refresh_token,
      })
      if (sessionError) {
        setError(sessionError.message)
        setDemoLoading(null)
        return
      }
      continueToAccount()
    } catch {
      setError('The staging demo account could not be opened.')
    } finally {
      setDemoLoading(null)
    }
  }

  const feedback = <>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
  </>

  if (step === 'stay') {
    return <OnboardingFrame title="Stay signed in?"
      description="Anyone holding this device can open Context while you are signed in.">
      <Control label="Yes, stay signed in" variant="hero" disabled={loading} onClick={continueToAccount} />
      <Control label="Sign out now" disabled={loading} onClick={() => {
        setLoading(true)
        void supabase.auth.signOut({ scope: 'local' }).then(({ error }) => {
          if (error) { setError('Context could not sign out. Please try again.'); return }
          setCode('')
          setError(null)
          setNotice(null)
          setStep('number')
        }).catch(() => setError('Context could not sign out. Please try again.')).finally(() => setLoading(false))
      }} />
      {feedback}
      <p>On a shared device, sign out in Settings when you finish.</p>
    </OnboardingFrame>
  }

  if (codeHelp) {
    return <OnboardingFrame title="If the message does not come" description="Check where Context sent the code. Messages can take a few minutes.">
      <p>{destination}</p>
      {feedback}
      <Control label={deliveryMethod === 'email' ? 'Change the email' : 'Change the number'} disabled={loading} onClick={() => {
        setCodeHelp(false); setCode(''); setStep('number')
      }} />
      <Control label={loading ? 'Sending…' : 'Send it again'} variant="hero" disabled={loading} onClick={() => {
        setCode(''); void sendCode()
      }} />
      <Control label="Back to the code" disabled={loading} onClick={() => setCodeHelp(false)} />
      <Control label="My number has changed" onClick={() => router.push('/auth/no-code')} />
    </OnboardingFrame>
  }

  if (step === 'code') {
    return <OnboardingFrame title={deliveryMethod === 'email' ? 'Check your email' : 'Check your messages'}
      description={deliveryMethod === 'email'
        ? `Open the sign-in link sent to ${destination}, or enter the code from the email.`
        : `Context sent a six-digit sign-in code to ${destination}.`}>
      <form style={onboardingStack} onSubmit={handleCodeLogin}>
        <label htmlFor="code">Sign-in code</label>
        <input key="code" autoFocus id="code" required value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, deliveryMethod === 'phone' ? 6 : 8))}
          autoComplete="one-time-code" inputMode="numeric" style={onboardingField} />
        {feedback}
        <Control type="submit" variant="hero" label={verifying ? 'Checking…' : 'Open Context'} disabled={loading || verifying || code.length < 6} />
        <ActionPair primary={{ label: 'Back', variant: 'secondary', disabled: verifying || loading, onClick: () => {
          setStep('number'); setCode(''); setNotice(null); setError(null)
        } }} secondary={{ label: loading ? 'Sending…' : 'Send it again', disabled: loading || verifying, onClick: () => {
          setCode(''); void sendCode()
        } }} />
      </form>
      <Control label="If the message does not come" onClick={() => setCodeHelp(true)} />
    </OnboardingFrame>
  }

  return <OnboardingFrame title="Context" description="Your day, kept for you.">
    <form style={{ ...onboardingStack, gap: tokens.space.gap.related }} onSubmit={handleSendCode}>
      <label htmlFor="identifier" style={{ color: tokens.color.text.muted.value, fontWeight: tokens.type.scale.rowTitle.weight }}>
        {emailRecovery ? 'Email address' : 'Your mobile number'}
      </label>
      <input key={emailRecovery ? 'email' : 'phone'} autoFocus id="identifier" name={emailRecovery ? 'email' : 'phone'} required type={emailRecovery ? 'email' : 'tel'} value={identifier}
        onChange={event => setIdentifier(event.target.value)}
        autoComplete={emailRecovery ? 'email' : 'tel'} style={{ ...onboardingField,
          fontSize: tokens.type.scale.screen.size, fontWeight: tokens.type.scale.screen.weight,
          padding: tokens.space.gap.loose }} />
      <p style={{ color: tokens.color.text.secondary.value }}>{emailRecovery ? 'Context sends a link to your email to let you in.'
        : 'Context sends you a message to let you in. There is no password to make up and none to forget.'}</p>
      {feedback}
      <Control type="submit" variant="hero" label={loading ? 'Sending…' : 'Send me the message'} disabled={loading || !trimmedIdentifier} />
    </form>
    {process.env.NEXT_PUBLIC_CONTEXT_ENV === 'staging' && <section style={onboardingStack} aria-label="Staging demo accounts">
      <h2>Demo accounts</h2>
      {(['solo', 'shared', 'care_partner'] as const).map((account, index) => <Control key={account}
        label={demoLoading === account ? 'Opening…' : ['Solo participant', 'Shared participant', 'Care partner'][index]}
        disabled={demoLoading !== null} onClick={() => void handleDemoLogin(account)} />)}
    </section>}
    {emailRecovery ? <a href="/auth/login">Use your mobile number</a> : <>
      <p style={{ color: tokens.color.text.secondary.value }}>New to Context or coming back, this is the same screen either way.</p>
      <p style={{ borderBlockStart: `1px solid ${tokens.color.line.border.value}`, paddingBlockStart: tokens.space.gap.loose,
        color: tokens.color.text.secondary.value }}>
        Context uses your number to let you in and to send you reminders if you ask for them. It is never sold or given to anyone.
      </p>
      <p><a href="/auth/no-code">Need help getting in?</a></p>
    </>}
  </OnboardingFrame>
}
