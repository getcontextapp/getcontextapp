# Codex task: notification timing, budget and channel

## What this changes and why

Participants complained that reminders arrive exactly at the due time. That is the defect.
A notification at T-0 is a deadline notice, not a reminder. In MCI the failing stage of
prospective memory is monitoring, not retrieval, and time-interval estimation is objectively
poor while subjective time experience is intact, so the person never feels the drift. In
mild AD, success on purely time-based intentions was 0%.

This task replaces the entire notification scheduling layer. It is not a tweak to an offset.

## Read these first, in this order

1. `docs/handoff/build-spec.md` section 20 in full. **This is the specification.** Every
   number, table and rule in this task comes from there. If anything in this prompt appears
   to disagree with section 20, section 20 wins.
2. `docs/handoff/build-spec.md` section 24, acceptance criteria 24 through 32.
3. `docs/handoff/sms-messaging.md` sections 3 and 4, which are already aligned with
   section 20. The SMS class previously called "due now" is now "T-minus".
4. `docs/handoff/research/Reminder timing for MCI/` and
   `docs/handoff/research/SMS wording for MCI reminders.md`. **Context only.** Do not
   implement from the research notes. They exist so that future changes to these numbers
   can be argued from evidence rather than taste. Do not delete them.

## Scope

In scope: the scheduling layer, the delivery layer, the channel decision, the daily budget,
the tier classifier, grouping, support levels, the learning signals, the duration timer
object, and the change notification class.

Out of scope: card anatomy, button system, bands, colour, typography, calendar layout,
copy for anything other than notification bodies, location and geofence cues (Row 3),
pricing, onboarding screens that do not exist yet.

Do not change any existing UI component's visual design. If a rule here requires a new
surface (a `Coming up` view, a countdown for timers, a support-level review prompt), build
it from the existing kit in `docs/handoff/boards/` and `docs/handoff/components.md` and
match it exactly. No new visual language.

## Implementation, in order

### 1. Replace the scheduler

Delete any code that schedules a notification at `due_at`. Build a pure function:

```
scheduleFor(item, now, profile) -> Delivery[]
```

`Delivery` carries `{ itemId, fireAt, rung, tier, channelPreference, bodyTemplate }`.

It must be pure and unit-testable with a frozen clock. The schedule is computed from time
remaining at save, never stored as a fixed template. Recompute on every edit to the item's
time, on every support-level change, and on a change notification.

Rungs come from the table in section 20.2. Cover every row: appointment with travel,
appointment without travel, timed task under 10 minutes of work, timed task needing setup,
untimed task, recurring task, event with a location, event without, all-day item, multi-day
item with a deadline, duration timer.

Late-added items follow the table in section 20.3. The save confirmation is rung one and
spends one of the item's two pushes.

Long-horizon items follow 20.4. An appointment with preparation creates a **separate dated
prep task**, which carries its own ladder. Do not put preparation into the appointment's
reminder body.

### 2. Tier classifier

```
tierFor(item) -> 1 | 2 | 3
```

Per section 20.5. Tier 1 is appointments with travel, medication, and anything whose
consequence lands outside the person's control. Tier 2 is timed tasks where the person chose
the time. Tier 3 is untimed tasks, habits and intentions.

Tier 3 must be provably unable to produce a push. Enforce it in the scheduler, not only in
the sender, and assert it in a test.

### 3. Budget and spacing

A per-person, per-day budget enforced at the send boundary, so that push and SMS share it.

- Three anchors: 8am, 12pm, 8pm. There is no 4pm anchor.
- Three task-class pushes per day, hard ceiling.
- Medication, appointments, changes and cancellations, and safety are **outside** the cap.
- No two deliveries within 60 minutes. Two that would land within 30 minutes merge into one.
- Nothing before 7am or after 8pm, except a medication dose the person scheduled there.
- One delivery per hour maximum.

When Tier 2 exceeds the remaining budget, those items do not get individual pushes. They
fold into the next anchor, which names them with their times.

### 4. Grouping

Two different behaviours, and conflating them is the bug to avoid.

- Anchor digests and overdue nudges group. Name up to three items with times, then
  "and [N] more".
- A T-minus delivery names exactly one item. Never group at the moment of action. If two
  items fall in the same window, the earlier one gets the delivery and the other appears in
  the app and the next anchor.

### 5. Medication channel

Its own budget line, capped by dose count, never merged into a task delivery, never counted
against the three. One repeat at +15 minutes if unacknowledged, then stop. Care partner at
+30 for medication flagged high-risk only. No third attempt.

Add a field recording whether each medication is in a dose pack or pillbox, and surface it
in onboarding. Copy must not present the app as the only safeguard.

### 6. Change notifications

A distinct class with its own sender path. Immediate, outside the budget, never batched,
never merged. The body states both states: `"[item] moved from [old time] to [new time]"`.
Cancellation is the highest priority in the system. Care partner is mirrored on every change.
After the change, recompute the ladder and re-state the new time in the next anchor.

