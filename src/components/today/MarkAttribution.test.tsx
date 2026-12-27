import assert from 'node:assert/strict'
import test from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { ClinicianMarkList } from './ClinicianMarkList'
import { MarkAttribution, type MarkAuthor } from './MarkAttribution'
import TodayCard from './TodayCard'
import type { CalendarEvent } from '@/types'

const noop = () => {}

const fixtures: { label: string; author: MarkAuthor; text: string; link?: string }[] = [
  { label: 'legacy or automated', author: { name: null, id: 'ignored' }, text: 'Author unknown' },
  { label: 'name snapshot', author: { name: 'Ruth', id: null }, text: 'Marked by Ruth' },
  { label: 'linked profile', author: { name: 'Ruth', id: 'profile-1' }, text: 'Marked by Ruth', link: '/profiles/profile-1' },
]

for (const fixture of fixtures) {
  test(`${fixture.label} attribution matches on screen and in the clinician record`, () => {
    const standalone = renderToStaticMarkup(<MarkAttribution author={fixture.author} />)
    const clinician = renderToStaticMarkup(<ClinicianMarkList timeZone="America/New_York"
      marks={[{ id: 'mark', outcome: 'Appointment marked attended', at: '2026-12-22T14:06:00Z', author: fixture.author }]} />)
    const event: CalendarEvent = {
      id: 'appointment', household_id: 'household', owner_profile_id: 'owner', connection_id: 'connection',
      provider: 'google', provider_event_id: 'calendar-event', title: 'Appointment', description: null,
      location: null, starts_at: '2026-12-22T13:00:00Z', ends_at: '2026-12-22T14:00:00Z',
      all_day: false, status: 'confirmed', html_link: null, synced_at: '', created_at: '', updated_at: '',
      mark_state: 'attended', marked_at: '2026-12-22T14:06:00Z',
      marked_by: fixture.author.id, marked_by_name: fixture.author.name,
    }
    const today = renderToStaticMarkup(<TodayCard tasks={[]} events={[event]} timeZone="America/New_York"
      onTaskAction={noop} onAppointmentMark={noop} onAppointmentReminder={noop} onAppointmentAddToContext={noop}
      onAppointmentHide={noop} onMove={noop} onMore={noop} />)
    for (const markup of [standalone, clinician, today]) {
      assert.ok(markup.replace(/<[^>]+>/g, '').includes(fixture.text))
      if (fixture.link) assert.ok(markup.includes(`href="${fixture.link}"`))
      else assert.doesNotMatch(markup, /<a\b/)
    }
    assert.match(clinician, /9:06/)
  })
}
