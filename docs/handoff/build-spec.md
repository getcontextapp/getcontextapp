# Context: Unified Today View — Build Spec

Companion to the exported design screens (Home, Full Calendar, Smallest Change).
The screens show layout. This file is the source of truth for behavior. Where they
disagree, this file wins.

---

## 1. Object model

**Two types. There is no third.** What separates them is not where they came from, it is
**who owns the record**.

| | Appointment | Task |
|---|---|---|
| Truth lives | outside Context, or with another party | in Context |
| Authored by | a calendar, an invitation, an arrangement | the person |
| Context may change its time | no, unless Context owns the record | yes, always |
| Fixed time | always | optional |
| Verb | you **attend** it | you **perform** it |

An "event" is not a type. An external calendar entry is an appointment. Something the
person authored with a fixed time is a timed task, unless it involves another party or a
place, in which case Context proposes appointment.

### Classification, in order

1. Has `provider` and `external_event_id` → **appointment**, always. No inference.
2. Authored in Context, has a fixed start time **and** names another party or a place →
   **propose appointment**, `owned_by_context = true`.
3. Everything else → **task**.

Rule 2 is a guess, so Context says the guess out loud in the confirmation sentence and
one tap changes it:

> "Physiotherapy at 4:30 on Thursday, at Peachtree Clinic. Saved as an appointment, so
> Context will not move it."

### owned_by_context

A boolean on every appointment. True when the person created it here, false when it came
from a provider. It decides one thing only: whether `Move` is offered. It never affects
sorting, banding, or anything else.

---

## 2. Marking: the rule that matters most

**Every row can be marked. The mark is stored in Context and is never written back to an
external calendar.** This holds even after Google grants write scope. Marking is a
Context-side record of what the person said, not a calendar mutation.

### The controls are a function of two facts

A card's controls depend on its **type** and on whether **its time has passed**. Nothing
else. Not ranking, not personalization, not the agent, not the care partner.

| | Before its time | After its time |
|---|---|---|
| **Task** | `Done` `In progress` / `Move` `More options` | same |
| **Appointment, from a provider** | `Move reminder` `More options` | `Did this happen?` `Yes` `No` / `More options` |
| **Appointment, owned by Context** | `Move` `More options` | `Did this happen?` `Yes` `No` / `More options` |

### Why `Not yet` was retired

It was one word covering two different moments. Before an appointment's time there is no
outcome to report, so "not yet" is unanswerable. After it, "not yet" is vaguer than the
truth. It also duplicated `Move`, which says the same thing plus when. And an unmarked
item already means not yet, so the button carried no information the empty state did not.

The one thing it did carry was **"I saw this"**. That moves to the reminder: a delivered
reminder that was opened or dismissed is the seen signal, at no cost to the person. Keep
`seen_at` on the reminder record. For a care partner and for the clinician export, no
response and seen-but-not-done are the two most useful facts in the dataset, and they
must stay distinguishable.

### Why an appointment gets no outcome buttons before its time

Never ask a question the person cannot answer. At ten in the morning, an appointment at
two has no outcome. The card carries what is useful then instead: the time, the place or
the video link, and `Leave by 2:35`.

### `Did this happen?`

One question, two blameless answers. It works for in person, video, phone, a home visit,
and one that was cancelled, which is why it beats `I went`. It asks about the event, not
about the person.

- `Yes` → `mark_state = attended`
- `No` → `mark_state = did_not_attend`
- Never `missed`, never `late`, never `no show`, in the UI or in the data.

`It was cancelled` and `It moved` live under `More options`. They are edits, not
outcomes, and they are rarer.

### `In progress` is task-only

For an appointment, Context reads in-progress off the clock, so asking is noise. For a
task it is the answer to "what was I doing", which is a core recovery question.

It is a toggle. Pressed, the item moves into the In progress band and the button becomes
`Stop`. **The state is shown by location, not by the button**, which is what stops the
usual toggle ambiguity of whether a label describes what a thing is or what pressing it
will do.

`started_at` is stamped on press and cleared on `Stop`.

### `Move` versus `Move reminder`

| | Changes | Offered when |
|---|---|---|
| `Move` | the item's own time | Context owns the record: any task, or an appointment with `owned_by_context = true` |
| `Move reminder` | only when Context nudges | an appointment from a provider |

`Move` on an owned appointment must say what it did not do:

> "Moved to Thursday at 3. This is your record of it. Nobody else has been told."

`Move reminder` never touches the event. Reminder ownership is section 4.

### Button hierarchy

`Done` and `Yes` are the only filled dark buttons on a card. Everything else is
outlined. Four buttons of equal weight flatten the hierarchy, and with `Done` and
`In progress` adjacent, one clear primary is what makes a mis-tap unlikely. Both are
recoverable anyway: `Stop` and `Undo`.

`Not yet` does not exist. `I went` does not exist.

---

## 3. Deduplication and linking

One real-world thing gets one row. Never two.

### Link key
A Task may carry `external_event_id` + `provider`. When set, the standalone Appointment
row for that event is suppressed and the two render as **one row with two source chips**
and **one primary action**.

### Match detection (runs at sync time, not at render time)
When a new external event lands, or a new Task is created, look for a probable match:
- normalized title similarity above threshold, AND
- start time within ±30 minutes, AND
- same day

On a hit, raise exactly one confirmation to the user:

> "This looks like something already on your calendar. Keep one, or keep both?"

Persist the user's answer on the pair (`link_decision`: `linked` | `separate`).
**Never ask again for that pair.** An unstored decision turns this feature into the
nuisance it exists to prevent.

Do not auto-merge without confirmation. Do not auto-ignore without confirmation.

---

## 4. Reminder ownership

When a Task is linked to an external event, Context suppresses its own event-time
reminder and fires only a prep or follow-through nudge. The external calendar already
owns the event-time reminder.

Rule: for any given moment in time, exactly one system reminds the user.

---

## 5. Home screen information architecture

Order, top to bottom. This ordering is itself a change: today the action surface sits
below four other blocks.

1. Header (date, greeting, notifications, household, settings)
2. **Timezone line** — a small pill under the header naming whose clock the screen is on
3. Capture field ("Tell Context your plans…")
4. **Today** — one card, five bands, fixed sequence
5. `View full calendar`
6. `Need Help Remembering?`
7. `Call Aishat`
8. End of Day Reflection

`Completed today` is no longer a separate block below the card. It is the last band
inside the Today card, so the whole day lives in one place.

### Timezone

Every time on every screen is rendered in **the participant's** timezone, never the
viewer's, never the device's. This holds for the participant, for each care partner, and
for a care partner in another country.

