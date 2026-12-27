import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { DaySchedule } from '@/components/participant/DaySchedule'
import { Journal } from '@/components/participant/Journal'
import { Open, ParticipantNav } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'
import { addDays } from '@/lib/unified-calendar'
import { dayData, participant } from '../participant-data'

export default async function RecapPage() {
  const context = await participant()
  const tomorrowKey = addDays(context.today, 1)
  const [today, tomorrow] = await Promise.all([dayData(context, context.today), dayData(context, tomorrowKey)])
  const marked = today.items.filter(item => item.status === 'confirmed' ||
    today.events.some(event => item.id === `google:${event.id}` && event.mark_state === 'attended'))
  const preparation = tomorrow.plans.filter(plan => (plan.preparation_minutes ?? 0) > 0 && plan.status === 'planned')
  return <Frame title="Your day" back="/mci-user">
    <Card title="Today so far"><div style={inset}>
      {marked.length ? <ul>{marked.map(item => <li key={item.id}>{item.title}</li>)}</ul> : <p>Nothing marked done yet today.</p>}
      <Open href={`/mci-user/day?date=${context.today}`} label="See the whole day" />
    </div></Card>
    <Journal profileId={context.profile.id} today={context.today} recap />
    <DaySchedule title="Tomorrow" items={tomorrow.items} events={tomorrow.events} />
    {preparation.length > 0 && <Card title="Worth doing tonight"><ul style={inset}>
      {preparation.map(plan => <li key={plan.id}>Get ready for {plan.note || plan.label}</li>)}
    </ul></Card>}
    <p>Goodnight. You can come back to this whenever you like.</p>
    <ParticipantNav active="Today" />
  </Frame>
}
