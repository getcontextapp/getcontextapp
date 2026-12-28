'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CardActions, type CardAction } from '@/components/today/primitives'
import tokens from '../../../docs/handoff/design-tokens.json'
import { Open } from './Navigation'

type CalmTask = { id: string; title: string; time: string; running: boolean }

export function Calm({ tasks }: { tasks: CalmTask[] }) {
  const router = useRouter()
  const [remaining, setRemaining] = useState(tasks)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const task = remaining[0]

  async function act(action: CardAction) {
    if (!task || busy.current) return
    if (action === 'move') return router.push(`/mci-user/move?task=${encodeURIComponent(task.id)}`)
    if (action === 'more') return router.push('/mci-user#todays-plan')
    if (action !== 'done' && action !== 'start' && action !== 'stop') return
    busy.current = true
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/planned-activities', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: task.id, action: { done: 'confirm', start: 'in_progress', stop: 'stop_in_progress' }[action] }),
      })
      if (!response.ok) throw new Error()
      setRemaining(current => action === 'done' ? current.filter(item => item.id !== task.id)
        : current.map(item => item.id === task.id ? { ...item, running: action === 'start' } : item))
    } catch {
      setError('Context could not update that plan. Please try again.')
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return <>
    {task ? <section aria-label={task.running ? 'In progress' : 'Next up'}
      style={{ display: 'grid', gap: tokens.space.gap.loose, padding: tokens.space.pageGutter,
        background: tokens.color.surface.now.value, color: tokens.color.text.onDark.value }}>
      <p style={{ fontSize: tokens.type.scale.sentence.size, fontWeight: tokens.type.scale.sentence.weight }}>{task.time}</p>
      <h2 style={{ fontSize: tokens.type.scale.screen.size, fontWeight: tokens.type.scale.screen.weight }}>{task.title}</h2>
      <p>There is no rush.</p>
      <CardActions onGreen item={{ type: 'task', in_progress: task.running }} onAction={action => void act(action)} pending={pending} />
    </section> : <p>There are no more tasks to show here.</p>}
    {error && <p role="alert">{error}</p>}
    <p>Everything else is still here. Calm mode only puts it out of sight.</p>
    <Open href="/mci-user" label="Show my whole day" />
  </>
}
