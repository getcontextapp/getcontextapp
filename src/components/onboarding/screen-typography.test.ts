import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const screens = {
  E31Number: ['app/auth/login/page.tsx'],
  E32Code: ['app/auth/login/page.tsx'],
  E33StayIn: ['app/auth/login/page.tsx'],
  E34WhoFor: ['app/onboarding/page.tsx'],
  E39Intro: ['app/onboarding/intro/page.tsx', 'app/onboarding/intro/IntroContinue.tsx'],
  E40First: ['app/onboarding/first/page.tsx', 'app/onboarding/first/FirstCapture.tsx'],
}
const namedTextSize = /\btext-(?:xs|sm|base|lg|xl|2xl|3xl)\b/g

for (const [board, files] of Object.entries(screens)) {
  test(`${board} uses tokens instead of named Tailwind text sizes`, () => {
    for (const file of [...files, 'components/onboarding/OnboardingFrame.tsx']) {
      const source = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')
      const sizes = source.match(namedTextSize) ?? []
      assert.deepEqual(sizes, [], `${file} uses non-token typography: ${sizes.join(', ')}`)
    }
  })
}