- Participant's own screen: "All times are yours, Eastern Time"
- Care partner whose device timezone differs: "Shown in Ibrahim's time, Eastern. It is
  7:40 PM where you are"
- The care partner line renders only when the two timezones differ. Same timezone, the
  plain line shows.
- Reminder scheduling, day boundaries, `Yesterday's unfinished` and the evening preview
  all use the participant's timezone. A care partner travelling does not shift anyone's
  day.
- Store the participant's IANA zone on the account. Never infer it per request.

### The five bands inside the Today card

Fixed sequence, top to bottom:

| # | Band | Drawn when |
|---|---|---|
| 1 | **In progress** | at least one item is marked in progress |
| 2 | **Needs attention** | at least one item is overdue or carried from earlier |
| 3 | **Upcoming** | always |
| 4 | **Later today** | always |
| 5 | **Completed today** | always |

**Bands 1 and 2 are exception bands.** They are drawn only when something is in that
state. Drawing them empty every day teaches the person to ignore them, which is the
opposite of what an exception band is for.

**Bands 3, 4 and 5 are structural.** They are always drawn, empty or not, and an empty
one renders its empty state in its usual place.

What the invariant contract protects is therefore **sequence, not presence**. See
section 16.

### What goes in each band

- **In progress** — items the person marked `In progress`. Sorted by when they started.
- **Needs attention** — items whose time has passed unmarked, and items carried from a
  previous day. Never worded as overdue, missed or late. The band's own note reads
  "Still waiting from earlier. Nothing was lost."
- **Upcoming** — the next timed items, **bounded to three**. Three is the cap, not a
  target. Beyond three, the rest fall to Later today. Header reads `UPCOMING · next 3`.
- **Later today** — everything else still to come: timed items past the first three, and
  every untimed item. Collapses to `Show N more` beyond four rows.
- **Completed today** — everything marked today, each row carrying `Undo`, for the rest
  of the day.

Advisory lines (travel time, gaps, conflicts) render inline between the two rows they
concern. Advisory only. Any adjustment the user accepts creates a Context task. It never
edits the external calendar. The advisory must say so in plain words.

### Band colour and delineation

The first build tinted only the header strip and left every row white. Once the person
scrolled past the header, every row looked identical and the band it belonged to was
gone. That is exactly the working-memory load this design is supposed to remove. The
fix has four parts, and all four are required.

**1. The tint covers the whole band.** Header and rows, edge to edge, from one band
header down to the next. The band is a region, not a label.

**2. Rows sit on the tint as white cards.** Radius 16, 1px border in the band's border
value, 10px gap between them, 12px inset from the band edge. Figure and ground, so an
item is legible and the region it sits in is obvious.

**3. A 5px left rail** in the band's rail colour, running the full height of the band.
This is what tells you where you are when the header has scrolled off.

**4. The header is sticky** to the top of the scroll container, on the band's slightly
deeper header tint. Scrolling a long band never leaves the person without a label.

| Band | Band | Header | Border | Rail | Ink | Icon |
|---|---|---|---|---|---|---|
| In progress | `#E8EFE4` | `#DDE8D8` | `#CFDEC8` | `#4E6B42` | `#2F4429` | play circle |
| Needs attention | `#F7E5DC` | `#F2D8CB` | `#E9CBBA` | `#A8542F` | `#5C3A2A` | clock |
| Upcoming | `#E5EBF0` | `#D8E2EA` | `#CBD8E2` | `#51708A` | `#2F4557` | chevron circle |
| Later today | `#F3E9D8` | `#EBDDC6` | `#E0D0B4` | `#8F7434` | `#5E4E36` | sunset |
| Completed today | `#EDEAE3` | `#E4E0D6` | `#D8D3C7` | `#7E7466` | `#4F4740` | check |

**No two bands share a hue.** The earlier palette gave In progress and Completed today
the same sage, and made Upcoming so close to white that it read as no band at all.
Upcoming is now the one cool hue in the product, which is deliberate: it is the band a
person looks at most, and a cool tone against four warm ones is the fastest distinction
the eye makes.

Ink on band clears 6.6:1 everywhere, rails clear 3:1, and every band still carries its
name in words and an icon, so nothing depends on colour alone. There is still no red in
this product. Needs attention is terracotta, and that is on purpose: the band is about
something waiting, not something failed.

Advisory lines (travel time, gaps, conflicts) render inline between the two rows they
concern, on the band's tint, as a card like any other row.

---

## 6. Card anatomy

**The title is the content. Everything else is furniture.** A person scanning this list
is answering one question: what is this. Every pixel spent on chrome is taken from that
answer.

```
[ 4:00 PM ]                          [ From Google Calendar ]   one pill, at most
[ ★ ] Pick up Amal                                   [ chevron ]
Context will remind you 20 minutes before
↻ Repeats every day
[   Done   ] [ In progress ]                                    state
[   Move   ] [ More options ]                                   arrangement
```

### The type scale

| Element | Size | Weight | Colour |
|---|---|---|---|
| Time, an hour | 17 | 700 | ink `#241C14` |
| Time, none | 15 | 600 | muted `#6E6154` |
| **Title** | **21** | **700** | **ink**, line-height 1.28 |
| Detail | 15 | 400 | muted |
| Property | 13 | 600 | muted, with a glyph |
| Provenance pill | 12 | 700 | per tone |
| Button | 17 | 600 | per level |

The title is in the **sans**, not the serif, however large it gets. The serif is the
product's voice for page headings: `Today`, `It's 6:05 PM`. Item titles are the person's
own content, and keeping the two faces apart is what keeps furniture and content
distinguishable.

### Six rules the anatomy enforces

1. **One pill per card, at most.** A pill is a promise that this row behaves
   differently. Spend it on provenance that changes what the person can do: an
   appointment from a calendar, an appointment they added themselves, a task from a care
   partner. **Never on `Context task`**, which is true of almost everything and tells
   them nothing. An absent pill means it is their own task.
2. **Repeats is a property, not a source.** A muted 13/600 line with a glyph, under the
   title. Never a pill, because it never changes what the buttons do.
3. **The time sits above the title.** The old fixed left gutter squeezed titles into a
   narrow column and wrapped long ones three times. The title now has the full width.
4. **The star is inline with the title**, so the most important thing on the card and the
   mark saying it is important are read in one movement.
5. **The chevron is 30px and quiet**, at the end of the title line.
6. **Accessible name.** A card with no pill must still announce what it is to a screen
   reader. Add visually hidden text: "Your own task." Colour and absence are not enough
   on their own.

### Row variants

- `readonly` on the calendar, past days and the whole care partner view: everything
  above, no action block.
- Appointment rows carry their pill and, before their time, their leave-by in the detail
  line rather than as a second chip.

### Card actions

Two rows of two. The top row changes the item's **state**, the bottom row changes its
**arrangement**.

```
Task, before and after its time
[   Done   ] [ In progress ]
[   Move   ] [ More options ]

