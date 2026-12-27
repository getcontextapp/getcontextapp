import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Open, ParticipantNav } from '@/components/participant/Navigation'
import { ReminderPreferences, SignOut } from '@/components/participant/Settings'
import { Card } from '@/components/today/primitives'
import { careContact, participant } from '../participant-data'

export default async function SettingsPage() {
  const context = await participant()
  const contact = await careContact(context)
  const { id, display_name, daily_summary_time, reminder_gap_minutes, phone_e164, care_partner_calendar_management } = context.profile
  return <Frame title="Settings" back="/mci-user/find">
    <ReminderPreferences profile={{ id, display_name, daily_summary_time, reminder_gap_minutes, phone_e164, care_partner_calendar_management }} carePartner={contact?.name} />
    <Card title="Seeing and hearing"><div style={inset}>
      <p>Change text size using your browser or device settings. Reminder sounds follow your device settings.</p>
      <Open href="/mci-user/notifications" label="How reminders arrive" />
    </div></Card>
    <Card id="people" title="People"><div style={inset}><p>{contact ? `${contact.name} is your care partner.` : 'No care partner is connected.'}</p>
      {!contact && <Open href="/mci-user/settings/invite" label="Invite someone to help" />}</div></Card>
    <Card title="Calendars and your words"><div style={inset}>
      <Open href="/mci-user/settings/connect" label="Your calendars and lists" />
      <Open href="/mci-user/settings/your-words" label="Everything you have saved" />
      <Open href="/mci-user/settings/texts" label="Your text messages" />
      <Open href="/mci-user/journal" label="Your notes" />
      <Open href="/mci-user/settings/consent" label="What Context keeps" />
    </div></Card>
    <Card title="One thing at a time"><div style={inset}><Open href="/mci-user/calm" label="Open Calm mode" /></div></Card>
    <Card title="Speaking and account"><div style={inset}>
      <Open href="/mci-user/settings/voice" label="Speaking to Context" />
      <Open href="/mci-user/settings/close" label="Close your account" />
      <Open href="/mci-user/settings/after" label="If something happens to you" />
    </div></Card>
    <SignOut />
    <ParticipantNav active="Find" />
  </Frame>
}
