# Context: wiring appointments, tasks and every card control

Implementation draft. This file is the answer to "what happens when I press this", for
every control on every card, for both kinds of item, from both sources.

It sits under `build-spec.md`, not beside it. Where the two disagree, `build-spec.md`
wins, and this file is wrong and should be fixed.

---

## 0. The three sentences everything follows from

1. **Two types, and what separates them is who owns the record.** Not where it came
   from. An appointment's truth lives outside Context. A task's truth lives in Context.
2. **A card's controls are a pure function of its type and whether its time has passed.**
   Ranking, personalization, the agent and the care partner may never change them.
3. **Never ask a question the person cannot answer.** This is why an appointment carries
   no outcome buttons before its time, and why `Not yet` no longer exists.

If a change you are about to make breaks one of those three, stop and ask.

---

## 1. The data model, in one table

One table, `items`. `kind` is a column. Do not make two tables: every query in this
product wants both kinds in one chronological list, and splitting them means every read
is a union and every band calculation is written twice.

```sql
kind                     text not null check (kind in ('task','appointment'))
owned_by_context         boolean not null default true
provider                 text          -- null | google | microsoft | apple
external_event_id        text          -- null when unlinked
sync_direction           text not null default 'read'
link_decision            text          -- null | linked | separate
title                    text not null
starts_at                timestamptz   -- null = any time
ends_at                  timestamptz
is_all_day               boolean not null default false
location                 text
join_url                 text          -- video link, from the provider or typed
mark_state               text          -- null | done | attended | did_not_attend | in_progress
marked_at                timestamptz
started_at               timestamptz
reminder_owner           text not null default 'context'
reminder_offset_minutes  integer
moved_from               timestamptz
is_important             boolean not null default false
source_capture_id        uuid
```

`owned_by_context` is the whole hinge. It is **true** when the person created the item
here, **false** when a provider did. It decides one thing: whether `Move` or
`Move reminder` appears. It must never affect sorting, banding, reminders or anything
else, or you will have built a second type by accident.

### Classification

Run this once, at creation, and store the result. Do not re-derive it at render time.

1. `provider` and `external_event_id` present → `kind = 'appointment'`,
   `owned_by_context = false`. No inference, no exceptions.
2. Created in Context, has a fixed `starts_at`, **and** the capture named another party
   or a place → propose `kind = 'appointment'`, `owned_by_context = true`.
3. Everything else → `kind = 'task'`, `owned_by_context = true`.

Rule 2 is a guess, so it never happens silently. The confirmation sentence states it and
one tap reverses it:

> "Physiotherapy at 4:30 on Thursday, at Peachtree Clinic. Saved as an appointment, so
> Context will not move it."

The words "Saved as an appointment" are an underlined control. Tapping it switches
`kind` to `task` before anything is saved.

---

## 2. Which controls render

A single pure function. Write it once, test it directly, and let every surface call it.
If you find yourself deciding controls inside a screen component, you have already
started the drift this spec exists to prevent.

```ts
type Controls =
  | { layout: 'task';       state: 'idle' | 'running' }
  | { layout: 'appt_future'; move: 'move' | 'move_reminder' }
  | { layout: 'appt_past' }
  | { layout: 'none' }          // read only: calendar, care partner, past day

function controlsFor(item, now, viewer): Controls
```

The rules, in order:

1. `viewer.role === 'care_partner'` → `{ layout: 'none' }`. A care partner may see and
   add. They may never mark.
2. Surface is the calendar, a past-day view or the evening preview → `{ layout: 'none' }`.
   Those are orientation surfaces. Marking happens on Today.
3. `item.mark_state` is `done`, `attended` or `did_not_attend` → the row is in
   `Completed today` and its only control is `Undo`.
4. `kind === 'task'` → `{ layout: 'task', state: item.started_at ? 'running' : 'idle' }`.
   **Whether its time has passed does not matter for a task.** A task can be done early
   and it can be done late, and the controls are the same either way.
5. `kind === 'appointment'` and `now < starts_at` → `{ layout: 'appt_future', move:
   owned_by_context ? 'move' : 'move_reminder' }`.
6. `kind === 'appointment'` and `now >= starts_at` → `{ layout: 'appt_past' }`.

For an appointment with `ends_at`, use `ends_at` in rules 5 and 6, not `starts_at`. An
appointment is not over until it is over, and asking "did this happen?" at 2:05 during a
2:00 to 3:00 appointment is exactly the unanswerable question we are removing.

`is_all_day` appointments: treat as past from the end of that day in the participant's
timezone. Never ask the question mid-morning.

### The four layouts

```
task                        appt_future                  appt_past
[  Done  ][In progress]     [   Move   ][More options]   Did this happen?
[  Move  ][More options]     or                          [   Yes   ][   No   ]
                            [Move reminder][More options] [      More options      ]
```