Appointment from a provider, before its time
[ Move reminder ] [ More options ]

Appointment owned by Context, before its time
[     Move     ] [ More options ]

Any appointment, after its time
Did this happen?
[    Yes    ] [      No      ]
[        More options        ]
```

- All four cells are real buttons, equal size, 54px minimum, 17/600, radius 14, gap 10,
  8px horizontal padding, 7px icon gap.
- **Three levels, not two.** Dark fill for the outcome (`Done`, `Yes`), cream for the
  state (`In progress`, `Stop`), white outlined for arrangement (`Move`,
  `Move reminder`, `No`, `More options`). This is what makes `In progress` read as
  second most important without competing with `Done`.
- **Icons are semantic or absent.** A circled check on `Done` and `Yes`, a circled play
  on `In progress`, a circled square on `Stop`, an arrow on `Move`, a bell on
  `Move reminder`, a circled cross on `No`. Nothing on `More options`: at half width the
  label plus a glyph does not fit, and legibility is never traded for an icon. No
  calendar glyph on `Move`, which does not touch a calendar, and no three-dot glyph
  anywhere in the product.
- A future appointment stacks its two buttons full width rather than pairing them. It
  keeps `Move reminder` legible and it makes a future appointment recognisable as a
  different kind of card at a glance.
- `In progress` becomes `Stop` on sage fill when set, with `aria-pressed`.
- The second row is a single full-width `More options` on a past appointment. The
  question above it already marks the card as different.
- Nothing is reachable only by press and hold, anywhere, ever.

### Move

Two questions, in this order, never one combined picker.

1. **Which day?** `Later today` · `Tomorrow` · `Choose another date`
2. **What time?** `Any time` · `Afternoon` · `Evening` · `Choose a specific time`

`Any time` sends the item to Later today with no hour attached. The confirmation
advisory states in words where it landed and what did not change. A moved item is never
deleted, and `Undo` stays on Today for the rest of the day.

On an appointment Context owns, the advisory adds the line that matters:
**"This is your record of it. Nobody else has been told."**

`Move reminder`, on a provider appointment, is the same two questions scoped to the
nudge, and its advisory says the event is untouched.

---

## 7. Button system

Implement as one shared component, not as hand-placed pairs. Five hand-built pairs is
how the current alignment drift happened.

```
CardActions(item)            // one component, decides from the item alone
  item.type                  // "task" | "appointment"
  item.owned_by_context      // appointments only
  item.time_has_passed       // computed in the participant's timezone
```

`ActionPair` remains the 2-up primitive. `CardActions` composes two of them and is what
every row uses. **It takes no props about ranking, personalization, the care partner or
the agent**, which is how the rule in section 2 stays true by construction rather than
by discipline.

Specification:
- Layout: CSS grid, `repeat(2, minmax(0, 1fr))`, gap 10px, full row width.
- No left indent. Every action row shares one left edge down the whole card.
- Height: min 52px (well above the 44pt minimum).
- Font: 17px, weight 600, `line-height: 1`.
- Radius: 14px.
- Labels centered, both buttons.
- Primary: solid dark fill. Secondary: white with 1.5px border.
- Labels must be short and near-equal length. Long labels break the grid visually.
  Anything longer than two short words belongs in the caption underneath, not on the
  button.
- Every cell is the same button. The only differences are fill and ink: `Done` and `Yes`
  are `#33291F` on ivory, everything else is white with a `#E4D7BE` border and `#5C5043`
  ink, and `Stop` is `#EDF1EA` with `#2F4429` ink.
- Padding is `0 8px` and no icons, so two columns at 390pt hold the longest label,
  `In progress`, on one line.
- A cell spans both columns when it is alone on its row.

---

## 8. Full calendar page

Orientation surface, not an action surface.

- Week and Month toggle.
- Month grid with a dot marking days that have anything scheduled.
- Selected-day list shows both sources with source labels.
- **No marking controls on this page.** No Done, no Yes or No, no In progress.
- Tapping a day scrolls the same Today card component used on the home screen. One
  component, two placements.
- `Back to Today` returns home.

---

### Bands on a calendar day

The band **visual system** is universal: any list of items in this product renders as a
tinted region with a rail, a sticky header, an icon and white row cards.

The **five-band taxonomy** is Today's alone. In progress and Needs attention are about
right now, and a day in the past or the future has no "right now". A calendar day
therefore has two bands:

| Band | Tone | Holds |
|---|---|---|
| **At a time** | `upcoming` | everything with an hour, in order |
| **Any time** | `later` | everything without one |

Plus `Completed today`'s tone, labelled **Marked that day**, on a past day that has
marks, and the journal block beneath.

Never render `In progress` or `Needs attention` on a calendar day. Never render
`At a time` or `Any time` on Today. Same tones, different labels, and the label is what
tells the person which surface they are on.

This rule applies to every day-shaped surface: the week and month calendar day cards,
the past-day view, and the evening preview of tomorrow.

## 9. Sync architecture

The home screen must never wait on an external API call.

### Storage
Sync server-side into a normalized `events` table. The UI reads only that table. Render
latency is then independent of how many calendars are attached.

### Initial connect
- Backfill a bounded window (12 months back is a reasonable default) as a background job.
- Show visible progress.
- Do NOT block first render on backfill.

### Ongoing
Incremental only. Never re-read a full calendar after the first backfill.
- Google: `syncToken`
- Microsoft Graph: delta query
- CalDAV (Apple): `sync-collection`

### Change notification
- Google: watch channels (push)
- Graph: subscriptions (push)
- CalDAV: interval polling, no push available

### Dedup placement
Overlap detection (section 3) runs inside the sync pipeline at write time. It must not
run at render time.

---

## 10. Multi-provider integration

There is no single universal calendar API.
- Google Calendar API
- Microsoft Graph (Outlook / M365)
- Apple: CalDAV only, app-specific password, no OAuth

Three providers means three auth models and three sync mechanics. An aggregator
(Cronofy, Nylas) collapses this into one API and one token model and absorbs the
provider-specific sync work. For a small team this is the recommended path. It also
avoids repeating Google's restricted-scope verification and CASA security assessment per
provider.

**SSO is a separate concern.** SSO answers who the user is. Calendar OAuth answers what
Context may read. Do not bundle them. One sign-in, then a separate, plainly worded
connect step per calendar.

