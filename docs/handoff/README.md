# Context: design handoff

For Codex, to plan and build from. Four artefacts, each doing a different job. Read in
this order.

| File | What it is | Authority |
|---|---|---|
| `build-spec.md` | Behaviour, wiring, flows, sync, AI intent, failure states, tone | **Source of truth.** Where anything disagrees, this wins. |
| `design-tokens.json` | Colour, type, spacing, targets, the button scale | Source of truth for the visual layer. Extracted from the built screens, not transcribed. |
| `sms-messaging.md` | Every text message, its timing, its copy and the evidence behind it. Research in `research/` | Source of truth for SMS |
| `wiring-appointments-tasks.md` | What every card control does, for tasks and appointments, from Context and from a provider | Implementation draft. Sits under build-spec |
| `components.md` | The fourteen components, their anatomy, states and rules | Source of truth for how UI is assembled |
| `platforms.md` | iOS, Android and web: what each OS actually allows, and what the web app must not promise | Source of truth for platform divergence |
| `boards/*.dc.html` | 80 reference screens | Reference rendering. Open in a browser. Not a spec. |

`canvas.json` maps every board to its row, position and the backlog items it covers.

---

## How to use this

The HTML shows what it looks like. It cannot show what it does, what it must never do,
or why. That is in the spec, and the spec is where the product actually lives.

**Do not transcribe the visual values into code by reading the HTML.** Use
`design-tokens.json`. If a token is missing, add it there first, then use it. Two
sources for the same value drift within a week.

**Build the fourteen components before building any screen.** The one prior failure in
this design was a button built five times by hand, which produced six different label
sizes across the app. It is fixed now. It will come back if screens are built first.

---

## What is deliberately not specified

Speech recognition vendor. LLM. State management. Framework. Styling approach. Those are
yours to choose, with Ibrahim.

Where a service is involved, the spec states **intent, constraints and acceptance
criteria** instead of a product name. Satisfy the constraint however you like. For
example, transcription must expose a confidence value, because the two-sentence
confirmation path depends on it. Which service provides that is open.

---

## How to use the boards

The `.dc.html` files in `boards/` are the approved design, not sketches. In this repo
they live at `docs/handoff/boards/`.

**Replicate them exactly.** Spacing, order, wording, sizes, radii, icon weights, band
sequence, button labels, empty-state copy. Values come from `design-tokens.json`, never
read out of the HTML.

**Add nothing they do not show.** No extra animation, gradient, shadow, badge, toast,
streak, score or celebration. No third action on a row. No reordering for balance. If a
screen seems to need something the boards do not have, stop and ask. An unrequested
addition is a defect, the same as a missing feature.

**Change only what the task names.** Most of what looks odd in a board is deliberate and
came from a participant hitting a wall during the alpha.

## Design QA, before anything ships

Nothing merges to a deploy branch and nothing reaches a pilot user until a design QA
pass has run and approved it, performed by someone or something that did not write the
code. `AGENTS.md` lists the eight checks. A fail blocks the merge.

---

## The eight rules that explain everything else

1. **Every row can be marked. The mark is stored in Context and never written back to an
   external calendar.** True even after Google grants write scope.
2. **Nothing is saved without a sentence the person agreed to.** Typing, voice, photo,
   Siri and the hardware button all end at the same confirmation.
3. **Nothing disappears.** Not at midnight, not when a day ends, not when a section is
   empty. Things move, and Context says where.
4. **Context can be complex. The current moment cannot be.**
5. **The sequence is the promise. What fills it changes with your day.** Today has five
   bands in one fixed order. Two of them, `In progress` and `Needs attention`, are drawn
   only when populated; the other three are always drawn. Order is fixed, presence is
   conditional. Section 16 says exactly what may move. This is a constraint on the
   ranking engine, not a preference.
6. **Context proposes. The person decides.** A passive signal, an assistant, a location
   or a care partner may ask. None of them may act.
7. **Nothing is hidden behind a gesture.** `More options` is a visible link on every
   actionable row. Press and hold is gone from the product.
8. **Every time is the participant's time**, wherever the person looking at it happens
   to be, and the screen says whose clock it is.

---

## Context on the design itself

Screens came from a two-week alpha, not from a whiteboard. Several exist because a
participant hit a wall: tasks vanishing at end of day, an event saved to the wrong date
with no way back, voice that duplicated words until she stopped using it, a journal she
could not re-read. Those screens are the point, not decoration.

The users are older adults with mild cognitive impairment, and their care partners.
Recognition over recall, in every decision. A list supports recognition. An empty prompt
demands recall. That single distinction settles most arguments about this product.

Rows 3, 5 and 6 of the canvas are labelled exploratory and are not for build.

One thing `platforms.md` settles that is easy to get wrong: a PWA cannot guarantee a
reminder arrives on iPhone. Native is load-bearing here, and SMS is the reliability
backstop rather than a nuisance to minimise.