### 7. Conflicts and overlaps

Detect at save, not at delivery. Flag the collision or travel-window overlap on the card and
let the person resolve it then. At delivery, only the earlier item is sent, and an item
inside another's travel window is suppressed to the anchor. Never send two deliveries about
one collision.

### 8. Duration timers

A new object, not a task. Started by the person, has a duration and no due time.

One alert at the end. One at 80% only if the duration exceeds 30 minutes. The end alert
repeats every 2 minutes until acknowledged, up to 5 times. **This is the only place in
Context where repeating is correct.** Renders as a live countdown, not a banded card. Text
always names what it is for. Care partner only if the fifth alert goes unacknowledged.

### 9. Support levels

Per domain, not global, per the table in section 20.11. Light, Standard, High. Stored per
domain with an explicit acceptance record from both the person and the care partner. No code
path may raise a level without that record. Assert this in a test.

### 10. Progression review

A 90-day review prompt shown to person and care partner together. It presents observed data
only: missed rate, response latency, learned buffer drift. It never states a conclusion about
the person's cognition. Surface a suggestion to seek clinical review when the Tier 1 missed
rate doubles across a rolling 8 weeks.

### 11. Solo users

No care partner means Tier 1 fallbacks route to the person at a longer interval, plus an
optional trusted contact opted into item by item. Never auto-share. A solo account must not
read as degraded in copy or layout.

### 12. Multi-modality

Every delivery carries at least two modalities: sound plus visible text always. Vibration is
a third, never the only one. Expose type size and contrast in onboarding, not buried in
settings. Rationale in section 20.14, which is also why this is not optional.

### 13. Delivery failure and fallback

Push is not delivery. Tier 1 requires a receipt. No receipt within 5 minutes, or permission
never granted, falls to SMS. SMS failure on a Tier 1 item goes to the care partner. Log
every channel attempt with its outcome in a queryable table so delivery rate is reportable.
Never send push and SMS for the same item unless the push went unacknowledged.

### 14. Timezone

Schedule in the person's home timezone until they confirm a change. Never silently reshift.
On a detected timezone change, ask once, at the next anchor.

### 15. Learning signals

Per the table in section 20.18.

- Push dismissed with no action 3 consecutive times for an item type: stop pushing that type
  for this person, move it to anchors.
- Anchor opened under 30% across 2 weeks: drop that anchor.
- Item completed before its push window on 3 of the last 5 occurrences: drop the push, keep
  the card.
- Prep buffer: rolling median of the last 5 observed gaps plus 10 minutes, capped at 90.
  Default 30 minutes plus mapped travel until 5 observations exist.

**Never ask the person to estimate their own prep time.** Self-estimates fail for the same
reason the on-time reminder fails.

## Tests, all required

Frozen-clock unit tests on `scheduleFor` covering every row of 20.2 and every row of 20.3.
Then:

1. No scheduled delivery, on any channel, is at or after `due_at`.
2. No item accumulates more than two pushes across its lifetime.
3. Task-class deliveries never exceed 3 per person per day, across push and SMS combined.
4. Medication, appointment and change deliveries are excluded from that count.
5. No two deliveries to one person land within 30 minutes.
6. Tier 3 items produce zero deliveries.
7. Two Tier 2 items in the same window produce one delivery, not two.
8. An anchor digest with five items names three and says "and 2 more".
9. A T-minus body never names more than one item.
10. A support level cannot be raised without an acceptance record from both parties.
11. A change notification is never batched or delayed behind the budget.
12. A duration timer repeats up to five times and stops.
13. No delivery is scheduled before 7am or after 8pm except a scheduled medication dose.
14. There is no 4pm anchor and no 4pm SMS anywhere in the codebase.
15. Grep assertion: the string `due now` and any scheduler offset of zero do not appear.

## Design QA gate

The design QA agent verifies, before deployment:

- Any new surface (`Coming up`, the timer countdown, the review prompt) matches the boards
  in `docs/handoff/boards/` exactly. No new colours, type sizes, button sizes, radii or
  spacing values.
- Notification bodies follow the twelve wording rules in `sms-messaging.md` section 2 and
  the tone rules in `build-spec.md` section 23.
- No notification body contains a participant's diagnosis, the word overdue, the word
  missed, or any escalating language.
- All 32 acceptance criteria in `build-spec.md` section 24 pass.

Do not deploy until the QA agent has signed off on every item above.

## What not to do

- Do not implement your own timing numbers. They all come from section 20.
- Do not add a fourth anchor or a 4pm send.
- Do not add escalation, in tone, volume, frequency or modality.
- Do not auto-raise a support level.
- Do not group at the moment of action.
- Do not delete the research files.
- Do not change any existing visual design.
