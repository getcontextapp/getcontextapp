import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Reflection } from '@/types'
import { Journal } from './Journal'

test('Recap shows the original words from an evening SMS reply', () => {
  const reflection: Reflection = {
    id: 'reflection', user_id: 'participant', household_id: 'household',
    raw_input: 'The walk felt easier today.', ai_summary: 'Went for a walk.',
    nodes: { activities: [], people: [], places: [], feelings: [] },
    source: 'sms', reflection_date: '2026-12-27',
    created_at: '2026-12-28T01:00:00Z', updated_at: '2026-12-28T01:00:00Z',
  }
  const markup = renderToStaticMarkup(<Journal recap initialReflection={reflection} />)
  assert.match(markup, /What you wrote today/)
  assert.match(markup, /The walk felt easier today\./)
  assert.doesNotMatch(markup, /Went for a walk\./)
})