---

## 11. Schema notes

Design now for write access arriving later. Do not rewrite the schema when it does.

One table, `items`. Type is a column, not a table.

| Field | Values | Notes |
|---|---|---|
| `kind` | `task` \| `appointment` | section 1 decides it |
| `owned_by_context` | bool | appointments only; decides `Move` vs `Move reminder` |
| `provider` | null \| google \| microsoft \| apple | |
| `external_event_id` | null when unlinked | |
| `sync_direction` | pinned to `read` today | flip on Google approval |
| `link_decision` | null \| linked \| separate | section 3 |
| `starts_at` | timestamptz, null for an any-time task | always stored in UTC |
| `is_all_day` | bool | an all-day appointment never enters Upcoming |
| `mark_state` | null \| `done` \| `attended` \| `did_not_attend` \| `in_progress` | |
| `marked_at` | timestamptz | |
| `started_at` | timestamptz | stamped by `In progress`, cleared by `Stop` |
| `reminder_owner` | `context` \| `external` | section 4 |
| `reminder_offset_minutes` | int | what `Move reminder` edits |
| `moved_from` | timestamptz, null | what `Undo` restores |
| `is_important` | bool | the star |
| `source_capture_id` | fk, null | which capture produced it |

`mark_state` is one column with five values, not five booleans. `done` and `attended`
are the same gesture on two kinds of thing, and the whole point of keeping them apart is
that a report can tell them apart.

When write scope arrives, flip `sync_direction`. Nothing else changes.

---

## 12. Empty and edge states

Exact copy. These strings are specified, not suggested.

| Situation | Where | Copy |
|---|---|---|
| Nothing planned at all today | Later today band | **"Nothing planned for today."** / "Add something you would like Context to remember." |
| Everything marked | Later today band | **"Today is complete."** / "Everything you planned has been marked. Nothing is waiting." |
| Nothing upcoming but things later | Upcoming band | "Nothing in the next few hours." |
| Nothing marked yet today | Completed today band | "Nothing marked yet today." |

Rules:

- An empty structural band renders its empty state **in its usual position inside the
  Today card**. It is never removed from the DOM.
- An empty exception band (In progress, Needs attention) is not drawn at all. That is
  the one place presence is conditional, and section 16 states the test.
- No empty state uses an exclamation mark, a celebration, a streak or a score. "Today is
  complete." is a statement, not a reward.
- Never blame, never congratulate, never imply the person should have done more.

Other edge states:

- **No calendar connected:** Today shows Context tasks only. One quiet connect prompt,
  not a large empty card.
- **Solo account:** hide care-partner affordances entirely. Do not show a disabled
  `Call` button. Bands, sequence and actions are identical to the dyad.
- **Care partner view:** same bands, same sequence, read-only on participant items. No
  action block on any row, and the card footer says so. May add a task, which appears to
  the participant labeled `From Aishat`. Never silent edits.
- **Untimed external events:** render in `Later today`, not at midnight.

---

## 13. Rollout

Ship in two steps, not one.

**Step 1 (smallest safe change, test first)**
- Move `Today's plan` above the calendar card and all support actions.
- Collapse the calendar card to a two-line `Coming up` strip.
- Add `Move` back alongside `Done`, with `More options` as a visible link.
- Nothing else. No unification yet.

**Step 2**
- Unify into one chronological Today.
- Add marking on appointments.
- Add dedup confirmation.

### Metrics to collect during step 1
- scroll depth to first Done
- taps to first Done
- daily completion rate
- mis-taps on appointment rows (signals the affordance is unclear)
- frequency of "did I already do that" retrieval queries

Do not proceed to step 2 until step 1 data is in.

---

## 14. Explicitly unresolved

Leave these open until step 1 data exists. Do not implement either speculatively.
- Whether `Completed today` should merge into the chronological list rather than sit
  separately.
- Whether untimed tasks should be auto-scheduled into time slots.

---

## 15. Accessibility, non-negotiable

- Every source distinction carries a text label. Never color or icon alone.
- Touch targets 44pt minimum. The spec uses 52px.
- Text contrast 4.5:1, 3:1 at 24px and above. Caption grey on tinted bands needs
  checking.
- Real `<button>`, `<a href>`, `<input>` + `<label>`. No clickable divs. Tab order must
  work.
- `aria-label` on every icon-only control.
- The appointment vs task distinction must survive a screen reader. The chip text is how
  it does.

---

## 16. The invariant information architecture

Added after the second alpha review, revised after the September section rework. This
section is a **constraint on the ranking engine and on any future agent**, not a design
preference. ContextRank, personalization and the conversational agent are the parts most
likely to break it, and they will never read a design canvas.

### Two rules

1. **Context can be complex. The current moment cannot be.**
2. **The sequence is the promise. What fills it changes with your day.**

Rationale: procedural memory for a familiar layout is comparatively preserved in MCI.
A screen that reorganizes itself destroys the one ability the design should be
exploiting. Reducing on-screen information at the cost of layout stability is a bad
trade for this population, and a screen that empties out also reproduces the
disappearing-task fear reported in alpha.

### Order is fixed. Presence is conditional.

This is the revision. The earlier version of this section required every band to render
on every day. That was wrong for the two exception bands: a `Needs attention` header
drawn every morning with nothing under it teaches the person that the header means
nothing, and by the time something is under it they no longer look.

So:

- **Sequence never varies.** In progress, Needs attention, Upcoming, Later today,
  Completed today. Always that order, on every day, for participant, solo and care
  partner.
- **In progress and Needs attention are drawn only when populated.** They are exception
  bands. Nothing else in the product may be conditional in this way.
- **Upcoming, Later today and Completed today are always drawn**, and an empty one
  renders its empty state in its usual place (section 12).

### Never moves

- The four tabs, and their order: Today, Calendar, Notes, Settings
- The microphone, in a fixed position, on every screen
- The capture field at the top of Today
- The timezone line, directly under the header
- **The sequence of the five bands**
- Button labels. `Done`, `Yes`, `No`, `In progress`, `Move`, `Move reminder` and
  `More options` never become other words
- Which controls a card carries: a pure function of `type`, `owned_by_context` and
  `time_has_passed`, and of nothing else
- Their positions within the card, once the set is decided

### May change

- The contents of a band
- The order of items *within* one band
- Whether an exception band is drawn
- Which advisory appears, and its wording
- Greeting and time
- How many items show before `Show more`. Upcoming shows three

### May collapse, never disappear

- `Completed today`, to a count
- `Later today`, to `Show N more`
- An empty structural band renders its empty state **inside its own card, in its usual
  position**. It is never removed from the page
