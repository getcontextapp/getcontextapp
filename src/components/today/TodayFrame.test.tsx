import assert from 'node:assert/strict'
import test from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { ParticipantNav } from '@/components/participant/Navigation'
import TodayCard from './TodayCard'
import { TodayFrame } from './TodayFrame'
import { Capture } from './primitives'

const noop = () => {}
const router: AppRouterInstance = { back: noop, forward: noop, push: noop, replace: noop, refresh: noop, prefetch: noop }

test('the tokenized Today shell keeps capture, bands and navigation in order', () => {
  const html = renderToStaticMarkup(<AppRouterContext.Provider value={router}>
    <TodayFrame date="Tuesday, December 22, 2026" time="9 in the morning" timeZone="America/New_York"
      navigation={<ParticipantNav active="Today" onMicrophone={noop} />}>
      <Capture onOpen={noop} />
      <TodayCard tasks={[]} events={[]} timeZone="America/New_York" now={0}
        onTaskAction={noop} onAppointmentMark={noop} onAppointmentReminder={noop} onAppointmentAddToContext={noop}
        onAppointmentHide={noop} onMove={noop} onMore={noop} />
    </TodayFrame>
  </AppRouterContext.Provider>)
  assert.match(html, /<h1[^>]*>Today<\/h1>.*Your time · New York.*Tell Context your plans….*The rest of today.*Finished today.*Speak to Context.*>Today<.*>Add<.*>Find<.*>Help</)
  assert.equal((html.match(/id="todays-plan"/g) ?? []).length, 1)
  assert.doesNotMatch(html, /Completed today|text-(?:xs|sm|base|lg|xl|2xl|3xl)\b/)
})
