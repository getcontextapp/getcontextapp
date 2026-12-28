import { Frame } from '@/components/daily-loop/Frame'
import NotificationUpdates from '@/components/notifications/NotificationUpdates'
import { participant } from '../../participant-data'

export default async function RemindersPage() {
  await participant()
  return <Frame title="Should Context remind you?" back="/mci-user/settings">
    <p>Choose whether Context can send reminders to this device.</p>
    <NotificationUpdates preferencesOnly />
  </Frame>
}
