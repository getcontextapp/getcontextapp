import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Find } from '@/components/participant/Find'
import { Open, ParticipantNav } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'
import { addDays } from '@/lib/unified-calendar'
import { getLocalDateKey } from '@/lib/dates'
import { participant } from '../participant-data'

export default async function FindPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { supabase, profile, today } = await participant()
  const { q } = await searchParams
  const query = typeof q === 'string' ? q.trim().slice(0, 80) : ''
  const escaped = query.replace(/[\\%_]/g, '\\$&')
  const calendar = () => supabase.from('calendar_events').select('id,title,starts_at,hidden_at')
    .eq('household_id', profile.household_id).eq('owner_profile_id', profile.id).eq('status', 'confirmed')
  const [hidden, events, plans, labels] = await Promise.all([
    calendar().not('hidden_at', 'is', null).order('hidden_at', { ascending: false }).limit(30),
    query ? calendar().is('hidden_at', null).ilike('title', `%${escaped}%`).order('starts_at', { ascending: false }).limit(30) : null,
    query ? supabase.from('planned_activities').select('id,note,label,planned_for').eq('assigned_to', profile.id)
      .eq('household_id', profile.household_id).in('status', ['planned', 'not_now', 'confirmed'])
      .ilike('note', `%${escaped}%`).order('planned_for', { ascending: false }).limit(30) : null,
    query ? supabase.from('planned_activities').select('id,note,label,planned_for').eq('assigned_to', profile.id)
      .eq('household_id', profile.household_id).in('status', ['planned', 'not_now', 'confirmed'])
      .is('note', null).ilike('label', `%${escaped}%`).order('planned_for', { ascending: false }).limit(30) : null,
  ])
  const local = (value: string) => getLocalDateKey(new Date(value), profile.timezone)
  const results = [
    ...(events?.data ?? []).map(event => ({ id: `event-${event.id}`, title: event.title, day: local(event.starts_at) })),
    ...[...(plans?.data ?? []), ...(labels?.data ?? [])].map(item => ({ id: `plan-${item.id}`, title: item.note || item.label, day: item.planned_for })),
  ].sort((left, right) => right.day.localeCompare(left.day)).slice(0, 30)
  return <Frame title="Find" back="/mci-user">
    <Find query={query} results={results} error={Boolean(events?.error || plans?.error || labels?.error)}
      hidden={(hidden.data ?? []).map(item => ({ id: item.id, title: item.title, day: local(item.hidden_at) }))} />
    {hidden.error && <p role="status">Things you took off could not be loaded.</p>}
    <Card title="Or look by day"><div style={inset}>
      <Open href={`/mci-user/day?date=${addDays(today, -1)}`} label="Yesterday" />
      <Open href={`/mci-user/day?date=${addDays(today, -7)}`} label="Last week" />
    </div></Card>
    <Card title="Everything else"><div style={inset}>
      <Open href="/mci-user/places" label="Your places" />
      <Open href="/mci-user/offline" label="When there is no signal" />
      <Open href="/mci-user/settings" label="Settings" />
      <Open href="/mci-user/journal" label="Your notes" />
      <Open href="/mci-user/recap" label="Your day" />
    </div></Card>
    <ParticipantNav active="Find" />
  </Frame>
}
