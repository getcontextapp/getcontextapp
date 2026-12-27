import { Frame } from '@/components/daily-loop/Frame'
import { CalendarConnection } from '@/components/participant/CalendarConnection'
import { Open } from '@/components/participant/Navigation'
import { getCalendarDashboardData } from '@/lib/calendar-sync'
import { participant } from '../../participant-data'

export default async function ConnectPage() {
  const context = await participant()
  const { connection, enabled } = await getCalendarDashboardData(context.supabase, context.profile, 70, false)
  return <Frame title="Your calendars and lists" back="/mci-user/settings">
    <CalendarConnection connection={connection} enabled={enabled} timeZone={context.profile.timezone} />
    <Open href="/mci-user/calendar" label="Open your calendar" />
    <Open href="/mci-user/add" label="Add a plan in Context" />
  </Frame>
}
