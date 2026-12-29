'use client'

import { useState } from 'react'
import { ChoiceGrid, Control, Sheet } from '@/components/today/primitives'
import { field, stack } from '@/components/daily-loop/frame-style'
import TaskScheduleFields from './TaskScheduleFields'
import type { ExpectedPeriod, PlannedActivity, RepeatRule } from '@/types'

export default function EditTaskSheet({ task, onSaved, onClose, onDelete }: {
  task: PlannedActivity
  onSaved: (task: PlannedActivity, removedTaskIds?: string[]) => void
  onClose: () => void
  onDelete?: (action?: 'delete' | 'remove_today' | 'stop_repeating') => void
}) {
  const [note, setNote] = useState(task.note || task.label)
  const [period, setPeriod] = useState<ExpectedPeriod>(task.expected_period)
  const [time, setTime] = useState<string | null>(task.expected_time?.slice(0, 5) ?? null)
  const [windowStart, setWindowStart] = useState<string | null>(task.reminder_window_start?.slice(0, 5) ?? null)
  const [windowEnd, setWindowEnd] = useState<string | null>(task.reminder_window_end?.slice(0, 5) ?? null)
  const [repeat, setRepeat] = useState<RepeatRule>(task.repeat_rule ?? 'none')
  const [seriesScope, setSeriesScope] = useState<'one' | 'future'>('one')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isRepeatingTask = task.repeat_rule !== 'none'

  async function save() {
    setSaving(true); setError(null)
    try {
      const response = await fetch('/api/planned-activities', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: task.id,
          action: 'update',
          note,
          expected_period: period,
          expected_time: time,
          reminder_window_start: windowStart,
          reminder_window_end: windowEnd,
          repeat_rule: repeat,
          series_scope: seriesScope,
        }),
      })
      const result = await response.json()
      if (!response.ok) return setError(result.error ?? 'Could not save changes.')
      onSaved(result.plannedActivity, result.deleted_planned_activity_ids ?? [])
    } catch {
      setError('Context could not save your changes. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return <Sheet open title="Edit task" description="Change the name or when it comes back." onCancel={onClose}
    action={{ label: saving ? 'Saving…' : 'Save changes', disabled: saving || !note.trim(), onClick: () => void save() }}>
    <div style={stack}>
      <label>Task name <input autoFocus value={note} onChange={event => setNote(event.target.value)} maxLength={160} style={field} /></label>
      <TaskScheduleFields period={period} time={time} windowStart={windowStart} windowEnd={windowEnd} repeat={repeat}
        onPeriod={setPeriod} onTime={value => { setTime(value); setWindowStart(null); setWindowEnd(null) }}
        onWindowStart={setWindowStart} onWindowEnd={setWindowEnd} onRepeat={setRepeat} />
      {isRepeatingTask && <>
        <p>Apply changes to</p>
        <ChoiceGrid label="Apply changes to" selected={seriesScope} options={[
          { value: 'one', label: 'This task only' }, { value: 'future', label: 'This and future' },
        ] as const} onSelect={setSeriesScope} />
        {onDelete && <Control label="Remove from today" disabled={saving} onClick={() => onDelete('remove_today')} />}
        {onDelete && <Control label="Stop repeating" disabled={saving} onClick={() => onDelete('stop_repeating')} />}
      </>}
      {!isRepeatingTask && onDelete && <Control label="Delete task" disabled={saving} onClick={() => onDelete('delete')} />}
      {error && <p role="alert">{error}</p>}
    </div>
  </Sheet>
}
