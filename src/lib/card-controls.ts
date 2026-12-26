export type CardItemKind = 'task' | 'appointment'
export type CardViewerRole = 'mci_user' | 'care_partner'

export type CardControlLayout =
  | { layout: 'task'; state: 'idle' | 'running' }
  | { layout: 'appt_future'; move: 'move' | 'move_reminder' }
  | { layout: 'appt_past' }
  | { layout: 'none' }

export type CardControlItem = {
  kind: CardItemKind
  owned_by_context?: boolean
  mark_state?: string | null
  started_at?: string | null
  starts_at?: string | null
  ends_at?: string | null
  all_day?: boolean
}

function hasAnswered(item: CardControlItem) {
  return item.mark_state === 'done' || item.mark_state === 'attended' || item.mark_state === 'did_not_attend'
}

function hasPassed(item: CardControlItem, now: number) {
  if (item.kind !== 'appointment') return false
  if (item.all_day) {
    const end = item.ends_at ? Date.parse(item.ends_at) : (item.starts_at ? Date.parse(item.starts_at) + 86_400_000 : Number.POSITIVE_INFINITY)
    return end <= now
  }
  const end = item.ends_at ? Date.parse(item.ends_at) : item.starts_at ? Date.parse(item.starts_at) : Number.POSITIVE_INFINITY
  return end <= now
}

export function controlsFor(item: CardControlItem, now = Date.now(), viewer: CardViewerRole = 'mci_user'): CardControlLayout {
  if (viewer === 'care_partner' || hasAnswered(item)) return { layout: 'none' }
  if (item.kind === 'task') return { layout: 'task', state: item.started_at ? 'running' : 'idle' }
  if (!hasPassed(item, now)) return { layout: 'appt_future', move: item.owned_by_context ? 'move' : 'move_reminder' }
  return { layout: 'appt_past' }
}
