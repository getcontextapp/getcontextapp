import tokens from '../../../docs/handoff/design-tokens.json'
import type { CalendarEvent, PlannedActivity } from '@/types'

export type MarkAuthor = { name?: string | null }

export function taskMarkAuthor(task: PlannedActivity): MarkAuthor {
  return { name: task.status_changed_by_name }
}

export function appointmentMarkAuthor(event: CalendarEvent): MarkAuthor {
  return { name: event.marked_by_name }
}

export function MarkAttribution({ author }: { author: MarkAuthor }) {
  const { color, card } = tokens
  return <span style={{ display: 'block', fontSize: card.type.detail.size, lineHeight: card.type.detail.lineHeight,
    color: color.text.muted.value, overflowWrap: 'anywhere' }}>
    {author.name == null ? 'Author unknown' : `Marked by ${author.name}`}
  </span>
}
