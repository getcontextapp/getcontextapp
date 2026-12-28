import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const namedTextSize = /\btext-(?:xs|sm|base|lg|xl|2xl|3xl)\b/g

// Legacy limits. Lower the count as a file is converted and remove it at zero.
const legacyLimits = new Map<string, number>([
  ['src/app/auth/reviewer/page.tsx', 10],
  ['src/app/care-partner/CarePartnerClient.tsx', 50],
  ['src/app/mci-user/MCIUserClient.tsx', 69],
  ['src/components/mci/EditTaskSheet.tsx', 11],
  ['src/components/mci/ReadOnlyDailyReflection.tsx', 3],
  ['src/components/mci/TaskScheduleFields.tsx', 13],
])

function tsxFiles(directory: string): string[] {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap(entry => {
    const path = `${directory}/${entry.name}`
    if (entry.isDirectory()) return tsxFiles(path)
    return entry.isFile() && entry.name.endsWith('.tsx') ? [path] : []
  })
}

test('named Tailwind text sizes are limited to the explicit legacy files', () => {
  const files = [...tsxFiles('src/app'), ...tsxFiles('src/components')].sort()
  assert.ok(files.length > 0, 'The typography scan must find source files')
  const remaining = new Set(legacyLimits.keys())
  const violations: string[] = []

  for (const file of files) {
    const count = readFileSync(join(root, file), 'utf8').match(namedTextSize)?.length ?? 0
    const limit = legacyLimits.get(file) ?? 0
    remaining.delete(file)
    if (count !== limit) {
      violations.push(count > limit
        ? `${file}: found ${count}, allowed ${limit}. Use design tokens.`
        : `${file}: found ${count}, allowed ${limit}. Update or remove the legacy entry.`)
    }
  }

  for (const file of remaining) violations.push(`${file}: remove the stale legacy entry.`)
  assert.deepEqual(violations, [], violations.join('\n'))
})
