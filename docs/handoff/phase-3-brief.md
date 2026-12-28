# Phase 3 brief: finish the boards

> **Partly superseded, 28 Dec.** The batch plan and the QA bar below still hold.
> The account of which board set is authoritative is out of date: the design is
> `boards-standalone/`, and `design-tokens.json` was regenerated from it the
> same day. `implementation-spec.md` is the current source for open items and
> wiring, and it is read first.

Read `AGENTS.md` first, as always. Item 8 changed today and the change matters: it
corrects which board set is the design system. Read the new item 8 before anything else.

## What was wrong, in one paragraph

The repo has two board sets. I previously labelled the 81 `C*` boards in
`boards-2026-09-concepts/` as superseded and told you never to build from them. That was
wrong. Those boards ARE the design system: Fraunces and Outfit on the cream palette, and
`design-tokens.json` was extracted from them, which is why it matches them value for
value. The 74 `E*`/`W*` boards in `boards/` were drawn in a substitute typeface
(Atkinson Hyperlegible) and palette (white, `#101214`, `#005C4B`) that was never
adopted. They are still the correct reference for layout, content, band order and copy,
and they cover screens the `C` set never had. Take structure and wording from them.
Never take a colour, a font or a size from their HTML.

You have been following the tokens, which was correct. Nothing you built needs its values
revisited. One real defect follows from this, in step 0.

## Step 0, blocking, do this first and alone

`src/app/layout.tsx` loads Lora and DM Sans. `design-tokens.json` specifies Fraunces for
display and Outfit for body, and neither string appears anywhere in `src/`. So every
component that reads `type.display.family` or `type.body.family` is requesting a font the
page never loads, and the whole app renders in fallback. Swap the stylesheet link to
Fraunces and Outfit at the weights the tokens declare (display 600 and 700, body 400, 500,
600, 700), drop Lora and DM Sans, and check that `font-sans` on `<body>` and any Tailwind
font config still resolve to the right family.

Ship that as its own small PR. Every screen already converted changes appearance when it
lands, so it should land clean and be looked at on its own.

## Then: the remaining conversion, in four batches

Batch them. Do not open a PR per screen. Each batch is one PR, typechecked, with the QA
pass below run against every screen in it before you mark it ready.

**Batch A, the public surface.** `src/app/page.tsx` (167 Tailwind type utilities), plus
`/terms` (22) and `/privacy` (17). Boards: `W1HomeDesktop`, `W2HomeMobile`, `W3How`,
`W4Care`, `W5Privacy`, `W6Terms`, `W7Access`, `W8Support`. These have no auth dependency
and no migration dependency, so nothing blocks them.

**Batch B, the care partner side.** `/care-partner` (49) and `CarePartnerClient.tsx` (50),
plus the ~11 screens currently sitting behind PR #7. Boards: `E9Partner`, `E19PartnerAdd`,
`E20Received`, `E30PartnerNotice`, `E43CPStart`, `E44NoSend`, `E45CPAccess`, `E46CPLeave`,
`E59CPPays`. Land PR #7 first or fold it into this batch, your call, but do not leave it
in draft while building on top of it.

**Batch C, the remaining allowlist.** `NaturalLanguagePlanComposer.tsx` (55),
`WeeklySummaryView.tsx` (29), `CalendarCard.tsx` (26), `ReminderSettings.tsx` (22) and the
smaller entries. Boards: `E2Add`, `E8Recap`, `E7Calendar`, `E10Remind`, `E41Reminders`,
`E61Ask`, `E55YourPlan`. The allowlist should be empty when this batch lands. If an entry
has to stay, say which and why in the PR body.

**Batch D, the rest of the `E` set.** Every remaining `E*` board not covered above, except
`E21Arrival`, `E63Pair` and `E64Button`, which are out of web scope, and `E18Access`,
which is blocked on the unapplied `mark_attribution` migration. The ~7 pricing screens are
blocked on Stripe and stay out until that lands.

## The QA bar, which changed

A screen counts as converted when all four hold. Check all four, per screen, and say so in
the PR body:

1. The route renders from the component primitives. Not a feature flag, not a branch, not
   one line added to an old file. If a `latestFeatureRolloutEnabled`-style branch still
   serves an old layout, it is not converted.
2. Its entry is gone from the Tailwind allowlist.
3. A screenshot at 390px, signed in, placed next to its board. Layout, band order, control
   placement and copy match the board. Type and colour match the tokens, not the board.
4. Typecheck passes and the test suite passes.

Item 3 is new because a PR was previously approved on items 1, 2 and 4 alone and turned out
to have added a single line to a 1,369-line file. A screenshot next to the board would have
caught it in seconds.

## Division of ownership, revised 28 Dec

You own `src/app` and `src/components` outright.

`src/lib`, `supabase/` and `src/app/api` were mine to write. That created a
queue rather than a check, and it blocks work that cannot be done any other way:
removing the Sign in / Create account fork needs the auth route to treat a known
and an unknown number identically, and the dose answers need their schema.

So: **write them yourself, and I review before merge.** Say in the PR body which
files outside `src/app` and `src/components` you touched and why. Treat a
migration as needing review in particular, because a migration written without
reading the code that writes to the table is how four rounds of defects got into
`mark_attribution`.

Two things still do not move without me, because getting them wrong is not
visible in a test run: anything that changes an RLS policy, and anything that
changes who can read another person's data.

## Open items that are not yours

The `mark_attribution` migration is written and reviewed but has never been applied to any
database, because there is no staging project yet. `E18Access` stays blocked until it is.
Incorporation, Docker and the staging Supabase ref are with Ibrahim.
