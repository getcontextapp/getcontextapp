import { Frame } from '@/components/daily-loop/Frame'
import { FlatGroup, FlatRow } from '@/components/participant/FlatList'
import { SignOut, TextMessageSwitch } from '@/components/participant/Settings'
import { careContact, participant } from '../participant-data'
import tokens from '../../../../docs/handoff/design-tokens.json'

const settings = '/mci-user/settings'
const preference = (name: string) => `${settings}/preferences/${name}`

export default async function SettingsPage() {
  const context = await participant()
  const contact = await careContact(context)
  const hasPhone = Boolean(context.profile.phone_e164)
  return <Frame title="Settings" back="/mci-user">
    <div style={{ marginInline: -tokens.space.pageGutter }}>
      <FlatGroup title="Reminders">
        <FlatRow title="When Context messages you" description="Morning, midday and evening" href={preference('schedule')} />
        <FlatRow title="Quiet times" description="After 8pm and before 7am" href={preference('quiet')} />
        {hasPhone
          ? <FlatRow title="Text messages" description="As well as reminders on this phone." action={<TextMessageSwitch />} />
          : <FlatRow title="Text messages" description="Add a mobile number to get reminders by text." href={preference('mobile')} />}
      </FlatGroup>
      <FlatGroup title="Seeing and hearing">
        <FlatRow title="Text size" description="Context follows the size set on your phone" />
        <FlatRow title="Sound with every reminder" description="Use sound settings on your phone" href={preference('sound')} />
      </FlatGroup>
      <FlatGroup title="People">
        <FlatRow title={contact?.name ?? 'Care partner'} description={contact ? 'Your care partner.' : 'No care partner is connected.'}
          href={contact ? undefined : settings + '/invite'} />
        {contact && <FlatRow title={`What ${contact.name} can do`} description="Manage their calendar access" href={preference('calendar-access')} />}
      </FlatGroup>
      <FlatGroup title="Putting things in">
        <FlatRow title="Speaking to Context" description="How it works, and settings" href={settings + '/voice'} />
      </FlatGroup>
      <FlatGroup title="Calendars and lists">
        <FlatRow title="Your calendars and lists" description="View your calendar and linked account" href="/mci-user/calendar" />
      </FlatGroup>
      <FlatGroup title="Your words">
        <FlatRow title="Your photographs" description="Open or delete the photos you kept" href={settings + '/photos'} />
        <FlatRow title="Your notes" description="Read what you wrote" href="/mci-user/journal" />
        <FlatRow title="What Context keeps" description="Read how Context uses your data" href="/privacy" />
        <FlatRow title="If something happens to you" description="Ask Context about planning ahead" href={settings + '/after'} />
      </FlatGroup>
      <FlatGroup title="Messages">
        <FlatRow title="Mobile number" description="Manage the number for your text messages" href={preference('mobile')} />
        <FlatRow title="Set up reminders" description="Choose how reminders reach this phone" href={settings + '/reminders'} />
        <FlatRow title="How reminders arrive" description="And what they cannot do" href="/mci-user/notifications" />
        <FlatRow title="One thing at a time" description="Calm mode" href="/mci-user/calm" />
      </FlatGroup>
      <FlatGroup title="Account">
        <FlatRow title="Your plan" href="/mci-user/settings/plan" />
        <FlatRow title="Your name" href={preference('name')} />
        <FlatRow title="Close your account" href={settings + '/close'} />
      </FlatGroup>
    </div>
    <SignOut />
  </Frame>
}
