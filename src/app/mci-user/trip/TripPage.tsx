import { Frame } from '@/components/daily-loop/Frame'
import { writtenClock } from '@/components/daily-loop/frame-style'
import { Trip, type TripStop } from '@/components/participant/Trip'
import { ParticipantNav } from '@/components/participant/Navigation'
import { todayItemDomId } from '@/lib/today-view'
import { dayData, participant } from '../participant-data'

export async function TripPage({ stops, now = false }: { stops?: string; now?: boolean }) {
  const context = await participant()
  const data = await dayData(context, context.today)
  const events = new Map(data.events.map(event => [`google:${event.id}`, event]))
  const options: TripStop[] = data.items.map(item => {
    const event = events.get(item.id)
    const id = item.id.split(':')[1]
    const [hour, minute] = item.sortTime.split(':').map(Number)
    return {
      id: item.id, title: item.title, time: item.allDay ? item.timeLabel.replace('Anytime', 'Any time') : writtenClock(hour, minute),
      complete: item.status === 'confirmed' || event?.mark_state === 'attended' || event?.mark_state === 'did_not_attend',
      place: item.location ?? undefined,
      href: event ? `/mci-user/appointments/${encodeURIComponent(id)}` : `/mci-user#${todayItemDomId('task', id)}`,
    }
  })
  const allowed = new Set(options.map(item => item.id))
  const selected = typeof stops === 'string' ? [...new Set(stops.split(',').slice(0, 50))].filter(id => allowed.has(id)) : []
  return <Frame title={now ? 'While you are out' : 'Plan a trip'} back={now ? `/mci-user/trip?stops=${encodeURIComponent(selected.join(','))}` : '/mci-user'}>
    {data.incomplete && <p role="status">Some of today’s plans could not be loaded.</p>}
    <Trip options={options} selected={selected} now={now} />
    <ParticipantNav active="Today" />
  </Frame>
}