- An unfinished task moves to `Needs attention`, and then to the next morning's offer.
  It is never deleted

### Context may surface on its own

Advisories, noticed patterns, arrival cards, captures waiting.

All of these render **above** the day. None of them reorder the day, none of them add or
remove a band, and none of them take an action.

### Requires explicit user action

Marking anything. Saving anything. Sending anything. Changing a care partner's level.

### Test

Render Today three ways: a full day, a quiet day, and a finished day. Assert:

1. The bands present in each render appear in the canonical sequence
2. `Upcoming`, `Later today` and `Completed today` are present in all three
3. `In progress` and `Needs attention` are present **iff** they have at least one item
4. Tab bar and microphone at identical coordinates in all three
5. No structural band is removed from the DOM; empty ones render their empty state
6. Upcoming never renders more than three items

This is a build test, not a review checklist. A principle nobody can check gets
violated by the third sprint.

### Naming note

`Notes` stays. Alpha participants already use Notes on their phones and describe the
activity that way. Do not invent vocabulary for a population whose advantage is
recognition over recall. Context's innovation belongs behind the interface, not in new
terminology.

The same reasoning retired `I went` and `Not yet` rather than renaming them. A past
appointment is asked one plain question, `Did this happen?`, because that sentence works
for an in-person visit, a video call and one that was cancelled alike.

---

## 17. Screen graph

Four destinations. Everything else is a state reached from one of them.

```
Today ──┬─ Capture ─ Confirm ─┬─ (saved) ─ Today
        │                     └─ Unsure ─ Edit ─ (saved) ─ Today
        ├─ Task detail ─ More options ─ (edit / move / repeat / important / note / remove)
        ├─ Move ─ which day ─ what time ─ (moved) ─ Today
        ├─ Trip ─ Timeline
        ├─ Help remembering ─┬─ Ask Context (stage 3)
        │                    └─ I need help now
        ├─ Completed today (collapsed count → expanded, undo)
        ├─ Yesterday's unfinished (morning only, once)
        └─ Evening preview (at the chosen time)

Calendar ─ Week ⇄ Month ─ Day ─┬─ that day's items (read only)
                               ├─ that day's journal entries
                               └─ Move an item from a past day  ← date correction lives here

Notes ─ Notes ⇄ Journal ─┬─ Note ─ Make it a reminder ─ (1 found) ─ Confirm
                         │                             └─ (many found) ─ Pick ─ Confirm
                         └─ Journal ─ Patterns over time ─ Share with a clinician

Settings ─ Reminders / Seeing and hearing / Devices / Household / Your information
```

**Care partner** is a separate app mode with its own Today, journal, nudge flow and
participant switcher. It is not a tab inside the participant's app.

**Rules.**
- Every screen reachable in at most two taps from a tab.
- Back always returns to where the person came from, never to a default.
- No modal blocks the back path.

---

## 18. Capture, five inputs, one confirmation

| Input | Path |
|---|---|
| Typing | Capture → SentenceConfirm |
| Voice | Listening → transcript → SentenceConfirm |
| Photo / OCR | Camera → extracted text shown → SentenceConfirm |
| Siri / Gemini | Arrives → **waits** → SentenceConfirm |
| Hardware button | Captures waiting count on Today → SentenceConfirm |

**The invariant:** nothing from any input is saved without the person seeing a sentence
and agreeing. An assistant or a device may deliver, never commit.

**Multiple activities in one input.** Each becomes its own item with its own sentence,
selectable individually. Never merged into one vague task. The original text is kept and
linked; it is not consumed.

**Nothing found.** Say so plainly, offer to write it manually. Never invent a task from
text that was not understood.

---

## 19. The evening preview

Participants reported reviewing tomorrow before bed. This gives the day an explicit
close, which it currently lacks.

**Trigger.** A time the person chooses, default 8:30 PM. A notification, not a takeover.
Skipping it costs nothing and it does not re-ask.

**Contents, in order.** Today is finished (a count of what was done, and where unfinished
items went) → End of Day Reflection → Tomorrow's items → Worth doing tonight →
Say anything → Goodnight.

**Worth doing tonight** is the part that earns the screen. Preparation items derived from
tomorrow's commitments, actionable now. Not a review, a setup.

**Anxiety rules, enforceable in review.**
- Never the words busy, heavy, packed, full, behind, overdue, missed, late.
- No count rendered as a warning. No red. No alarm tone.
- A fuller day gets one offer to move one thing, then stops asking.
- No streaks, scores or congratulation. A bedtime screen that praises you is one you
  avoid on the days you did less.

**Goodnight** closes the day and states the quiet period. Open question for the alpha:
whether it should silence the whole phone or only Context.

---

## 20. Notification timing, budget and channel

This section replaces the earlier cadence rules. It is derived from the research report at
`research/Reminder timing for MCI.md`. Read that file before changing any number here.

### 20.1 The governing principle

A notification exists for one case only: time is running out and the person is not looking
at the app. Everything else is display. Context already has a standing, always-current
surface in the banded Today list, which costs nothing to glance at. Load the surface, not
the notification stream.

**Correction, 23 December 2026.** Two claims previously stated here as established are
withdrawn. An evidence audit found neither is supported.

1. *"In MCI the failing stage of prospective memory is monitoring, not retrieval."* A
   meta-analysis of 46 studies and 4,668 participants found no reliable difference between
   event-based (g = -0.82) and time-based (g = -0.89) deficits, p = .721. There is no
   basis for singling out monitoring.
2. *"Time-interval estimation is objectively poor while subjective time experience is
   intact."* Coelho et al. (55 MCI, 57 controls) found the reverse: interval estimation was
   unchanged and the subjective passage of time was altered. The scaled-error figures
   quoted above should not be used.

What still holds, and what the rule actually rests on: in mild AD, success on purely
time-based intentions was 0%. That alone supports not firing at the due moment, because a
notification at the due moment is a deadline notice rather than a reminder. The rule below
is kept on that narrower ground.

**Rule.** No notification of any kind fires at T-0. This is an acceptance criterion.

### 20.2 The ladder

Every item computes its reminder schedule from time remaining at the moment it is saved.
Nothing is stored as a fixed calendar template.

