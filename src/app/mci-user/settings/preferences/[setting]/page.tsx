import { notFound } from 'next/navigation'
import { Frame } from '@/components/daily-loop/Frame'
import { FlatGroup, FlatRow } from '@/components/participant/FlatList'
import { EditPreference, type Setting } from '@/components/participant/Settings'
import { careContact, participant } from '../../../participant-data'

const settings = '/mci-user/settings'
const titles: Record<string, string> = {
  schedule: 'When Context messages you', quiet: 'Quiet times', sound: 'Sound with every reminder',
  summary: 'Daily summary time', 'follow-up': 'Follow-up reminders', mobile: 'Mobile number',
  name: 'Your name', 'calendar-access': 'Calendar management',
}

export default async function PreferencePage({ params }: { params: Promise<{ setting: string }> }) {
  const context = await participant()
  const { setting } = await params
  if (!Object.hasOwn(titles, setting)) notFound()
  const contact = setting === 'calendar-access' ? await careContact(context) : null
  if (setting === 'calendar-access' && !contact) notFound()

  return <Frame title={titles[setting]} back={['summary', 'follow-up'].includes(setting) ? settings + '/preferences/schedule' : settings}>
    {setting === 'schedule' ? <FlatGroup title="Message timing">
      <FlatRow title="Daily summary time" description="Choose when the daily summary goes out." href={settings + '/preferences/summary'} />
      <FlatRow title="Follow-up reminders" description="Choose how long Context waits before checking again." href={settings + '/preferences/follow-up'} />
    </FlatGroup> : setting === 'quiet' ? <p>Context’s scheduled task reminders pause after 8pm and before 7am. Use your device’s quiet time settings to mute other notifications.</p>
      : setting === 'sound' ? <p>Reminder sounds follow your phone’s notification and sound settings.</p>
      : <EditPreference setting={setting as Setting} carePartner={contact?.name} profile={context.profile} />}
  </Frame>
}
