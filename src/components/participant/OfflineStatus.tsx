'use client'

import { Card, Control } from '@/components/today/primitives'
import { inset } from '@/components/daily-loop/frame-style'
import type { CalendarEvent, PlannedActivity } from '@/types'
import { useOfflineMarks } from './offline-actions'

export function OfflineStatus({ state, tasks, events, always = false }: { state: ReturnType<typeof useOfflineMarks>; tasks: PlannedActivity[]; events: CalendarEvent[]; always?: boolean }) {
  const { online, pending, error, retry, cancel } = state
  const titleFor = (item: typeof pending[number]) => item.kind === 'task'
    ? tasks.find(task => task.id === item.id)?.label ?? 'Task change'
    : events.find(event => event.id === item.id)?.title ?? 'Appointment answer'
  if (online && !pending.length && !error && !always) return null
  return <Card title={online ? 'Sync status' : 'No connection'}><div style={inset}>
    <p role="status">{online ? pending.length ? 'Your changes are waiting to send.' : 'You are online.' :
      'You can see the day already open. Marks you make here wait in this browser until they can be sent.'}</p>
    {pending.length > 0 && <>
      <h3>Waiting to send</h3>
      <ul>{pending.map(item => <li key={item.key} style={inset}>
        <span>{titleFor(item)}</span>
        {(!online || error) && <Control label="Cancel waiting change" name={`Cancel waiting change for ${titleFor(item)}`}
          onClick={() => cancel(item)} />}
      </li>)}</ul>
    </>}
    {error && <p role="alert">{error}</p>}
    {online && error && pending.length > 0 && <Control label="Try sending again" onClick={retry} />}
    {!online && <p>New calendar items and routes that are not open may be unavailable until you reconnect.</p>}
  </div></Card>
}
