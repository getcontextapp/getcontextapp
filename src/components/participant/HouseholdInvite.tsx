'use client'

import { useState } from 'react'
import { field, inset } from '@/components/daily-loop/frame-style'
import { Card, Control } from '@/components/today/primitives'
import { normalizePhone } from '@/lib/sms'

export function HouseholdInvite({ sender, code, origin }: { sender: string; code: string; origin: string }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState('')
  const href = new URL('/join', origin)
  href.searchParams.set('code', code)
  const message = `${sender} has asked you to help with Context. Open this to review the invitation: ${href.href}`

  return <Card title="Invite someone to help" description="Share this invitation with the person you choose."><form style={inset}
    onSubmit={e => {
      e.preventDefault()
      const number = normalizePhone(phone)
      if (!/^\+[1-9]\d{6,14}$/.test(number)) {
        setStatus('Enter a mobile number with a country code.')
        return
      }
      window.location.assign(`sms:${number}?body=${encodeURIComponent(message)}`)
    }}>
    <label>Their name<input autoFocus style={field} value={name} onChange={e => setName(e.target.value)} maxLength={80} /></label>
    <label>Their mobile number<input style={field} type="tel" autoComplete="off" value={phone} onChange={e => setPhone(e.target.value)} required /></label>
    <p>This opens your messaging app so you can check and send the invitation.</p>
    <blockquote className="break-words">{message}</blockquote>
    <Control label={name.trim() ? `Open message to ${name.trim()}` : 'Open message'} wrap type="submit" variant="hero" />
    <Control label="Copy invitation" onClick={() => {
      if (!navigator.clipboard) { setStatus('Select the invitation text to copy it.'); return }
      void navigator.clipboard.writeText(message).then(() => setStatus('Invitation copied.')).catch(() => setStatus('Select the invitation text to copy it.'))
    }} />
    {status && <p role="status">{status}</p>}
  </form></Card>
}
