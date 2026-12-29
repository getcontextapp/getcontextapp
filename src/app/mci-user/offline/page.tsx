import { redirect } from 'next/navigation'

export default function OfflinePage() {
  redirect('/mci-user?sync=1')
}