| Item kind | Rungs |
|---|---|
| Appointment with travel | Evening before (8pm anchor), morning of (8am anchor), one push at `start - travel - prep - 10min` |
| Appointment, no travel | Morning of (anchor), one push at `start - prep - 10min` |
| Timed task, under 10 min of work | One push at T-15 |
| Timed task, needs setup or materials | One push at T-30 |
| Untimed task | No push, ever. Anchors only |
| Recurring task | As timed, suppressed once completed before the push window on 3 of the last 5 occurrences |
| Event with a location | Appointment rules |
| Event with no location | Timed task rules |
| All-day item | No push. Anchors only, with a day count ("day 2 of 3") |
| Multi-day item with a deadline | Converts to a timed task on the final day, then normal ladder |
| Duration timer | See 20.7 |

Nothing at T-0 on any row. An arrival check at `start + 15` goes to the care partner only,
never to the person.

**Lead time beyond 7 days does nothing.** Between 1 and 7 days, lead time had no measured
effect on attendance (TURNUP, NIHR). What did change outcomes was the number of reminders:
in a Kaiser Permanente Colorado trial of 54,066 appointments, no-show was 5.8% with a
3-day reminder only, 5.3% with 1-day only, and 4.4% with both, with no satisfaction
penalty. Content specificity beat volume (Hallsworth et al., PLOS ONE 2015). Event
anchoring being superior to clock anchoring is **not** supported (2023 Neuropsychology
Review meta-analysis, p = .467), so keep clock times.

**Rule.** Maximum two pushes per item, ever. No item gets a third. No escalation in tone,
volume, frequency or modality across rungs.

### 20.3 Items added late

Compute the ladder from time remaining. The save confirmation is the first rung and comes
off the item's two-push allowance.

| Time remaining at save | Behaviour |
|---|---|
| More than 24h | Full ladder |
| Same day, later | Skip the evening rung. Confirm on save, then the T-minus push |
| Under 2h | One push at T-minus. If T-minus has already passed, fire at once with different wording: "[item] is at [time], about [N] minutes from now" |
| Under the prep buffer | No push at all. Confirm on save and say the time is close: "Saved. [item] at [time]. That is soon." |
| Already past | Save as past. Offer Done or Missed. Never push |

### 20.4 Long horizon

The date lives in the calendar. The ladder lives in the last 7 days. Anything the person
must do earlier becomes its own dated task.

- Birthdays and anniversaries: annual record, silent until 7 days out, when a card appears
  with a prep prompt. Normal ladder on the day. A gift or a call is a separate task with
  its own date.
- Appointments booked months ahead: confirm at save, then silence. Rungs at 7 days, 1 day,
  morning of, T-minus. That is the two-reminder finding, not more.
- Any appointment with preparation (fasting, paperwork, a ride, pausing a medication):
  the app creates a prep task dated backward from the appointment, and that task carries
  its own ladder. The far horizon earns its keep through prep tasks, never through an
  earlier reminder.
- Far items never appear in Today. Today is only what is actionable today. They live in
  `Coming up`, outside the five bands.

### 20.5 The daily budget

The unit of budgeting is the day, not the item. Per-item rules multiplied by N items is
exactly how a person gets overwhelmed.

**Three anchors** at 8am, 12pm and 8pm. These are digests, not reminders.

**There is no 4pm anchor.** It is retired for the same two reasons the 4pm SMS was retired
in `sms-messaging.md` section 3: it repeated the midday message, which is the configuration
associated with frustration and uncertainty, and it falls inside the sundowning window,
which opens at 4pm to 5pm and affects roughly a fifth of community-dwelling people with
dementia. Anything that asks the person to decide or produce belongs in the morning, where
65 to 70% of adults over 60 are at their chronotype peak.

**Three item-level pushes per day, hard ceiling, and they are spent on tasks only.**

Outside the cap entirely: medication (20.6), appointments, changes and cancellations
(20.8), safety. Inside the cap, strictly: tasks. A missed task is recoverable. A missed
dose or a missed clinic visit is not.

Spacing rules, applied across every channel:

- No two pushes within 60 minutes of each other.
- Any two pushes that would land within 30 minutes merge into one message.
- Nothing before 7am or after 8pm, except a medication dose the person scheduled there.
- One push per hour maximum, full stop.

**Tiers decide who gets the push, not chronology.**

| Tier | Contents | Push |
|---|---|---|
| 1 | Appointments with travel, medication, anything whose consequence lands outside the person's control (someone waiting, a dose, a ride) | Always, outside the cap |
| 2 | Timed tasks where the person chose a time | Only if budget remains |
| 3 | Untimed tasks, habits, intentions | Never |

When Tier 2 exceeds the remaining budget, those items do **not** get individual pushes.
They fold into the next anchor, which names them with their times.

**Evidence gap, stated plainly.** No trial establishes the correct daily notification
count for MCI. Three anchors plus three is a defensible default built from the two-reminder
appointment finding and the alert fatigue literature. It is a number the alpha must test,
not a settled result.

### 20.6 Medication

Its own channel, its own budget line, capped by dose count rather than by a number. Never
merged into a task push. Never counted against the three.

- One repeat at +15 minutes if the dose is unacknowledged. Then stop.
- For medication flagged high-risk only, the care partner at +30.
- No third attempt. Indiscriminate alerting drives clinical override rates past 90%, and
  the same habituation applies here.
- The record stores whether each medication is in a dose pack or pillbox. The adherence
  literature consistently shows packaging outperforms reminders alone, so the app must not
  present itself as the only safeguard, in copy or in onboarding.

### 20.7 Duration timers

A separate object, not a task. A task is prospective memory. An interval timer is
vigilance while the person is present and occupied. Different failure, different design.

- Started by the person. It has a duration, not a due time.
- One alert at the end. One at 80% only if the duration exceeds 30 minutes, worded as
  "about [N] minutes left on [thing]".
- The end alert repeats every 2 minutes until acknowledged, up to 5 times. This is the
  **only** place in Context where repeating is correct, because the consequence is physical
  and the person is in the room.
- Renders as a live countdown, not a card in a band. Text always names what it is for,
  never a bare clock.
- Care partner is notified only if the 5th alert goes unacknowledged.

**Evidence gap.** There is no MCI-specific literature on kitchen timer alerting. This is
drawn from cooking safety and stove monitoring work, not from a trial. Treat it as a
hypothesis to test with participants.

### 20.8 Change notifications

A distinct class, and the highest priority one, because acting on a stale plan is the
costliest error available to the person.

- Immediate. Outside the budget. Never batched. Never merged.
- Must state both states: "[appointment] moved from [old time] to [new time]."
- Cancellation ranks above everything else in the system.
- Care partner mirrored on every change.
- After the change, recompute the ladder and re-state the new time at the next anchor.
  That rehearsal is what replaces the old memory trace instead of leaving a competing one.

### 20.9 Grouping

