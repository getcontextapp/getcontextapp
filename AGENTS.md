# AGENTS.md

Codex reads this file automatically at the start of every session. It exists so the
rules do not have to be re-explained each time, and so a fresh session cannot quietly
violate them.

## What this project is

Context is a cognitive support app for older adults with mild cognitive impairment, and
for their care partners. TypeScript throughout, Supabase backend, Vercel hosting.

**Current phase, decided 26 Dec 2026.** The web app ships first and replaces the
existing one, carrying the full redesign. Payment is Stripe on the web. Native iOS and
Android follow on Expo and React Native, once the company entity, D-U-N-S and the two
developer accounts exist, which is a six to ten week wait that runs in parallel.

So today this repo is **Next.js 16 and React 19**, not React Native. Write web code.
Keep anything platform-independent (object model, dedup, reminder scheduling, quiet
hours, ranking, parsing, nudge caps, SMS) on the server, because the Expo app will be a
second client against this same backend and must not reimplement any of it.

Three boards are out of scope for web and are not built yet: `E21Arrival`, `E63Pair`,
`E64Button`. All three need background location or the wearable.

The users forget things. That is the whole design constraint. Recognition over recall,
in every decision.

## Read before writing code

In `docs/handoff/`, in this order:

1. `implementation-spec.md` — **start here.** The open items with the exact
   change and an acceptance test for each, the wiring for every feature that
   needs a backend, the per-type row control table, and what done means
1a. `plans-and-care-partner-spec.md` — the account model, plan selection,
   entitlements, the join code, and the care partner permission model. Read it
   before any work on signup, plans, payment or the care partner side
2. `phase-2-brief.md` — what changed since September, the web-first decision,
   and every product decision made in phase 2
3. `phase-3-brief.md` — the batch plan and the QA bar
4. `build-spec.md` — behaviour, wiring, flows, failure states, tone
5. `boards-standalone/*.html` — **the design.** All 74 boards as self-contained
   HTML. Open one in a browser and it renders at its design width, no runtime
   and no build step. `E*` are the 66 app screens at 390px, `W*` the 8 site
   pages. Open the file for the screen you are building and port what is there
6. `board-index.md` — every screen's exact headings, section labels and
   controls with fill and tap height, generated from the boards. Use it to find
   the right board and to check nothing was dropped
7. `board-build-audit.md` — the controls that exist in a board and not in `src`
8. `design-tokens.json` — every colour, size and spacing value, regenerated
   28 Dec from the boards. Take values from here, never from board HTML
9. `components.md` — the fourteen components
10. `platforms.md` — what iOS, Android and web each allow
11. `sms-messaging.md` — every message, its timing and its exact copy
12. `wiring-appointments-tasks.md` — what every control does, per item type and
    per source
13. `landing-site/` — the built marketing site. Port it, do not rebuild it

Not design sources: `boards/*.dc.html` load a `support.js` that was never
exported and do not render standalone. `boards-2026-09-concepts/` is the
superseded September set. Build from neither.

### Which source wins

They cover different things, so there is no general rule, only these four.

- **What a screen looks like and which controls it carries**: the board
- **How something behaves, and what happens when it fails**: `build-spec.md`
- **Colours, sizes, spacing, type**: `design-tokens.json`
- **How a feature is wired, and the open items**: `implementation-spec.md`

If two sources genuinely collide inside one of those four, stop and ask. Do not
pick one.

## The design files, and how exactly to follow them

**Absolute path on this machine:**
`/Users/coduser/Documents/New project/getcontextapp/docs/handoff/boards-standalone`
**In-repo path:** `docs/handoff/boards-standalone/`

Every `.html` file there is a finished screen at 390pt phone width, standalone, and
opens in any browser. They are the approved design. Open the ones your task touches
before you write a line, and keep them open while you work.

**Replicate them to the letter.** Spacing, order, wording, sizes, radii, icon weights,
band sequence, button labels, empty-state copy. If something in a board looks odd,
assume it is deliberate and ask. It probably came from a real participant hitting a real
wall in the alpha.

