'use client'
import { ActionPair, Card, Control } from '@/components/today/primitives'
import { inset, writtenClock } from '@/components/daily-loop/frame-style'
import type { ContextCard } from '@/types'

interface Props {
  card: ContextCard
  isGenerating?: boolean
  collapsed?: boolean
  onShowWaiting?: () => void
  onExpand?: () => void
  onDismiss: () => void
  pendingCount?: number
  timeZone?: string | null
}

export default function ContextCardDisplay({
  card,
  isGenerating,
  collapsed = false,
  onShowWaiting,
  onExpand,
  onDismiss,
  pendingCount = 0,
  timeZone,
}: Props) {
  if (collapsed) return <Card title="Context has an update">
    <div style={inset}><ActionPair primary={{ label: 'View', onClick: onExpand }}
      secondary={{ label: 'Dismiss', onClick: onDismiss }} /></div>
  </Card>

  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timeZone ?? undefined, hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date(card.created_at))
  const time = writtenClock(Number(parts.find(part => part.type === 'hour')?.value),
    Number(parts.find(part => part.type === 'minute')?.value))
  return <Card title={card.title} description={pendingCount
    ? `${pendingCount} ${pendingCount === 1 ? 'plan is' : 'plans are'} waiting right now`
    : 'Nothing is waiting right now'}>
    <div style={inset} aria-busy={isGenerating}>
      <p className="whitespace-pre-line">{card.body}</p>
      {pendingCount > 0 && <Control label={`Show ${pendingCount} waiting ${pendingCount === 1 ? 'plan' : 'plans'}`}
        wrap onClick={onShowWaiting} />}
      <Control label="Dismiss" onClick={onDismiss} />
      <p>Updated {time} · {card.generated_by === 'ai' ? 'AI reflection' : 'Saved by Context'}</p>
    </div>
  </Card>
}