Evidence: in a randomised field experiment with 237 participants, notifications batched
three times a day produced more attentiveness, better mood, lower stress and a greater
sense of control than the normal stream. Hourly batching gave almost no benefit. Zero
notifications raised anxiety and fear of missing out. Batched digests beat both a stream
and silence, and the interval must be coarse.

- **Anchors group freely.** Name items with times, up to three names, then "and [N] more".
  Never more than three names in one message. The purpose is orientation, not recall.
- **A T-minus push names exactly one item.** Grouping at the moment of action splits
  attention precisely when the person has to move. If two items fall in the same window,
  the earlier one gets the push and the other appears in the app and the next anchor.
- **Overdue nudges group.** "[task] and 2 others are still waiting", plus the app link.

### 20.10 Conflicts and overlaps

Resolved at save, never at delivery.

- Detect collisions and travel-window overlaps when the item is saved, flag them on the
  card, and let the person choose then.
- At delivery, only the earlier item gets the push. An item falling inside another item's
  travel window is suppressed to the anchor.
- Never send two pushes about a collision. That asks the person to hold two competing
  plans at the worst possible moment.

### 20.11 Support levels and the spectrum

Support level is set at onboarding with the care partner and is **per domain**, not global.
Someone can need heavy support for medication and none for social plans.

| Level | Anchors | Pushes | Cap |
|---|---|---|---|
| Light | 8am, 8pm | Tier 1 only | 3/day |
| Standard | 8am, 12pm, 8pm | Tier 1 and 2 | 6/day |
| High | 8am, 12pm, 8pm | Tier 1 and 2, wider prep buffers, care partner mirrored on Tier 1, completion confirmation on medication | 6/day |

**Never move someone up a level silently.** The person and the care partner both see the
proposal and accept it. Silent escalation is what makes an assistive tool feel like
surveillance, and it is the first reason people abandon them.

### 20.12 Progression

Fixed cadence, not drift.

- Review support level every 90 days, prompted to person and care partner together.
- The app presents observed data, never a verdict: missed rate, response latency, how far
  the learned buffer has moved.
- Never auto-escalate a level.
- Surface a suggestion to seek clinical review if the Tier 1 missed rate doubles across a
  rolling 8 weeks.

### 20.13 Solo users

The fallback ladder goes to the person, wider, not to nobody.

- Tier 1 items get one extra self-directed check at a longer interval.
- An optional trusted contact, opted into item by item. Never auto-shared.
- A solo account must never read as a degraded one in copy or layout.

### 20.14 Sensory

Not an edge case. In a population study of 5.4 million older adults, among those with
cognitive impairment 22.2% had hearing impairment alone, 9.9% vision alone and 16.0% both.
Close to half the cohort. Warnock et al. tested eight reminder modalities with older users
and found tactile and olfactory performed worst, at 75 to 80% accuracy, and should not
carry urgent reminders.

- Every notification goes out in at least two modalities. Always sound plus visible text.
- Vibration is a third channel, never the only one.
- Type size and contrast are set at onboarding, not buried in settings.
- SMS is the strongest accessible fallback, because it inherits whatever accessibility
  settings the person already has on their phone.

### 20.15 Delivery failure

Push is not delivery.

- Tier 1 requires a receipt. No receipt within 5 minutes, or notification permission never
  granted, falls to SMS.
- SMS failure on a Tier 1 item goes to the care partner.
- Log every channel attempt with its outcome, so delivery rate is reportable in the alpha.
- Never send push and SMS for the same item unless the push went unacknowledged. Otherwise
  the day's count silently doubles.

### 20.16 Timezone and travel

- Everything schedules in the person's home timezone until they confirm a change.
- Never silently reshift times.
- On a detected timezone change, ask once, at the next anchor.

Time disorientation is the deficit being designed around. The app must never become a
second source of it.

### 20.17 Location cues

Deferred to Row 3, but the guard is fixed now: geofence cues are Tier 1 only, one per item
per day. False positives destroy trust faster than a missed reminder does.

### 20.18 Learning, which is what keeps the system quiet

Habituation is the real enemy, so the app watches its own performance and reduces itself.

| Signal | Response |
|---|---|
| A push dismissed with no action 3 consecutive times for an item type | Stop pushing that type for this person. Move it to anchors |
| An anchor opened under 30% across 2 weeks | Drop that anchor |
| Item completed before its push window on 3 of the last 5 occurrences | Drop the push, keep the card |
| Prep buffer | Rolling median of the last 5 observed gaps, plus 10 minutes, capped at 90 |

Default prep is 30 minutes plus mapped travel until there are five observations. **Do not
ask the person to estimate their own prep time.** Self-estimates fail for the same reason
the on-time reminder fails.

The system should get quieter the longer someone uses it. That is a reportable metric.

### 20.19 Acceptance criteria for this section

1. Zero notifications fire at T-0, any item type.
2. Zero Tier 3 pushes.
3. Zero cases of two pushes inside 30 minutes.
4. Zero automatic support-level escalations.
5. No item ever receives a third push.
6. Task pushes per day never exceed 3.
7. Medication and appointment pushes are never counted against the task cap.
8. A change notification is never batched or delayed.
9. Every notification carries at least two modalities.
10. Median task pushes per person per day trends down from week 1 to week 8.
11. Self-reported burden (single item at 4 and 8 weeks) flat or lower while completion rate
    holds. This pair is the honest test of "fully reminded and not overwhelmed".

### 20.20 Haptics

| Event | Pattern |
|---|---|
| Capture started (mic or button) | Single short |
| Capture landed and is waiting | Double short, distinct from the first |
| Marked done | Single soft |
| Undo | Single soft, same as done |
| Could not understand | Single long, never a buzz that reads as failure |
| Nudge received | Single short, once, never repeated |

The second haptic is the receipt. On the hardware button, which has no screen, it is the
only proof the capture worked, so it must be unmistakably different from the first.

### 20.21 Sources

- TURNUP appointment reminder trial, NIHR: https://eprints.soton.ac.uk/414831/1/Manuscript_14082017.pdf
- Hallsworth et al., PLOS ONE 2015: https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0136161
- Prospective memory in MCI, Neuropsychology Review 2023: https://link.springer.com/article/10.1007/s11065-023-09626-y
- Time estimation and prospective memory: https://link.springer.com/article/10.3758/s13421-025-01708-x
- Appointment reminders and no-shows, JAMA Internal Medicine: https://jamanetwork.com/journals/jamainternalmedicine/fullarticle/2605527
- Fitz et al., batching notifications, Computers in Human Behavior 2019: https://www.sciencedirect.com/science/article/abs/pii/S0747563219302596
- Warnock, McGee-Lennon and Brewster, multimodal reminders with older users: https://journals.sagepub.com/doi/10.1177/1460458212440979
- Fuller-Thomson et al., sensory and cognitive impairment in 5.4 million older adults: https://pmc.ncbi.nlm.nih.gov/articles/PMC9198776/
- Digital health interventions for medication adherence in older adults, systematic review: https://onlinelibrary.wiley.com/doi/full/10.1111/ajag.70206

