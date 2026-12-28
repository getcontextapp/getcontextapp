'use client'

import tokens from '../../../docs/handoff/design-tokens.json'
import ActionPair from './ActionPair'
import { Control, type Action } from './Control'

const { button, space, type } = tokens
const grid = { display: 'grid', gap: space.gap.default }
export type CardAction = 'done' | 'start' | 'stop' | 'move' | 'move_reminder' | 'more' | 'attended' | 'did_not_attend'

export type CardActionItem =
  | { type: 'task'; in_progress: boolean }
  | { type: 'appointment'; owned_by_context: boolean; time_has_passed: boolean }

export function CardActions({ item, onAction, pending = false, onGreen = false }: {
  item: CardActionItem
  onAction: (action: CardAction) => void
  pending?: boolean; onGreen?: boolean
}) {
  const action = (label: string, kind: CardAction): Action => ({ label, wrap: true, onGreen, onClick: () => onAction(kind), disabled: pending })
  const more = action('More options', 'more')
  return <div style={grid}>
    {item.type === 'task' ? <>
      <ActionPair primary={action('Done', 'done')} secondary={{
        ...action(item.in_progress ? 'Stop' : 'In progress', item.in_progress ? 'stop' : 'start'),
        variant: 'state', pressed: item.in_progress,
      }} />
      <ActionPair primary={{ ...action('Move', 'move'), variant: 'secondary' }} secondary={more} />
    </> : item.time_has_passed ? <>
      <strong style={{ fontSize: type.scale.bodyText.size, fontWeight: button.scale.standard.weight }}>Did this happen?</strong>
      <ActionPair primary={action('Yes', 'attended')} secondary={action('No', 'did_not_attend')} />
      <Control {...more} />
    </> : <>
      <Control {...(item.owned_by_context ? action('Move', 'move') : action('Move reminder', 'move_reminder'))} />
      <Control {...more} />
    </>}
  </div>
}
