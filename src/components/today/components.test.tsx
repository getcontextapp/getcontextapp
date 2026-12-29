import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { CardActions } from './primitives'
import { fixtures, heroControl, taskControls } from './components.fixtures'

const cases = {
  ActionPair: /Yes, add it.*<button.*>No<\/button>/,
  CardActions: /Did this happen\?.*>Yes<\/button>.*>No<\/button>.*>More options ›<\/button>/,
  Band: /<section.*Upcoming.*Physiotherapy/,
  Row: /2 in the afternoon.*Physiotherapy.*Leave by.*From your Google calendar.*Repeats/,
  Card: /aria-labelledby=.*<h2.*Today.*1 item.*Physiotherapy/,
  SourceChip: /From your Google calendar/,
  Advisory: /<aside.*Context will remind you.*The appointment itself has not moved/,
  Sheet: /<dialog.*Which day\?.*Cancel.*Move it/,
  ChoiceGrid: /aria-label="Which day\?".*aria-pressed="true".*Later today.*Tomorrow/,
  Toggle: /role="switch".*aria-describedby=.*aria-checked="true".*On/,
  BottomNav: /position:fixed.*aria-current="page".*Today.*Add.*Find.*<circle cx="12" cy="9.5" r="2.5"><\/circle>.*Help/,
  Capture: /<button.*Tell Context your plans…/,
  SentenceConfirm: /Physiotherapy.*<button.*2 in the afternoon.*just once.*Yes, that&#x27;s right.*Change/,
  Timeline: /<ol.*Physiotherapy.*20 minutes to the chemist.*Pick up the prescription/,
}

for (const name of Object.keys(fixtures) as (keyof typeof fixtures)[]) {
  const { board, reference, render } = fixtures[name]
  const markup = renderToStaticMarkup(render)
  test(`${name} renders its 390px fixture for ${board}`, () => {
    const html = readFileSync(new URL(`../../../docs/handoff/boards-standalone/${board}.html`, import.meta.url), 'utf8')
    assert.ok(html.includes(reference), `Reference example changed in ${board}`)
    assert.match(markup, cases[name])
    for (const [button] of markup.matchAll(/<button[^>]*>/g)) {
      assert.match(button, /font-size:17px/)
      assert.match(button, /font-weight:700/)
      const minimumHeight = button.match(/min-(?:block-size|height):([\d.]+)px/)
      assert.ok(minimumHeight && Number(minimumHeight[1]) >= 48, 'Button target must be at least 48px high')
    }
  })
}

test('future appointments omit outcomes and use the correct move action', () => {
  for (const owned of [false, true]) {
    const html = renderToStaticMarkup(<CardActions item={{ type: 'appointment', owned_by_context: owned,
      time_has_passed: false }} onAction={() => {}} />)
    assert.doesNotMatch(html, /Did this happen\?|In progress|>Yes<|>No</)
    assert.match(html, owned ? />Move</ : />Move reminder</)
  }
})

test('a running task shows Stop with its pressed state', () => {
  assert.match(renderToStaticMarkup(taskControls), /aria-pressed="true"[^>]*>Stop/)
})

// Produce isolated fixtures for real-browser checks without adding an app route.
const output = process.env.CONTEXT_COMPONENT_FIXTURES
if (output) {
  const samples = { ...Object.fromEntries(Object.entries(fixtures).map(([name, fixture]) => [name, fixture.render])),
    RunningTask: taskControls, Hero: heroControl }
  for (const [name, render] of Object.entries(samples)) {
    writeFileSync(join(output, `${name}.html`), `<!doctype html><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title>
      <style>*{box-sizing:border-box}body{margin:0}.sr-only{position:absolute;clip-path:inset(50%)}</style>
      <main>${renderToStaticMarkup(render)}</main>
      <script>document.querySelector('dialog')?.showModal()</script>`)
  }
}