**Nothing extra.** No component the boards do not show. No animation, gradient, shadow,
badge, toast, streak, score, progress ring or celebration that is not in a board. No
extra button, no third action, no reordering "for balance", no tidying up the copy. If
you think a screen needs something the boards do not have, stop and ask. An unrequested
addition is a defect, exactly like a missing feature.

**Values come from `design-tokens.json`, never from the HTML.** The boards are how it
should look. The tokens are what to type. As of 28 Dec the tokens are regenerated
from `boards-standalone/`, so the two describe one system and following the tokens
now produces the boards. Before that date the tokens held the superseded September
system (Fraunces, Outfit, cream page, olive accent), which is why every screen built
against them came out in the wrong colours and typeface while appearing to follow
the rules. The public marketing routes are the one deliberate exception: they keep
the typeface and palette of `landing-site/`.

**Scope discipline.** Change only what the task names. Do not touch a file, a screen or
a component outside the stated scope, even to improve it.

**Board to screen, for the Today work:**

| Board | Screen |
|---|---|
| `C1Home.dc.html` | Today, dyad, a full day, all five bands |
| `C1Solo.dc.html` | Today, solo account |
| `C1CP.dc.html` | Today, care partner view, read only |
| `C1TodayQuiet.dc.html` | Today, exception bands absent, empty state |
| `C1TodayComplete.dc.html` | Today, everything marked |
| `C1More.dc.html` | The More options sheet |
| `C1Move.dc.html` | Move, day then time |
| `C1Invariant.dc.html` | The contract itself, reference, not a screen |

## Design QA gate, before anything ships

Nothing merges to a deploy branch and nothing reaches a pilot user until a **design QA
pass** has run and approved it. Run it as a separate agent or reviewer that did not
write the code, because work that grades itself passes.

The QA pass compares the built screen against its board, side by side, and checks:

1. **Fidelity.** Band sequence, band presence rules, row anatomy, action block layout,
   button labels, type scale, spacing, radii, icon weights, copy word for word.
2. **Tokens.** Every colour, size and spacing value traces to `design-tokens.json`. No
   hardcoded hex anywhere.
3. **Nothing added.** Every element on screen exists in the board or in `build-spec.md`.
   Anything else is flagged, whatever its merit.
4. **Nothing dropped.** Every element in the board exists on screen. For each screen,
   list the board's structural elements and mark each as matching or discrepant.
   Include the grid or card, headers, selection state, legend and detail layout
   when present. Name any component the board shares with another screen and
   verify that the implementation reuses it.
5. **The acceptance criteria**, `build-spec.md` section 24, all fourteen, as tests that
   actually ran.
6. **The invariant contract**, section 16, rendered three ways: a full day, a quiet day,
   a finished day.
7. **Accessibility.** Largest text size, screen reader order, tab order, 44pt targets,
   greyscale, no clickable divs.
8. **Tone.** Section 23. No blaming copy, no banned words, times written in words.

Output is a written pass or fail per item, with a screenshot next to the board for any
screen that changed. A fail blocks the merge. "It looked right when I ran it" is not a
pass.

## Rules that fail a review

1. **Every row can be marked. The mark stores in Context and is never written back to an
   external calendar.** True even after Google grants write scope.
2. **Nothing saves without a sentence the person confirmed.** Typing, voice, photo, Siri
   and the hardware button all end at the same confirmation component.
3. **Nothing disappears.** Not at midnight, not when a section is empty. Things move, and
   the UI says where they went.
4. **The invariant contract, `build-spec.md` section 16.** Order is fixed, presence is
   conditional. Ranking may reorder items inside a band. It may never change the band
   sequence, rename a band, draw or hide a structural band, or move the microphone.
   `In progress` and `Needs attention` are the only conditional bands.
5. **Context proposes, the person decides.** No passive signal, assistant, location or
   care partner may complete, save or send anything on its own.
