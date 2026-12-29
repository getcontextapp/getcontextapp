import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import tokens from '../../../docs/handoff/design-tokens.json'
import { Band, BandCard, DayTimeline, type BandTone } from './primitives'

test('all Today sections share one unbroken rail and plain section labels', () => {
  const tones: BandTone[] = ['progress', 'attention', 'upcoming', 'later', 'completed']
  const markup = renderToStaticMarkup(<DayTimeline>
    {tones.map((tone, index) => <Band key={tone} tone={tone} label={tokens.color.section.order[index]} count="1">
      <BandCard tone={tone}>Plan</BandCard>
    </Band>)}
  </DayTimeline>)
  assert.equal((markup.match(/data-day-rail=/g) ?? []).length, 1)
  assert.ok(markup.includes(tokens.layout.dayGrid.gridTemplateColumns))
  assert.ok(markup.includes(`background:${tokens.color.line.rail.value}`))
  assert.deepEqual([...markup.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map(match => match[1]), tokens.color.section.order)
  assert.equal((markup.match(new RegExp(`color:${tokens.color.section.label.color}`, 'g')) ?? []).length, tones.length)
  assert.doesNotMatch(markup, /position:sticky|<svg/)
})
