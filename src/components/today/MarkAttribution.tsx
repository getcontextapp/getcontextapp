import tokens from '../../../docs/handoff/design-tokens.json'
import type { CalendarEvent, PlannedActivity } from '@/types'

export type MarkAuthor = { id?: string | null; name?: string | null }

export function taskMarkAuthor(task: PlannedActivity): MarkAuthor {
  return { id: task.status_changed_by, name: task.status_changed_by_name }
}

export function appointmentMarkAuthor(event: CalendarEvent): MarkAuthor {
  return { id: event.marked_by, name: event.marked_by_name }
}

export function MarkAttribution({ author }: { author: MarkAuthor }) {
  const { color, card, target, space } = tokens
  return <span style={{ display: 'block', fontSize: card.type.detail.size, lineHeight: card.type.detail.lineHeight,
    color: color.text.muted.value, overflowWrap: 'anywhere' }}>
    {!author.name ? 'Author unknown' : <>Marked by {author.id
      ? <a href={`/profiles/${encodeURIComponent(author.id)}`} style={{ display: 'inline-flex', alignItems: 'center',
        minHeight: target.standard, minWidth: target.standard, paddingInline: space.bandHeaderGap,
        color: color.text.link.value, textDecoration: 'underline' }}>{author.name}</a>
      : author.name}</>}
  </span>
}
