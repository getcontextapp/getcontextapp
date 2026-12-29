import { Frame } from '@/components/daily-loop/Frame'
import { writtenClock } from '@/components/daily-loop/frame-style'
import { VoiceSettings } from '@/components/participant/VoiceSettings'
import { FlatGroup } from '@/components/participant/FlatList'
import tokens from '../../../../../docs/handoff/design-tokens.json'
import { dayData, participant } from '../../participant-data'

export default async function VoicePage() {
  const context = await participant()
  const { items } = await dayData(context, context.today)
  const day = items.map(item => {
    const [hour, minute] = item.sortTime.split(':').map(Number)
    return item.allDay ? item.title : `${item.title} at ${writtenClock(hour, minute)}`
  }).join('. ')
  return <Frame title="Speaking to Context" back="/mci-user/settings">
    <div style={{ marginInline: -tokens.space.pageGutter }}>
      <FlatGroup title="How it works">
        <p style={{ padding: tokens.space.pageGutter }}>Choose Speak instead wherever you can add words by voice. Say it the way you would say it to a person. Context writes it down and shows you the words before saving.</p>
      </FlatGroup>
      <VoiceSettings day={day || 'There is nothing planned for today.'} />
      <FlatGroup title="If it is not hearing you">
        <p style={{ padding: tokens.space.pageGutter }}>Speaking a little more slowly helps. A quiet room helps too. If the words keep coming out wrong, you can type instead.</p>
      </FlatGroup>
    </div>
  </Frame>
}
