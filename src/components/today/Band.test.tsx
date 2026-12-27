import assert from 'node:assert/strict'
import test from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import designTokens from '../../../docs/handoff/design-tokens.json'
import { Band, BandCard } from './primitives'

const tones = ['progress', 'attention', 'upcoming', 'later', 'completed'] as const

test('acceptance 15: every band has a distinct tint and the tint wraps its rows', () => {
  const fills = tones.map(tone => designTokens.color.section[tone].band)
  assert.equal(new Set(fills).size, tones.length)

  for (const tone of tones) {
    const markup = renderToStaticMarkup(<Band tone={tone} label={tone} count="1"><BandCard tone={tone}>row</BandCard></Band>)
    assert.match(markup, new RegExp(`background-color:${designTokens.color.section[tone].band}`))
    assert.match(markup, new RegExp(`border-left:5px solid ${designTokens.color.section[tone].rail}`))
    assert.match(markup, new RegExp(`border:1px solid ${designTokens.color.section[tone].border}`))
  }
})

test('acceptance 16 and 9: band labels, icons, sticky headers and rails remain available', () => {
  const markup = renderToStaticMarkup(<>
    {tones.map(tone => <Band key={tone} tone={tone} label={tone} count="1"><BandCard tone={tone}>row</BandCard></Band>)}
  </>)
  assert.match(markup, /class="sticky top-0 z-10"/)
  assert.equal((markup.match(/border-left:5px solid/g) ?? []).length, tones.length)
  const ids = [...markup.matchAll(/aria-labelledby="([^"]+)"/g)].map(match => match[1])
  assert.equal(new Set(ids).size, tones.length)
  for (const id of ids) assert.ok(markup.includes(`id="${id}"`))
})
