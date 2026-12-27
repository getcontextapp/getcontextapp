import assert from 'node:assert/strict'
import { test } from 'node:test'
import { consentSections } from './consent-copy'

test('E47 consent prose reads at or below grade 6', () => {
  const prose = consentSections.flatMap(section => section.lines).join(' ')
  const words = prose.toLowerCase().match(/[a-z]+/g) ?? []
  const sentences = prose.match(/[.!?]+/g)?.length ?? 0
  // Audited pronunciation counts for every word in the consent prose.
  // A new word requires an explicit count rather than guessing its syllables.
  const bySyllableCount = [
    'a and ask can care change check choose close day do does find for from have how if in it keep link linked mark marks not notes of out parts phone plan plans read save see sell send so stay texts the their they to us use we words you your',
    'account context copy doctor number only partner photo settings',
    'calendar',
  ]
  const syllablesByWord = new Map(bySyllableCount.flatMap((list, index) => list.split(' ').map(word => [word, index + 1] as const)))
  let syllables = 0
  for (const word of words) {
    const count = syllablesByWord.get(word)
    assert.ok(count, `Add a syllable count for "${word}".`)
    syllables += count
  }
  const grade = 0.39 * words.length / sentences + 11.8 * syllables / words.length - 15.59
  assert.ok(grade <= 6, `Flesch–Kincaid grade: ${grade.toFixed(2)}`)
  console.log(`E47 Flesch–Kincaid grade ${grade.toFixed(2)} (${words.length} words, ${sentences} sentences, ${syllables} syllables)`)
})
