'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, Control, Timeline, type TimelineStop } from '@/components/today/primitives'
import { Open } from './Navigation'
import { inset } from '@/components/daily-loop/frame-style'

export type TripStop = TimelineStop & { href: string; place?: string }

export function Trip({ options, selected, now }: { options: TripStop[]; selected: string[]; now: boolean }) {
  const router = useRouter()
  const [ids, setIds] = useState(selected)
  const byId = new Map(options.map(item => [item.id, item]))
  const stops = ids.flatMap(id => {
    const stop = byId.get(id)
    return stop ? [stop] : []
  })
  const next = stops.find(stop => !stop.complete)

  function shift(index: number, by: number) {
    setIds(current => {
      const order = [...current]
      const other = index + by
      if (other < 0 || other >= order.length) return order
      const stop = order[index]
      order[index] = order[other]
      order[other] = stop
      return order
    })
  }

  return <>
    {now && next && <Card title={next.title} description={next.time}><div style={inset}>
      {next.place && <p>{next.place}</p>}
      <Open href={next.href} label="Open this stop" />
    </div></Card>}
    <Card title={now ? 'All stops on this trip' : 'Your stops'}><div style={inset}>
      {stops.length ? <Timeline stops={stops} /> : <p>Choose the plans you want to see together.</p>}
      {!now && <>
        <fieldset><legend>Choose stops from today</legend><div style={{ display: 'grid' }}>
          {options.map(stop => <Control key={stop.id} label={stop.title} wrap
            variant={ids.includes(stop.id) ? 'selected' : 'secondary'} pressed={ids.includes(stop.id)} disabled={ids.length >= 50 && !ids.includes(stop.id)}
            onClick={() => setIds(current => current.includes(stop.id) ? current.filter(id => id !== stop.id) : [...current, stop.id])} />)}
        </div></fieldset>
        {stops.length > 1 && <section aria-label="Change the order">
          {stops.map((stop, index) => <div key={stop.id} style={inset}>
            <p>{stop.title}</p>
            <Control label="Move earlier" name={`Move ${stop.title} earlier`} disabled={index === 0} onClick={() => shift(index, -1)} />
            <Control label="Move later" name={`Move ${stop.title} later`} disabled={index === stops.length - 1} onClick={() => shift(index, 1)} />
          </div>)}
        </section>}
        {stops.length > 0 && <Control label="Open trip" variant="hero"
          onClick={() => router.push(`/mci-user/trip/now?stops=${encodeURIComponent(ids.join(','))}`)} />}
      </>}
      {now && <>
        {!next && <p>There are no more stops to show.</p>}
        <Open href={`/mci-user/trip?stops=${encodeURIComponent(ids.join(','))}`} label="Change the order" />
        <Open href="/mci-user" label="Back to Today" />
      </>}
    </div></Card>
  </>
}
