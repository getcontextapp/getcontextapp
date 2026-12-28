'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Advisory, Card, ChoiceGrid, Control } from '@/components/today/primitives'
import type { PlannedActivity } from '@/types'
import { forgetMove, rememberMove } from './MoveUndo'
import { Frame, field, inset, writtenClock, writtenDate } from './Frame'

type Task = Pick<PlannedActivity, 'id' | 'label' | 'note' | 'planned_for' | 'expected_period' | 'expected_time' |
  'reminder_window_start' | 'reminder_window_end'>
type Event = { id: string; title: string; reminder_offset_minutes: number | null }
const dayOptions = [{ value: 'today', label: 'Later today' }, { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'date', label: 'Choose another date' }] as const
const timeOptions = [{ value: 'anytime', label: 'Any time' }, { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' }, { value: 'specific', label: 'Choose a specific time' }] as const
const offsets = [{ value: '15', label: '15 minutes before' }, { value: '30', label: '30 minutes before' },
  { value: '60', label: '1 hour before' }, { value: '120', label: '2 hours before' },
  { value: '1440', label: 'The night before' }] as const
type Day = typeof dayOptions[number]['value']
type Time = typeof timeOptions[number]['value']
type Offset = typeof offsets[number]['value']

function shortTime(value: string | null | undefined) {
  return value?.slice(0, 5) ?? null
}

export function MoveScreen(props: { task: Task; today: string } | { event: Event }) {
  const router = useRouter()
  const task = 'task' in props ? props.task : null
  const today = 'today' in props ? props.today : ''
  const event = 'event' in props ? props.event : null
  const back = event ? `/mci-user/appointments/${encodeURIComponent(event.id)}` : '/mci-user'
  const [day, setDay] = useState<Day | null>(null)
  const [time, setTime] = useState<Time | null>(null)
  const [customDate, setCustomDate] = useState('')
  const [customTime, setCustomTime] = useState('')
  const [step, setStep] = useState<'day' | 'time'>('day')
  const [offset, setOffset] = useState<Offset | null>(null)
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const busy = useRef(false)
  const date = day === 'date' ? customDate : day === 'tomorrow'
    ? new Date(Date.parse(today) + 86_400_000).toISOString().slice(0, 10) : today

  async function apply(undo = false) {
    if (busy.current) return
    const chosenOffset = undo ? event?.reminder_offset_minutes : Number(offset)
    if (event ? !chosenOffset : !task || !time || !date || (time === 'specific' && !customTime)) return
    const previous = task ? {
      planned_for: task.planned_for, expected_period: task.expected_period, expected_time: shortTime(task.expected_time),
      reminder_window_start: shortTime(task.reminder_window_start), reminder_window_end: shortTime(task.reminder_window_end),
    } : null
    const schedule = undo ? previous : { planned_for: time === 'anytime' ? today : date, expected_period: time === 'specific' ? 'anytime' : time, expected_time: time === 'specific' ? customTime : null }
    busy.current = true
    setPending(true)
    setError('')
    try {
      const response = await fetch(event ? '/api/calendar/reminder' : '/api/planned-activities', {
        method: event ? 'POST' : 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event ? { event_id: event.id, offset_minutes: chosenOffset }
          : { id: task?.id, action: 'update', ...schedule }),
      })
      if (!response.ok) throw new Error()
      if (undo) {
        if (task) forgetMove()
        setResult('Restored the previous time.')
      }
      else if (event) setResult(`Reminder set. ${offsets.find(option => option.value === offset)?.label}.`)
      else {
        const [hours, minutes] = customTime.split(':').map(Number)
        const timing = time === 'specific' ? `at ${writtenClock(hours, minutes)}` : time === 'anytime' ? 'at any time' : `in the ${time}`
        const message = `Moved to ${writtenDate(time === 'anytime' ? today : date)} ${timing}.`
        if (task && previous) rememberMove({ id: task.id, day: today, message, schedule: previous })
        setResult(message)
      }
    } catch {
      setError('Context could not change the time. Please try again.')
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return <Frame title={event ? 'Move reminder' : 'Choose a new time'} back={back}>
    <Card title={event?.title ?? (task?.note || task?.label || 'Plan')}>
      <div style={inset}>
        {result ? <>
          <Advisory message={result} limit={event ? 'Your Google calendar stays the same.' : 'The rest of your plan stays the same.'} />
          {result !== 'Restored the previous time.' && (task || event?.reminder_offset_minutes) &&
            <Control label="Undo" disabled={pending} onClick={() => void apply(true)} />}
          <Control label={event ? 'Back to appointment' : 'Back to Today'} onClick={() => { router.push(back); router.refresh() }} />
        </> : event ? <>
          <h3>When should Context remind you?</h3>
          <ChoiceGrid label="When should Context remind you?" options={offsets} selected={offset} onSelect={setOffset} />
          <Advisory message="You can change when Context reminds you." limit="Your Google calendar stays the same." />
          <Control label="Save reminder" variant="hero" disabled={!offset || pending} onClick={() => void apply()} />
        </> : step === 'day' ? <>
          <h3>Which day?</h3>
          <ChoiceGrid label="Which day?" options={dayOptions} columns={3} selected={day} onSelect={setDay} />
          {day === 'date' && <label>Date <input autoFocus style={field} type="date" min={today} value={customDate}
            onChange={e => setCustomDate(e.target.value)} /></label>}
          <Control label="Continue" variant="hero" disabled={!day || !date || date < today} onClick={() => setStep('time')} />
        </> : <>
          <h3>What time?</h3>
          <ChoiceGrid label="What time?" options={timeOptions} selected={time} onSelect={setTime} />
          {time === 'specific' && <label>Time <input autoFocus style={field} type="time" value={customTime}
            onChange={e => setCustomTime(e.target.value)} /></label>}
          {time === 'anytime' && day !== 'today' && <p>Any time puts this plan back on today without a fixed hour.</p>}
          <Control label="Move it" variant="hero" disabled={pending || !time || (time === 'specific' && !customTime)} onClick={() => void apply()} />
          <Control label="Change day" disabled={pending} onClick={() => setStep('day')} />
        </>}
        {error && <p role="alert">{error}</p>}
      </div>
    </Card>
  </Frame>
}
