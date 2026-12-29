import { Frame } from '@/components/daily-loop/Frame'
import { writtenClock } from '@/components/daily-loop/frame-style'
import { Calm } from '@/components/participant/Calm'
import { dayData, participant } from '../participant-data'

export default async function CalmPage() {
  const context = await participant()
  const data = await dayData(context, context.today)
  const tasks = data.items.flatMap(item => {
    const plan = data.plans.find(plan => item.id === `context:${plan.id}`)
    if (!plan || !['planned', 'not_now'].includes(plan.status)) return []
    const [hour, minute] = item.sortTime.split(':').map(Number)
    return [{ id: plan.id, title: item.title, time: item.allDay ? item.timeLabel.replace('Anytime', 'Any time') : writtenClock(hour, minute),
      running: plan.mark_state === 'in_progress' }]
  }).sort((left, right) => Number(right.running) - Number(left.running))
  return <Frame title="One thing at a time." back="/mci-user">
    {data.incomplete && <p role="status">Some plans could not be loaded.</p>}
    <Calm tasks={tasks} />
  </Frame>
}
