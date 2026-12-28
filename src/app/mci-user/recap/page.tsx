import { Frame } from '@/components/daily-loop/Frame'
import { Journal } from '@/components/participant/Journal'
import { ParticipantNav } from '@/components/participant/Navigation'
import { DaySchedule } from '@/components/participant/DaySchedule'
import { addDays } from '@/lib/unified-calendar'
import { dayData, participant } from '../participant-data'

export default async function RecapPage() {
  const context = await participant()
  const [today, tomorrow] = await Promise.all([
    dayData(context, context.today), dayData(context, addDays(context.today, 1)),
  ])
  const marked = today.items.filter(item => item.status === 'confirmed' ||
    today.events.some(event => item.id === `google:${event.id}` && event.mark_state === 'attended'))
  const firstName = context.profile.display_name.trim().split(/\s+/)[0]
  return <Frame title={firstName ? `Good evening, ${firstName}` : 'Good evening'} back="/mci-user">
    {marked.length > 0 ? <p>Marked today: {marked.map(item => item.title).join(', ')}.</p>
      : <p>Nothing marked done yet today.</p>}
    <Journal recap initialReflection={today.reflection} />
    <DaySchedule title="Tomorrow" items={tomorrow.items} events={tomorrow.events} />
    <p>Your words are saved in your daily reflection.</p>
    <ParticipantNav active="Today" />
  </Frame>
}
