import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { MapLink } from '@/components/participant/MapLink'
import { Open } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'
import { participant } from '../participant-data'

export default async function PlacesPage() {
  const { supabase, profile } = await participant()
  const { data, error } = await supabase.from('calendar_events').select('location')
    .eq('owner_profile_id', profile.id).eq('household_id', profile.household_id)
    .eq('status', 'confirmed').is('hidden_at', null).not('location', 'is', null)
    .order('starts_at', { ascending: false }).limit(100)
  const places = [...new Set((data ?? []).map(event => event.location.trim()).filter(Boolean))].sort()
  return <Frame title="Your places" back="/mci-user/find">
    <p>Open places from your linked calendar when you need them. Context on the web does not check when you arrive.</p>
    {error ? <p role="alert">Context could not load your places.</p> : places.length ? places.map(place =>
      <Card key={place} title={place}><div style={inset}><MapLink place={place} /></div></Card>)
      : <p>Places from your linked calendar will show here.</p>}
    <Open href="/mci-user/settings/connect" label="Your calendars and lists" />
  </Frame>
}
