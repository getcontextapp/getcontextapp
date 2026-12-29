import { Frame } from '@/components/daily-loop/Frame'
import { SavedPhotos } from '@/components/participant/SavedPhotos'
import { participant } from '../../participant-data'

export default async function SavedPhotosPage() {
  await participant()
  return <Frame title="Your photographs" back="/mci-user/settings"><SavedPhotos /></Frame>
}
