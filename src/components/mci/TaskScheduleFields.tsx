'use client'

import { REPEAT_LABELS } from '@/lib/task-scheduling'
import { ChoiceGrid } from '@/components/today/primitives'
import { field, stack, writtenClock } from '@/components/daily-loop/frame-style'
import type { ExpectedPeriod, RepeatRule } from '@/types'

const periods = [
  { value: 'anytime', label: 'Any time' }, { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' }, { value: 'evening', label: 'Evening' },
] as const
const times = ['08:00', '10:00', '12:00', '15:00', '18:00'].map(value => {
  const [hour, minute] = value.split(':').map(Number)
  return { value, label: writtenClock(hour, minute) }
})

export default function TaskScheduleFields({ period, time, windowStart, windowEnd, onWindowStart, onWindowEnd,
  repeat, onPeriod, onTime, onRepeat }: {
  period: ExpectedPeriod; time: string | null; windowStart?: string | null; windowEnd?: string | null
  onWindowStart?: (value: string | null) => void; onWindowEnd?: (value: string | null) => void
  repeat: RepeatRule; onPeriod: (value: ExpectedPeriod) => void; onTime: (value: string | null) => void
  onRepeat: (value: RepeatRule) => void
}) {
  return <div style={stack}>
    <p>When should Context bring this back?</p>
    <ChoiceGrid label="Part of the day" options={periods} selected={time ? null : period}
      onSelect={value => { onPeriod(value); onTime(null) }} />
    <ChoiceGrid label="Specific time" options={times} selected={time} onSelect={onTime} />
    <label>More times <input type="time" style={field} value={time?.slice(0, 5) ?? ''}
      onChange={event => onTime(event.target.value || null)} /></label>
    {windowStart && windowEnd && onWindowStart && onWindowEnd && <fieldset style={stack}>
      <legend>Reminder window</legend>
      <label>Start <input type="time" style={field} value={windowStart.slice(0, 5)} onChange={event => onWindowStart(event.target.value || null)} /></label>
      <label>End <input type="time" style={field} value={windowEnd.slice(0, 5)} onChange={event => onWindowEnd(event.target.value || null)} /></label>
    </fieldset>}
    <label>Repeat <select style={field} value={repeat} onChange={event => onRepeat(event.target.value as RepeatRule)}>
      {Object.entries(REPEAT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
  </div>
}