`none` renders the row's information and the chevron, and nothing else.

`Done` and `Yes` are the only filled dark buttons. Everything else is outlined. All
buttons are 17px / 600 / line-height 1 / radius 14 / min-height 52, from
`design-tokens.json`. Do not hand-build any of them.

---

## 3. What each control does

Every one of these is optimistic in the UI and reconciled against the server. Every one
is reversible for the rest of the day. None of them ever writes to an external calendar,
today or after write scope arrives.

### `Done` (task)

```
mark_state  = 'done'
marked_at   = now()
started_at  = null          -- a finished task is no longer running
```

The row animates once into `Completed today` and the band count increments. Cancel every
pending reminder for this item. If the task repeats, create the next occurrence now, not
at midnight, so a person who looks tonight sees tomorrow already there.

Undo restores the previous `mark_state`, clears `marked_at`, and reinstates the
reminders it cancelled.

### `In progress` / `Stop` (task only)

```
started_at  = now()         -- on press
started_at  = null          -- on Stop
mark_state  = 'in_progress' -- on press; back to null on Stop
```

The row moves to the `In progress` band and the button becomes `Stop`. This is the one
place in the product where the state is shown by **location** rather than by the button,
which is deliberate: it keeps the button a pure action and removes the usual toggle
ambiguity of whether a label describes what a thing is or what pressing it will do.

`started_at` is what the "what was I doing?" recovery screen reads. It is the single
most valuable field in that screen, and it exists only because of this button.

Reminders are unaffected. Starting something is not a promise to finish it.

### `Move` (task, or an appointment Context owns)

Two questions, in this order, never one combined picker.

1. **Which day?** `Later today` · `Tomorrow` · `Choose another date`
2. **What time?** `Any time` · `Afternoon` · `Evening` · `Choose a specific time`

```
moved_from  = starts_at     -- so Undo can restore it exactly
starts_at   = <new value>   -- null when the person chose Any time
```

`Any time` means `starts_at = null` and the item lands in `Later today`. It is the honest
option for a person who does not want to commit to an hour, and it must not be buried.

Reschedule every reminder from the new time. The confirmation advisory states in words
where it landed and what did not change:

> "Moved to this evening, it will sit above Go for dinner. Nothing else on your day
> changes."

On an appointment Context owns, the advisory must also say what it did not do:

> "Moved to Thursday at 3. This is your record of it. Nobody else has been told."

That sentence is the entire safeguard against someone believing they have rescheduled a
clinic. Do not shorten it.

### `Move reminder` (appointment from a provider)

Edits `reminder_offset_minutes` only. `starts_at` is untouched and unreachable from
here. Present it as a list of offsets, not a clock: `15 minutes before`, `30 minutes`,
`1 hour`, `2 hours`, `The night before`.

> "Context will remind you an hour before. The appointment itself has not moved."

### `Yes` (past appointment)

```
mark_state = 'attended'
marked_at  = now()
```

### `No` (past appointment)

```
mark_state = 'did_not_attend'
marked_at  = now()
```

**Nothing else happens.** No follow-up question, no reschedule offer, no notification to
the care partner, no tone change anywhere in the app. Context does not know why it did
not happen, and guessing is how this product would start to feel like surveillance.

Both answers move the row to `Completed today` with `Undo`, because both are answers.
`Completed today` means answered, not successful. If that reads oddly in code, the
column name is `mark_state`, not `completed`.

### `More options`

A sheet, never a press and hold. Contents differ by type:

| Task | Appointment |
|---|---|
| Edit | Edit my copy |
| Move | Move / Move reminder |
| Repeat | Move reminder |
| Make important | Make important |
| Add a note | Add a note |
| Remove | It was cancelled |
| | Remove from my day |

`It was cancelled` sets `mark_state = 'did_not_attend'` and adds a note reading
"Cancelled". It is deliberately not a sixth `mark_state`: a cancellation and a
non-attendance are the same fact for every report we will ever run, and the difference
lives in the note.

`Remove from my day` on a provider appointment hides it in Context and does not delete
anything in Google. Say that, in the sheet, before they tap it.

### `Undo`

Available on every marked row for the rest of the day, in the participant's timezone.
Restores `mark_state`, `marked_at`, `started_at`, and `starts_at` from `moved_from`.
Reinstates cancelled reminders. There is no confirmation dialog on Undo, because Undo is
itself the confirmation.

---

## 4. Banding

Bands are computed, never stored. One function, same input, same answer everywhere.

```ts
function bandFor(item, now): 'progress' | 'attention' | 'upcoming' | 'later' | 'completed'
```

1. `mark_state` in (`done`, `attended`, `did_not_attend`) → `completed`
2. `started_at` not null → `progress`
3. Item is from a previous day, or `starts_at` has passed unmarked → `attention`
4. Among unmarked timed items still ahead, the **next three by `starts_at`** → `upcoming`
5. Everything else → `later`

