import { Frame } from '@/components/daily-loop/Frame'
import { detailRow, inset } from '@/components/daily-loop/frame-style'
import { Open } from '@/components/participant/Navigation'
import { FlatGroup } from '@/components/participant/FlatList'
import { participant } from '../participant-data'
import tokens from '../../../../docs/handoff/design-tokens.json'

const { color, type } = tokens
const examples = [
  { title: 'Medicine at 9 in the morning', text: 'Open Context to answer.' },
  { title: 'Appointment at 2 in the afternoon', text: 'Open Context to see the details.' },
  { title: 'Reminder from your care partner', text: 'Open Context to see it.' },
]

export default async function NotificationsPage() {
  await participant()
  return <Frame title="How reminders arrive" back="/mci-user/settings">
    <section aria-label="Example lock screen" style={{ ...inset, background: color.text.ink.value, color: color.surface.page.value }}>
      <p style={{ textAlign: 'center' }}>Example lock screen</p>
      <p aria-hidden="true" style={{ textAlign: 'center', fontSize: type.scale.screen.size, fontWeight: type.scale.screen.weight }}>3:04</p>
      {examples.map(example => <article key={example.title}
        style={{ ...inset, background: color.surface.card.value, color: color.text.ink.value, borderRadius: tokens.radius.control }}>
        <p style={{ fontSize: type.scale.bodyText.size }}>Context</p>
        <strong>{example.title}</strong>
        <p>{example.text}</p>
      </article>)}
    </section>
    <section aria-label="What the lock screen can and cannot do" style={detailRow}>
      <FlatGroup title="What the lock screen can and cannot do"><div style={inset}>
          <p>Open Context to answer an appointment or medicine reminder. Some task reminders also show Done and Later.</p>
          <p>Appointment and medicine reminders can name the category, so you can see the details after you open Context.</p>
          <p>Sound depends on your phone and its notification settings.</p>
          <Open href="/mci-user#todays-plan" label="See one inside Context" />
      </div></FlatGroup>
    </section>
  </Frame>
}
