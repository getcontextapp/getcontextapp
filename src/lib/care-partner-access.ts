import type { SupabaseClient } from '@supabase/supabase-js'
import { getLinkedMciProfile } from '@/lib/household-links'
import type { Profile } from '@/types'

/** Which switch on the participant's profile a care partner needs for this act. */
export type ParticipantCapability = 'schedule' | 'marking'

export function canActForParticipant(
  currentProfile: Profile,
  participantProfile: Profile,
  capability: ParticipantCapability = 'schedule',
) {
  if (currentProfile.role === 'mci_user') return currentProfile.id === participantProfile.id
  if (currentProfile.role !== 'care_partner') return false
  if (currentProfile.household_id !== participantProfile.household_id) return false
  if (participantProfile.role !== 'mci_user') return false
  // Changing someone's schedule and recording what they did are different acts
  // and carry different switches.
  return capability === 'marking'
    ? participantProfile.care_partner_marking === true
    : participantProfile.care_partner_calendar_management === true
}

export function canManageParticipantSchedule(currentProfile: Profile, participantProfile: Profile) {
  return canActForParticipant(currentProfile, participantProfile, 'schedule')
}

export async function resolveParticipantScheduleOwner(
  supabase: SupabaseClient,
  currentProfile: Profile,
  ownerProfileId?: string | null,
  requireManage = false,
  capability: ParticipantCapability = 'schedule',
) {
  const owner = currentProfile.role === 'mci_user'
    ? currentProfile
    : await getLinkedMciProfile(supabase, currentProfile.household_id, currentProfile.id)

  if (!owner || (ownerProfileId && ownerProfileId !== owner.id)) return null
  if (requireManage && !canActForParticipant(currentProfile, owner, capability)) return null
  return owner
}