Fixed sequence, always: progress, attention, upcoming, later, completed.

`progress` and `attention` render only when populated. `upcoming`, `later` and
`completed` always render, and an empty one renders its empty state in place. That
asymmetry is the only conditional presence in the product, and `build-spec.md` section 16
is the test for it.

Rule 4's cap of three is a ceiling, not a target. Item four falls to `later`.

---

## 5. Timezone

Every timestamp is stored in UTC and rendered in **the participant's** timezone, from
their IANA zone on the account. Never the device's, never the viewer's.

This governs more than display: day boundaries, "is it past?", which day an item belongs
to, reminder scheduling, `Yesterday's unfinished`, the evening preview, and the
"rest of the day" window for `Undo`.

A care partner in another zone sees the participant's clock, with a line saying so. Show
that line only when the two offsets currently in effect differ, so a DST change does not
make it appear spuriously.

---

## 6. Sync, in both directions that exist

Read is the only direction. `sync_direction` is pinned to `read` and the code must be
written so that flipping it later is a real switch, not a rewrite.

**Inbound.** EventKit on iOS, Calendar Provider on Android, `syncToken` for Google,
delta query for Microsoft, `sync-collection` for CalDAV. Each inbound event upserts on
`(provider, external_event_id)`. An event the person has marked in Context keeps its
`mark_state` through the upsert. **A provider change never clears a mark.** If the
provider moved the event, update `starts_at` and tell the person:

> "The dentist moved this to Friday at 11. Context has updated it."

**Outbound.** None. Not marks, not notes, not moves. Assert this in a test that fails if
any code path issues a write to a provider, and keep that test after write scope is
granted, scoped to marks.

**Dedup.** A provider event that matches an existing Context-owned item on title
similarity and a start time within the window in section 3 is offered as a link, never
merged silently. `link_decision` records what the person chose. This is the Gmail
invitation case: they said yes in Context, then accepted in Google, and the same
appointment arrives twice.

---

## 7. Invitations

An invitation is not a commitment, and must never create an item on its own.

- **Already accepted** in the mail client or calendar → it is a calendar event. Normal
  inbound path. Nothing special.
- **Not yet accepted** → it goes to **captures waiting to be checked**, which render
  above the day and never inside it. Confirmation sentence:

  > "There is an invitation to the memory clinic on Thursday at 3. Would you like it on
  > your day?"

  Yes creates an appointment with `owned_by_context = true`, which means it is movable.
  The sheet must say plainly that saying yes here does not reply to the sender.

Then expect the duplicate: if they later accept in Google, the same event arrives with an
`external_event_id` and must be offered as a link to the item already there.

Reading mail is a far larger permission than reading a calendar. Do not build toward it
without a separate decision.

---

## 8. What the care partner sees

Bands, order, colours and content: identical. Controls: none. The card footer says so in
words, because a screen full of things you cannot press needs to explain itself once.

A care partner is **never notified** of a `No` on an appointment, or of anything moving
to `Needs attention`. They see the band. That is enough. The moment a mark becomes an
event that gets reported, people stop answering honestly and the data gets worse.

---

## 9. What replaced the seen signal

`Not yet` was the only place a person explicitly said "I have seen this and it has not
happened". That distinction matters for the care partner and the clinician export:
no response and seen-but-not-done are very different facts.

Take it from the reminder instead. A delivered reminder that was opened or dismissed sets
`last_seen_at` on the item. It costs the person no tap, and it is more reliable than a
button they may never press.

---

## 10. Tests that must exist

These are not a checklist. Write them as tests.

1. `controlsFor` returns `appt_future` for an appointment whose `ends_at` is in the
   future, and `appt_past` only once `ends_at` has passed.
2. `controlsFor` never returns any layout other than `none` for a care partner viewer.
3. A task's controls do not change when its time passes.
4. `Move` is offered iff `kind = 'task'` or `owned_by_context = true`.
5. No code path writes to a provider. Assert on the HTTP client.
6. An inbound provider update does not clear `mark_state`.
7. `Undo` restores `starts_at` from `moved_from` exactly.
8. `bandFor` never puts more than three items in `upcoming`.
9. Band sequence is identical across a full day, a quiet day and a finished day, and the
   three structural bands are present in all three.
10. Every timestamp renders in the participant's timezone in a test where the viewer's
    timezone differs.
11. The strings `Not yet` and `I went` appear nowhere in the codebase.
12. Marking an appointment `Yes` stores `attended`, and a task `Done` stores `done`.
    The shared visual language never collapses the two values.

---

## 11. Deliberately out of scope here

`I'm on my way`, a single quiet control on an appointment inside its travel window. It is
useful and it is the most reassuring signal a care partner can receive, but it belongs
with the arrival and location work in Row 3 of the canvas, and adding it now would undo
the card this document just simplified. Revisit it there.
