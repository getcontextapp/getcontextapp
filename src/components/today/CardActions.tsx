'use client'

import tokens from '../../../docs/handoff/design-tokens.json'
import ActionPair from './ActionPair'
import { Control, type Action } from './Control'

const { button, color, space, type } = tokens
const grid = { display: 'grid', gap: space.gap.related }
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
  const more = <div style={{ justifySelf: 'end', color: onGreen ? color.text.onDark.value : color.affirm.green.value }}>
    <Control {...action('More options ›', 'more')} variant="bare" inheritInk compact />
  </div>
  return <div style={grid}>
    {item.type === 'task' ? onGreen ? <>
      <ActionPair primary={action('Done', 'done')} secondary={{
        ...action(item.in_progress ? 'Stop' : 'In progress', item.in_progress ? 'stop' : 'start'),
        variant: 'state', pressed: item.in_progress,
      }} />
      <ActionPair primary={{ ...action('Move', 'move'), variant: 'secondary' }} secondary={action('More options', 'more')} />
    </> : <>
      <Control {...action('Mark done', 'done')} variant="primary" />
      <Control {...action(item.in_progress ? 'Stop' : 'Doing it now', item.in_progress ? 'stop' : 'start')}
        pressed={item.in_progress} />
      {more}
    </> : item.time_has_passed ? <>
      <strong style={{ fontSize: type.scale.bodyText.size, fontWeight: button.scale.standard.weight }}>Did this happen?</strong>
      <ActionPair primary={action('Yes', 'attended')} secondary={action('No', 'did_not_attend')} />
      {more}
    </> : <>
      <Control {...(item.owned_by_context ? action('Move', 'move') : action('Move reminder', 'move_reminder'))} />
      {more}
    </>}
  </div>
}
