export function shouldSendMorningFollowup(
  localHour: number,
  hasEngagement: boolean,
  alreadySent: boolean,
) {
  return localHour >= 10 && localHour < 12 && !hasEngagement && !alreadySent
}

export function shouldSendCarePartnerAlert(
  localHour: number,
  hasEngagement: boolean,
  alreadySent: boolean,
) {
  return localHour >= 12 && !hasEngagement && !alreadySent
}

export type NoonPromptDecision = 'send' | 'already_sent' | 'stop_after_two_unanswered'

/**
 * The unanswered-prompt safety limit takes precedence over same-day dedupe.
 * Otherwise the first run on a new day can send a third prompt before the
 * limit is ever evaluated.
 */
export function decideNoonPrompt(
  unansweredPromptCount: number,
  alreadySentToday: boolean,
  force = false,
): NoonPromptDecision {
  if (!force && unansweredPromptCount >= 2) return 'stop_after_two_unanswered'
  if (!force && alreadySentToday) return 'already_sent'
  return 'send'
}
