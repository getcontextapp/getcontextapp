import { Frame } from '@/components/daily-loop/Frame'
import { HouseholdInvite } from '@/components/participant/HouseholdInvite'
import { APP_URL } from '@/lib/sms'
import { careContact, participant } from '../../participant-data'

export default async function InvitePage() {
  const context = await participant()
  const [contact, household] = await Promise.all([
    careContact(context),
    context.supabase.from('households').select('join_code').eq('id', context.profile.household_id).single(),
  ])
  return <Frame title="Invite someone to help" back="/mci-user/settings">
    {contact ? <p>{contact.name} is already connected to your household.</p>
      : household.data?.join_code ? <HouseholdInvite sender={context.profile.display_name} code={household.data.join_code} origin={APP_URL} />
        : <p>Context could not load your invitation. Please try again.</p>}
  </Frame>
}