6. **One button scale.** 17px / 600 / line-height 1 / radius 14, except one green page
   action at 19 / 700 / 16. Build `ActionPair` and `ActionBlock` once. A hand-built
   variant is a bug.
6b. **No hidden gestures.** `More options` is a visible link on every actionable row.
   Nothing in this product is reachable only by press and hold.
6c. **Every time is the participant's time.** Never the device's, never the viewer's.
   A care partner in another zone sees his clock, named on screen.
7. **No clickable divs.** Real `<Pressable>`, real labels, tab and screen-reader order
   working on every screen.
8. **Colour never carries meaning alone.** Every source, state, band and priority also
   has text or a shape. There is no red in this product.
8a. **The title is the content.** Item titles render at 21/700 in the sans face, above
   every other text on the card. The time sits above the title, not in a left gutter.
   One pill per card at most, and never a `Context task` pill. `Repeats` is a muted line
   with a glyph, never a pill. Full scale in `design-tokens.json` under `card.type`.
8b. **Three button levels.** Dark for the outcome, cream for the state, white for
   arrangement. Icons are semantic or absent, never a calendar glyph on `Move` and never
   three dots. Legibility is never traded for an icon.
8c. **A band is a region, not a header strip.** Its tint reaches its last row, its rows
   are white cards on that tint, its 5px left rail runs its full height, and its header
   is sticky. No two bands share a hue. A tinted header over white rows is the bug this
   replaced.
9. **A card's controls are a pure function of three things**: `type`,
   `owned_by_context` and `time_has_passed`. Build `CardActions` so it cannot receive
   anything else. Ranking, personalization, the agent and the care partner never change
   what a card offers.
10. **Two types, never three.** Appointment or task. An external calendar entry is an
   appointment; something the person authored with a fixed time is a timed task unless
   it names a party or a place.
11. **`Move` only when Context owns the record.** A provider appointment gets
   `Move reminder` instead, and the event is never touched.
12. **`Not yet` and `I went` do not exist.** A past appointment asks
   `Did this happen?` and stores `attended` or `did_not_attend`. The string `missed`
   appears nowhere.
13. **Never ask an unanswerable question.** An appointment shows no outcome control
   before its time. It shows the time, the place or link, and `Leave by`.

## Tone rules, also enforceable

- Never blame the person. "I did not catch that properly", never "Sorry, I didn't
  understand you".
- Time of day in words. "9 in the morning", never "9 AM".
- Never: overdue, missed, late, behind, busy, heavy, packed. The band is called
  `Needs attention`, and its note says nothing was lost.
- State the limit next to the offer. "Your Google calendar is not changed."
- Their words are kept verbatim, shown in quotes, visually distinct from anything
  Context inferred.

## How to work in this repo

- **Ask before adding a dependency.** Especially anything that renders UI.
- **Small commits, one concern each.** This project is built in short sessions with a
  usage budget. A 40-file commit cannot be reviewed or rolled back.
- **Build the fourteen components before any screen.** The one prior failure in this
  design was a button built five times by hand, which produced six different label
  sizes. It is fixed. It comes back if screens are built first.
- **Server side, not per platform:** object model, dedup, reminder scheduling, quiet
  hours, ranking, parsing, nudge caps, SMS. Duplicate it per platform and the two apps
  diverge.
- **Stop and ask** when a platform limit conflicts with the spec, rather than silently
  picking one. `platforms.md` covers the known cases.

## Acceptance tests, from `build-spec.md` section 24

Write these as real tests, not a checklist:

1. Every button label renders 17/600, except the single hero at 19/700
2. Today rendered full and rendered empty have identical section order and presence,
   with the tab bar and microphone at identical coordinates
3. No task is deleted by the passage of time
4. No mark ever reaches an external calendar
5. Nothing from any of the five inputs saves without a confirmed sentence
6. One reminder per moment, across every channel
7. Every destructive action reversible for the rest of the day
