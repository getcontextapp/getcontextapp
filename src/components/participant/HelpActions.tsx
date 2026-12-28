'use client'

import { useState } from 'react'
import { Card, Control } from '@/components/today/primitives'
import { FlatGroup } from './FlatList'
import { inset, stack } from '@/components/daily-loop/frame-style'

function canCall(phone: string | null | undefined): phone is string {
  return Boolean(phone && /^\+[1-9]\d{6,14}$/.test(phone))
}

export function CallContact({ contact, hero = false }: { contact: { name: string; phone: string | null } | null; hero?: boolean }) {
  const phone = contact?.phone
  if (!contact || !canCall(phone)) return null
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
    setLocation(null)
    setLocating(true)
    setMessage('')
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocation({ latitude: coords.latitude, longitude: coords.longitude })
      setLocating(false)
    }, () => {
      setMessage('Context could not find your location. You can open Maps to try there.')
      setLocating(false)
    }, { timeout: 10000, maximumAge: 0 })
  }

  function map() {
    const url = location ? `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`
      : 'https://www.google.com/maps'
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return <>
    <section aria-label="Help options" style={stack}>
      {contact && canCall(contact.phone) && <Card title={`Call ${contact.name}`} description="Your care partner"><div style={inset}><CallContact contact={contact} /></div></Card>}
      <Card title="Show me where I am" description="Open a map of your location.">
        <div style={inset}><Control label={locating ? 'Finding your location…' : 'Show my location'} wrap disabled={locating} onClick={locate} /></div></Card>
      {(location || message) && <Control label="Open map" onClick={map} />}
      {message && <p role="status">{message}</p>}
      <Card title="Take me home" description="Maps can use the home address you saved there.">
        <div style={inset}><Control label="Open directions" onClick={() => window.open('https://www.google.com/maps/dir/?api=1&destination=Home', '_blank', 'noopener,noreferrer')} /></div></Card>
      <Card title="What was I doing?" description={showRecent ? recent ?? 'There is no recent entry yet.' : 'See the last thing you put in.'}>
        <div style={inset}><Control label={showRecent ? 'Hide last entry' : 'Show last entry'} pressed={showRecent} onClick={() => setShowRecent(!showRecent)} /></div></Card>
    </section>
    <FlatGroup title="Emergency help"><div style={inset}>
      <p>In the United States, call 911 for an emergency. Context does not call for you.</p>
      <Control label="Call 911" onClick={() => window.location.assign('tel:911')} />
    </div></FlatGroup>
  </>
}
