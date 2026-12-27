import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Open } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'
import { participant } from '../participant-data'

export default async function NotificationsPage() {
  await participant()
  return <Frame title="How reminders arrive" back="/mci-user/settings">
    <Card title="Examples of reminders"><div style={inset}>
      <p>Medicine at 9 in the morning. Open Context to answer.</p>
      <p>Appointment at 2 in the afternoon. Leave by 1:25 in the afternoon.</p>
      <p>Reminder from your care partner. Open Context to see it.</p>
    </div></Card>
    <Card title="What the lock screen can and cannot do"><div style={inset}>
      <p>Open Context to answer an appointment or medicine reminder. Some task reminders also show Done and Later.</p>
      <p>Appointment and medicine reminders can name the category, so you can see the details after you open Context.</p>
      <p>Sound depends on your phone and its notification settings.</p>
      <Open href="/mci-user#todays-plan" label="See one inside Context" />
    </div></Card>
  </Frame>
}
