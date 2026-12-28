'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { ActionPair, Control } from '@/components/today/primitives'
import { OnboardingFrame, onboardingField, onboardingStack } from '@/components/onboarding/OnboardingFrame'
import { trackClientEvent } from '@/lib/client-analytics'

type Mode = 'choose' | 'create' | 'join'
type Setup = 'solo' | 'shared' | 'care-partner' | 'legacy'

export default function HouseholdPage() {
  const router = useRouter()
  const supabase = createClient()

  const [mode, setMode] = useState<Mode>('choose')
  const [setup, setSetup] = useState<Setup>('legacy')
  const [ready, setReady] = useState(false)
  const [householdName, setHouseholdName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const query = new URLSearchParams(window.location.search)
    const querySetup = query.get('setup')
    const code = query.get('code')
    const savedSetup = window.sessionStorage.getItem('context-onboarding-setup')
    const nextSetup = [querySetup, savedSetup].find(value => ['solo', 'shared', 'care-partner'].includes(value ?? '')) as Setup | undefined
    const resolved = nextSetup ?? 'legacy'
    queueMicrotask(() => {
      if (resolved === 'care-partner' && code && /^[A-Z0-9]{6}$/i.test(code)) {
        setJoinCode(code.toUpperCase())
        window.sessionStorage.setItem('context-pending-invite', code.toUpperCase())
      }
      setSetup(resolved)
      setMode(resolved === 'care-partner' ? 'join' : resolved === 'solo' || resolved === 'shared' ? 'create' : 'choose')
      setReady(true)
    })
  }, [])

  async function getMyProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not logged in')
    const { data } = await supabase.from('profiles').select('id, role, household_id').eq('user_id', user.id).single()
    return data
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (loading || !householdName.trim()) return
    setLoading(true)
    setError(null)
    try {
      const profile = await getMyProfile()
      if (!profile) throw new Error('Profile not found')

      const response = await fetch('/api/households/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: householdName.trim(), support_mode: setup }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Failed to create household')

      trackClientEvent('household_created', {
        household_id: result.household?.id,
        support_mode: setup,
      })

      window.sessionStorage.removeItem('context-onboarding-setup')
      router.push('/onboarding/intro')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create household')
    } finally {
      setLoading(false)
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault()
    if (loading || joinCode.length !== 6) return
    setLoading(true)
    setError(null)
    try {
      const profile = await getMyProfile()
      if (!profile) {
        router.push('/onboarding')
        return
      }
      if (setup === 'care-partner' && profile.role !== 'care_partner') {
        throw new Error('Use a care partner account to accept this invitation.')
      }
      if (setup === 'care-partner' && profile.household_id) {
        throw new Error('This account is already connected to a household.')
      }

      const response = await fetch('/api/households/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ join_code: joinCode, invitation: setup === 'care-partner' }),
      })
      const result = await response.json().catch(() => ({}))

      if (!response.ok) throw new Error(result.error || 'No household found with that code. Double-check and try again.')

      trackClientEvent('household_joined', {
        household_id: result.household_id,
      })

      window.sessionStorage.removeItem('context-onboarding-setup')
      window.sessionStorage.removeItem('context-pending-invite')
      router.push('/')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to join household')
    } finally {
      setLoading(false)
    }
  }

  const title = setup === 'care-partner' ? 'Join their Context' : 'Your Context space'
  const description = {
    solo: 'This is your private starting place. You can invite someone later.',
    shared: 'Create your space now, then invite your support person.',
    'care-partner': 'Enter the code shared by the person you support.',
    legacy: 'Choose how to connect your account.',
  }[setup]

  function chooseMode(next: Mode) {
    setError(null)
    setMode(next)
  }

  const errorMessage = error && <p role="alert">{error}</p>
  const back = { label: 'Back', variant: 'secondary' as const, disabled: loading, onClick: () => chooseMode('choose') }

  return <OnboardingFrame title={title} description={ready ? description : undefined}>
    {!ready && <p role="status">Getting your setup ready…</p>}
    {ready && mode === 'choose' && <>
      {setup !== 'care-partner' && <>
        <Control label="Create a new household" variant="primary" onClick={() => chooseMode('create')} />
        <p>You can invite a support person whenever you choose.</p>
      </>}
      <Control label="Join an existing household" onClick={() => chooseMode('join')} />
      <p>Enter the six-character code from your household member.</p>
    </>}
    {ready && mode === 'create' && <form onSubmit={handleCreate} style={onboardingStack}>
      <p>Give your Context space a familiar name so you can recognize it.</p>
      <label htmlFor="household-name">Household name</label>
      <input autoFocus id="household-name" required value={householdName} onChange={event => setHouseholdName(event.target.value)}
        placeholder="The Johnson Home" style={onboardingField} />
      {errorMessage}
      <ActionPair primary={back} secondary={{ label: loading ? 'Creating…' : 'Create household',
        type: 'submit', variant: 'primary', disabled: loading || !householdName.trim() }} />
    </form>}
    {ready && mode === 'join' && <form onSubmit={handleJoin} style={onboardingStack}>
      <label htmlFor="household-join-code">Six-character join code</label>
      <input autoFocus id="household-join-code" required value={joinCode}
        onChange={event => setJoinCode(event.target.value.toUpperCase().slice(0, 6))}
        maxLength={6} autoCapitalize="characters" autoComplete="off" spellCheck={false}
        placeholder="ABC123" style={onboardingField} />
      {errorMessage}
      <ActionPair primary={back} secondary={{ label: loading ? 'Joining…' : 'Join household',
        type: 'submit', variant: 'primary', disabled: loading || joinCode.length !== 6 }} />
    </form>}
  </OnboardingFrame>
}
