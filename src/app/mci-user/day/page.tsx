import { notFound } from 'next/navigation'
import { addDays } from '@/lib/unified-calendar'
import { inset } from '@/components/daily-loop/frame-style'
import { Frame } from '@/components/daily-loop/Frame'
import { FlatGroup } from '@/components/participant/FlatList'
import { Open, ParticipantNav } from '@/components/participant/Navigation'
import { DaySchedule } from '@/components/participant/DaySchedule'
import { DayNavigation } from '@/components/participant/DayNavigation'
import { dayData, participant } from '../participant-data'

export default async function DayPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const context = await participant()
  const key = (await searchParams).date ?? addDays(context.today, -1)
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) notFound()
  const date = new Date(`${key}T12:00:00Z`)
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== key) notFound()
  const title = new Intl.DateTimeFormat('en', { dateStyle: 'full', timeZone: 'UTC' }).format(date)
  const data = await dayData(context, key)
  return <Frame title={title} back="/mci-user/calendar" headerAction={<Open href="/mci-user" label="Go to today" />}>
    <DayNavigation previous={addDays(key, -1)} next={addDays(key, 1)} />
    {data.incomplete && <p role="status">Some plans or notes could not be loaded.</p>}
    <DaySchedule title="Plans for this day" items={data.items} events={data.events} past={key < context.today} />
    {data.reflection && <FlatGroup title="What you wrote"><blockquote className="whitespace-pre-wrap" style={inset}>{data.reflection.raw_input}</blockquote></FlatGroup>}
    <ParticipantNav active="Find" />
  </Frame>
}