---

## 21. Voice, AI and external services

Stated as intent and constraints. Vendor and library choices are yours, made with the
team, not fixed here.

**Transcription must:**
- return partial results, for the listening screen
- expose a confidence value, so the two-sentence path can trigger
- keep the audio until the person resolves the capture
- degrade to the failure screen, never to silence
- be validated against the participants' own voices before any voice test runs. A failed
  voice arm caused by a bad transcriber reads as a design finding and would be wrong.

**Parsing must:**
- produce every field the sentence states, with a confidence for each
- never emit a field the sentence does not show
- return multiple items when the input contains multiple activities
- return zero items honestly rather than guessing

**Ranking (ContextRank) may:** order items within a section, choose which advisory to
show, decide what collapses.
**Ranking may not:** reorder sections, hide a section, change a label, move the mic.
See section 16. This is the constraint most likely to be broken.

**Calendars.** Google now, read only. Microsoft Graph and CalDAV later. An aggregator
(Cronofy, Nylas) collapses three auth models into one and is the recommended path.
Google write scope flips `sync_direction`, changes nothing else.

**Assistants.** Siri and Gemini deliver into a waiting state. They never commit.

---

### Photographs and the items they contain

A photograph of a note or letter is saved independently of anything Context reads
from it. Keep it in private Supabase storage, scoped to the owner through RLS.
Only short-lived signed links can open it. The only outside service that receives
the image is Anthropic, to read the words in it. Nobody reviews the image by hand.
A deleted photo is gone within thirty days.

The photo can be kept on its own. Extracted items stay in review until the person
has seen each one written out, chosen to keep it, and confirmed it. An unreadable
photo never creates an item.

## 22. Failure states, all of them

Every one of these has a designed screen. None may fall back to a spinner or a toast.

| Failure | Behaviour |
|---|---|
| Could not understand speech | Show the garbled transcript. Context takes the blame. Four ways out. Audio kept. |
| Offline | Day still works. Marking works. A "waiting to send" list. Says what is unavailable. |
| Calendar sync failed | Last synced time shown. Day renders from the local table regardless. |
| Assistant delivered nonsense | Sits in waiting, never saved. |
| Hardware button out of range | Keeps the recording, sends on reconnect. |
| Hardware button low | One notice, a week ahead, once. Never urgent. |
| Photo unreadable | The photo is kept as a note. No task invented. |
| Nudge undeliverable | The care partner is told it did not arrive. It does not silently retry forever. |
| Lost phone | Sign out from another device. Nothing was stored only on the phone. |

---

## 23. Voice and tone, enforceable in review

1. Never blame the person. "I did not catch that properly" not "Sorry, I didn't understand you".
2. Time of day in words. "9 in the morning", never "9 AM".
3. No words that imply failure: overdue, missed, late, behind, busy, heavy.
4. State the limit alongside the offer: "Your Google calendar is not changed."
5. Their words are kept verbatim and shown as theirs, in quotes, distinct from anything
   Context inferred.
6. Never claim certainty Context does not have. Two options beat one confident guess.
7. Plain words over product words. "Say it again" not "Retry".
8. Nothing disappears. If something moved, say where it went.

---

## 24. Acceptance criteria

The build is right when these pass, not when the screens look correct.

1. Every button label renders at 17/600, except the single green page action at 19/700.
2. Today rendered full, quiet and finished keeps the canonical band sequence; the three
   structural bands are present in all three; the two exception bands are present iff
   populated; tab bar and mic at identical coordinates.
3. No task is ever deleted by the passage of time.
4. No mark ever reaches an external calendar.
5. Nothing from any of the five inputs is saved without a confirmed sentence.
6. Every confirmation sentence names every field it set.
7. One reminder per moment, across every channel and system.
8. Every destructive action is reversible for the rest of the day.
9. Every source and band distinction survives greyscale and a screen reader.
10. Tab order works on every screen with no clickable divs anywhere.
11. Every time rendered anywhere resolves in the participant's timezone, including in a
    care partner session whose device is in another zone.
12. `Upcoming` never renders more than three items.
13. No action is reachable only by press and hold. Every row's `More options` is a
    focusable, visible control.
14. Marking an appointment `Done` stores `attended`, and marking a task `Done` stores
    `done`. The shared label never collapses the two values.
15. No two bands render the same band colour, and every band's tint reaches its last
    row, not just its header.
16. Scrolling Today never leaves a row on screen without a visible band label: the band
    header is sticky and the left rail runs the band's full height.
17. Every list of items in the product renders as a band. No screen anywhere shows a
    plain uppercase group header over untinted rows.
18. `In progress` and `Needs attention` never render on a calendar day; `At a time` and
    `Any time` never render on Today.
19. Every card renders at most one pill, and no card renders a `Context task` pill.
20. Every item title renders at 21/700 in the sans face. No card renders a title smaller
    than its own button labels.
21. No button label is clipped or wrapped at 390pt, at the default and the largest text
    size. Assert `scrollWidth <= clientWidth` on every button.
19. A card's controls are derivable from `type`, `owned_by_context` and
    `time_has_passed` alone. Render the same item under every ranking, every
    personalization state and both account types and assert the controls are identical.
20. No appointment shows an outcome control before its time.
21. `Move` never appears on an appointment with `owned_by_context = false`, and
    `Move reminder` never appears on a task.
22. Marking an appointment `Yes` writes `attended`; `No` writes `did_not_attend`. The
    string `missed` appears nowhere in the codebase.
23. The labels `Not yet` and `I went` appear nowhere in the codebase.
24. No notification of any kind fires at an item's due time. Assert every scheduled
    delivery is strictly before `due_at`, on both push and SMS.
25. No item ever receives more than two pushes across its whole lifetime.
26. Task-class pushes per person per day never exceed 3. Medication, appointment and
    change notifications are never counted against that cap.
27. No two notifications are delivered to the same person within 30 minutes.
28. Tier 3 items (untimed tasks, habits, intentions) generate zero pushes.
29. No support level is ever raised without a recorded acceptance from both the person and
    the care partner.
30. A change or cancellation notification is never batched, delayed or merged.
31. Every notification is delivered in at least two modalities.
32. There is no 4pm anchor and no 4pm SMS.
