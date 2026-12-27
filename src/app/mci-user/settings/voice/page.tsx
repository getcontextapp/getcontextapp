import { Frame } from '@/components/daily-loop/Frame'
import { inset, writtenClock } from '@/components/daily-loop/frame-style'
import { VoiceSettings } from '@/components/participant/VoiceSettings'
import { Card } from '@/components/today/primitives'
import { dayData, participant } from '../../participant-data'

export default async function VoicePage() {
  const context = await participant()
  const { items } = await dayData(context, context.today)
  const day = items.map(item => {
    const [hour, minute] = item.sortTime.split(':').map(Number)
    return item.allDay ? item.title : `${item.title} at ${writtenClock(hour, minute)}`
  }).join('. ')
  return <Frame title="Speaking to Context" back="/mci-user/settings">
    <Card title="How it works"><div style={inset}><p>Choose Speak instead on Add. Check the words before you save anything.</p></div></Card>
    <VoiceSettings day={day || 'There is nothing planned for today.'} />
    <Card title="If it is not hearing you"><div style={inset}><p>Try a quiet room, speak a little more slowly, or type your words instead.</p></div></Card>
  </Frame>
}
