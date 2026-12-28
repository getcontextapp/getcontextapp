'use client'
import { useState, useRef } from 'react'
import { Control, Sheet } from '@/components/today/primitives'
import { field, stack } from '@/components/daily-loop/frame-style'
import TaskScheduleFields from './TaskScheduleFields'
import type { ActivityTileConfig, ExpectedPeriod, PlannedActivity, RepeatRule } from '@/types'

interface Props {
  tile: ActivityTileConfig
  plannedFor: string
  onPlanned: (activity: PlannedActivity) => void
  onClose: () => void
}

function getDefaultPeriod(): ExpectedPeriod {
  const hour = new Date().getHours()
  if (hour < 12) return 'morning'
  if (hour < 17) return 'afternoon'
  return 'evening'
}

export default function ActivityLogModal({ tile, plannedFor, onPlanned, onClose }: Props) {
  const [selectedPreset, setSelectedPreset] = useState('')
  const [note, setNote] = useState('')
  const [expectedPeriod, setExpectedPeriod] = useState<ExpectedPeriod>(getDefaultPeriod)
  const [expectedTime, setExpectedTime] = useState<string | null>(null)
  const [repeatRule, setRepeatRule] = useState<RepeatRule>('none')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleSubmit() {
    if (loading) return
    setLoading(true); setError(null)

    try {
      const res = await fetch('/api/planned-activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: tile.category,
          label: tile.label,
          note: note.trim() || selectedPreset || null,
          expected_period: expectedPeriod,
          expected_time: expectedTime,
          repeat_rule: repeatRule,
          planned_for: plannedFor,
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'Something went wrong')
        return
      }

      const activity: PlannedActivity = await res.json()
      onPlanned(activity)
    } catch {
      setError('Context could not connect. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleSuggestion(s: string) {
    setSelectedPreset(s)
    setNote(current => {
      if (!current.trim() || current === selectedPreset) return s
      return current
    })
    inputRef.current?.focus()
  }

  return <Sheet open title={`Add ${tile.label}`} description="Choose what to remember for later." onCancel={onClose}
    action={{ label: loading ? 'Saving…' : 'Add to today’s plan', onClick: () => void handleSubmit(), disabled: loading, wrap: true }}>
    <div style={stack}>
      {tile.suggestions.map(suggestion => <Control key={suggestion} label={suggestion}
        pressed={selectedPreset === suggestion} onClick={() => handleSuggestion(suggestion)} wrap />)}
      <label>Add a detail if helpful
        <input ref={inputRef} value={note} style={field} maxLength={200} onChange={event => {
          setNote(event.target.value)
          if (event.target.value !== selectedPreset) setSelectedPreset('')
        }} />
      </label>
      <TaskScheduleFields period={expectedPeriod} time={expectedTime} repeat={repeatRule}
        onPeriod={setExpectedPeriod} onTime={setExpectedTime} onRepeat={setRepeatRule} />
      {error && <p role="alert">{error}</p>}
    </div>
  </Sheet>
}
