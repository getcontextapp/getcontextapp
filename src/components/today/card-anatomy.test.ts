import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import designTokens from '../../../docs/handoff/design-tokens.json'

const actionSource = readFileSync(new URL('./ActionBlock.tsx', import.meta.url), 'utf8')
const cardSource = readFileSync(new URL('./TodayCard.tsx', import.meta.url), 'utf8')

test('card anatomy uses distinct token button levels and no Context task pill', () => {
  assert.notEqual(designTokens.button.levels['1'].fill, designTokens.button.levels['2'].fill)
  assert.notEqual(designTokens.button.levels['2'].fill, designTokens.button.levels['3'].fill)
  assert.doesNotMatch(cardSource, />Context task</)
  assert.match(cardSource, /Your own task:/)
})

test('card titles use the token title scale and controls stay on the standard scale', () => {
  assert.equal(designTokens.card.type.title.size, 21)
  assert.equal(designTokens.card.type.title.weight, 700)
  assert.equal(designTokens.button.scale.standard.fontSize, 17)
  assert.equal(designTokens.button.scale.standard.weight, 600)
  assert.match(actionSource, /white-space-nowrap|whitespace-nowrap/)
})

test('card controls use the non-wrapping 54px control contract', () => {
  assert.equal(designTokens.button.control.minHeight, 54)
  assert.equal(designTokens.button.control.radius, 14)
  assert.equal(designTokens.button.control.iconSize, 17)
  assert.match(actionSource, /minHeight: control\.minHeight/)
})
