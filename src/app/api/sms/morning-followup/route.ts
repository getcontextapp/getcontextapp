import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { sendSMS } from '@/lib/twilio'
import { buildCarePartnerNoResponse, buildMorningFollowup, logSmsMessage } from '@/lib/sms'
import { getUtcRangeForLocalDay } from '@/lib/dates'
import { getCarePartnersForHousehold, getMciProfilesForSms } from '@/lib/household-links'
import { trackEvent } from '@/lib/analytics'
import { shouldSendCarePartnerAlert, shouldSendMorningFollowup } from '@/lib/sms-followup'
import type { SmsReadyProfile } from '@/lib/household-links'
import type { Profile } from '@/types'
import { hasValidCronAuth } from '@/lib/cron-auth'


function localHour(profile: Pick<Profile, 'timezone'>) {
  return Number(new Date().toLocaleString('en-US', {
    timeZone: profile.timezone || undefined,
    hour: 'numeric',
    hour12: false,
  }))
}

async function hasMorningEngagement(
  supabase: ReturnType<typeof createServiceClient>,
  profile: SmsReadyProfile,
) {
  const range = getUtcRangeForLocalDay(new Date(), profile.timezone)
  const [inboundResult, participantEventResult] = await Promise.all([
    supabase
      .from('sms_messages')
      .select('id')
      .eq('profile_id', profile.id)
      .eq('direction', 'inbound')
      .gte('created_at', range.start)
      .lt('created_at', range.end)
      .limit(1)
      .maybeSingle(),
    supabase
      .from('analytics_events')
      .select('id')
      .eq('profile_id', profile.id)
      .in('event_name', [
        'mci_dashboard_viewed',
        'natural_language_plan_saved',
        'natural_language_exact_note_saved',
        'timeline_event_saved',
        'planned_activity_confirmed',
        'planned_activity_not_now',
        'planned_activity_moved',
        'activity_logged',
        'reflection_saved',
        'reentry_recall_requested',
        'recovery_opened',
      ])
      .gte('created_at', range.start)
      .lt('created_at', range.end)
      .limit(1)
      .maybeSingle(),
  ])

  const lookupError = inboundResult.error || participantEventResult.error
  if (lookupError) {
    console.error('[Morning follow-up] Engagement lookup failed:', lookupError.message)
    return true
  }

  return Boolean(inboundResult.data || participantEventResult.data)
}

async function hasPurposeToday(
  supabase: ReturnType<typeof createServiceClient>,
  profile: Profile,
  purpose: string,
) {
  const range = getUtcRangeForLocalDay(new Date(), profile.timezone)
  const { data: message, error } = await supabase
    .from('sms_messages')
    .select('id')
    .eq('profile_id', profile.id)
    .eq('purpose', purpose)
    .gte('created_at', range.start)
    .lt('created_at', range.end)
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('[Morning follow-up] Duplicate lookup failed:', error.message)
    return true
  }

  return Boolean(message)
}

async function hasCarePartnerAlertToday(
  supabase: ReturnType<typeof createServiceClient>,
  carePartner: Profile,
  mciProfileId: string,
) {
  const range = getUtcRangeForLocalDay(new Date(), carePartner.timezone)
  const { data: message, error } = await supabase
    .from('sms_messages')
    .select('id')
    .eq('profile_id', carePartner.id)
    .eq('direction', 'outbound')
    .eq('purpose', 'care_partner_no_response')
    .gte('created_at', range.start)
    .lt('created_at', range.end)
    .contains('metadata', { mci_profile_id: mciProfileId })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('[Morning follow-up] Care-partner alert lookup failed:', error.message)
    return true
  }

  return Boolean(message)
}

export async function GET(request: NextRequest) {
  if (!hasValidCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()
  const profiles = await getMciProfilesForSms(supabase)

  if (profiles.length === 0) return NextResponse.json({ processed: 0, mciFollowups: 0, careAlerts: 0 })

  let mciFollowups = 0
  let careAlerts = 0

  for (const profile of profiles) {
    const hour = localHour(profile)
    const engaged = await hasMorningEngagement(supabase, profile)
    if (engaged) continue

    // The new 8am message is the only participant morning message. Keep this
    // route for care-partner no-response alerts during the migration window.

    if (hour >= 12) {
      const carePartners = await getCarePartnersForHousehold(supabase, profile.household_id)

      for (const carePartner of carePartners) {
        if (!carePartner.phone_e164) continue
        const { data: carePreference } = await supabase
          .from('notification_preferences')
          .select('sms_enabled')
          .eq('profile_id', carePartner.id)
          .maybeSingle()
        if (carePreference?.sms_enabled === false) continue
        const alertSent = await hasCarePartnerAlertToday(supabase, carePartner, profile.id)
        if (!shouldSendCarePartnerAlert(hour, engaged, alertSent)) continue
        const body = buildCarePartnerNoResponse(profile.display_name)
        const { sid, status } = await sendSMS(carePartner.phone_e164, body)
        await logSmsMessage(supabase, {
          householdId: profile.household_id,
          profileId: carePartner.id,
          direction: 'outbound',
          purpose: 'care_partner_no_response',
          phoneE164: carePartner.phone_e164,
          body,
          twilioSid: sid,
          status,
          metadata: { mci_profile_id: profile.id },
        })

        await trackEvent(supabase, {
          eventName: 'care_partner_no_response_sms_attempted',
          profile: carePartner,
          userId: carePartner.user_id,
          properties: { status, sid, mci_profile_id: profile.id },
        })

        careAlerts++
      }
    }
  }

  return NextResponse.json({ processed: profiles.length, mciFollowups, careAlerts })
}
