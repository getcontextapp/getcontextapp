import { Frame } from '@/components/daily-loop/Frame'
import { Journal } from '@/components/participant/Journal'
import { participant } from '../participant-data'

export default async function JournalPage() {
  const { profile, today } = await participant()
  return <Frame title="Your notes" back="/mci-user/find"><Journal profileId={profile.id} today={today} /></Frame>
}
