'use client'
import { useState } from 'react'
import { Sheet } from '@/components/today/primitives'
import { stack } from '@/components/daily-loop/frame-style'
import tokens from '../../../docs/handoff/design-tokens.json'

interface Props {
  household: { join_code: string; name: string }
  carePartner: { display_name: string } | null
  onClose: () => void
}

export default function HouseholdCode({ household, carePartner, onClose }: Props) {
  const [copied, setCopied] = useState(false)

  const [error, setError] = useState(false)

  async function copyCode() {
    setError(false)
    try {
      await navigator.clipboard.writeText(household.join_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError(true)
    }
  }

  return <Sheet open title="Your household" description={household.name} onCancel={onClose}
    action={{ label: copied ? 'Copied' : 'Copy code', onClick: () => void copyCode() }}>
    <div style={stack}>
      <p>{carePartner ? `Shared with ${carePartner.display_name.split(/\s+/)[0]}.` : 'Invite someone you trust with this code.'}</p>
      <p style={{ userSelect: 'all', fontSize: tokens.type.scale.screen.size, fontWeight: tokens.type.scale.screen.weight }}>
        {household.join_code}
      </p>
      <p>They can choose “Someone I support” during signup and enter this code.</p>
      {error && <p role="alert">Context could not copy the code. You can select it and copy it.</p>}
    </div>
  </Sheet>
}
