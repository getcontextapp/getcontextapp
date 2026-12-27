'use client'

import { useState } from 'react'
import { Card, Control } from '@/components/today/primitives'
import { inset } from '@/components/daily-loop/frame-style'

export function CallContact({ contact, hero = false }: { contact: { name: string; phone: string | null } | null; hero?: boolean }) {
  const phone = contact?.phone
  if (!phone || !/^\+[1-9]\d{6,14}$/.test(phone)) return null
  return <Control label={`Call ${contact.name}`} variant={hero ? 'hero' : 'secondary'} wrap
    onClick={() => window.location.assign(`tel:${phone}`)} />
}

export function HelpNowActions({ contact, recent }: { contact: { name: string; phone: string | null } | null; recent?: string }) {
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null)
  const [message, setMessage] = useState('')
  const [locating, setLocating] = useState(false)
  const [showRecent, setShowRecent] = useState(false)

  function locate() {
    if (!navigator.geolocation) {
      setMessage('This browser cannot show your location.')
      return
    }
    setLocating(true)
    setMessage('')
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocation({ latitude: coords.latitude, longitude: coords.longitude })
      setLocating(false)
    }, () => {
      setMessage('Context could not find your location. You can open Maps to try there.')
      setLocating(false)
    }, { timeout: 10000 })
  }

  function map() {
    const url = location ? `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`
      : 'https://www.google.com/maps'
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return <>
    <Card title="What do you need right now?"><div style={inset}>
      <CallContact contact={contact} />
      <Control label="Show me where I am" disabled={locating} onClick={locate} />
      {(location || message) && <Control label="Open map" onClick={map} />}
      {message && <p role="status">{message}</p>}
      <Control label="Take me home" onClick={() => window.open('https://www.google.com/maps/dir/?api=1&destination=Home', '_blank', 'noopener,noreferrer')} />
      <p>Maps can use the home address you saved there.</p>
      <Control label="What was I doing?" onClick={() => setShowRecent(!showRecent)} />
      {showRecent && <p>{recent ?? 'There is no recent entry yet.'}</p>}
    </div></Card>
    <Card title="Emergency help"><div style={inset}>
      <p>In the United States, call 911 for an emergency. Context does not call for you.</p>
      <Control label="Call 911" onClick={() => window.location.assign('tel:911')} />
    </div></Card>
  </>
}
