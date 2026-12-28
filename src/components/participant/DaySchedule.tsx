'use client'

import { Band, BandCard, Card, DayTimeline, EmptyBand, Row, type BandTone } from '@/components/today/primitives'
import type { UnifiedCalendarItem } from '@/lib/unified-calendar'
import type { CalendarEvent } from '@/types'
import { writtenClock } from '@/components/daily-loop/frame-style'

export function DaySchedule({ title, items, events, past = false }: {
  title: string; items: UnifiedCalendarItem[]; events: CalendarEvent[]; past?: boolean
}) {
  const marks = new Map(events.map(event => [`google:${event.id}`, event.mark_state]))
  const isMarked = (item: UnifiedCalendarItem) =>
    item.status === 'confirmed' || marks.get(item.id) === 'attended' || marks.get(item.id) === 'did_not_attend'
  const remaining = past ? items.filter(item => !isMarked(item)) : items
  const groups: { label: string; tone: BandTone; items: UnifiedCalendarItem[] }[] = [
    ...(past ? [{ label: 'Marked that day', tone: 'completed' as const, items: items.filter(isMarked) }] : []),
    { label: 'At a time', tone: 'upcoming', items: remaining.filter(item => !item.allDay) },
    { label: 'Any time', tone: 'later', items: remaining.filter(item => item.allDay) },
  ]
  return <Card title={title}><DayTimeline>
    {groups.filter(group => group.items.length).map(group => <Band key={group.tone} tone={group.tone} label={group.label}>
      {group.items.map(item => {
        const [hour, minute] = item.sortTime.split(':').map(Number)
        const mark = marks.get(item.id)
        const outcome = mark === 'attended' ? 'Marked yes' : mark === 'did_not_attend' ? 'Marked no' : item.status === 'confirmed' ? 'Marked done' : null
        return <BandCard key={item.id} tone={group.tone} answered={isMarked(item)}><Row timeline title={item.title}
          time={item.allDay ? item.timeLabel.replace('Anytime', 'Any time') : writtenClock(hour, minute)}
          timeFixed={!item.allDay}
          source={item.source === 'google' ? { kind: 'appointment', label: 'Your Google calendar' } : undefined}
          description={[item.location, outcome].filter(Boolean).join(' · ') || undefined}
        /></BandCard>
      })}
    </Band>)}
    {!items.length && <EmptyBand tone="upcoming">Nothing planned for this day.</EmptyBand>}
  </DayTimeline></Card>
}
