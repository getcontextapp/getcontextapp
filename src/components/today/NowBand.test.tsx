import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import tokens from '../../../docs/handoff/design-tokens.json'
import { NowBand } from './NowBand'

test('a medication Now band renders the three answers at the large control scale', () => {
  const html = renderToStaticMarkup(<NowBand title="Take the pills with breakfast" time="9:00" period="am" onAnswer={() => {}} />)
  assert.ok(html.includes(`background:${tokens.color.surface.now.value}`))
  assert.match(html, /9:00.*am.*Take the pills with breakfast.*Mark taken.*Not sure.*I did not take it/)
  const controls = [...html.matchAll(/<button[^>]+>/g)]
  assert.equal(controls.length, 3)
  controls.forEach(([control]) => {
    assert.ok(control.includes(`min-block-size:${tokens.target.large}px`))
    assert.ok(control.includes(`font-size:${tokens.type.scale.sentence.size}px`))
  })
})
