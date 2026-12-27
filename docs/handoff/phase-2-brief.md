# Phase 2 brief

Catch-up for any agent or person who last saw this repo in September 2026. Written
27 December 2026. Read it after `AGENTS.md` and before `build-spec.md`.

Where this disagrees with an older doc, this file wins, except on behaviour, where
`build-spec.md` still wins.

---

## 1. What changed since September

The whole interface was redesigned. The 81 `C*` concept boards you may remember are
superseded and now sit in `docs/handoff/boards-2026-09-concepts/`. **Never build from
them.** The current set is 74 boards in `docs/handoff/boards/`: 66 `E*` app screens and
8 `W*` site pages.

The redesign is wired end to end as a prototype. Every control on every board has a
destination, every board is reachable from `W2HomeMobile`, and the whole set passes a
design gate covering type sizes, contrast, tap targets, overflow and copy rules.

## 2. The launch decision

**Web first.** The new board set ships as the web app and replaces the existing one,
with the landing page hosted alongside. Payment is Stripe Link on the web.

Native iOS and Android follow on Expo, in parallel rather than first, because they are
blocked for six to ten weeks on a chain nobody can shorten: form the company entity,
get an EIN, get a D-U-N-S number, then Apple and Google developer accounts.

So **this repo is Next.js 16 and React 19 today.** Write web code. Keep anything
platform-independent on the server, because the Expo app will be a second client
against this same backend and must not reimplement it.

**Scope for web: 63 of the 66 `E` boards.** Not built: `E21Arrival`, `E63Pair`,
`E64Button`, all of which need background location or the wearable. `E22Places` is a
judgment call, since setup works on web but the trigger needs a phone.

Everything else ships. Once money is involved, every path has to terminate.

## 3. Product decisions, phase 2

Calendar and sync:

- Two-way calendar sync, both directions in full. Context writes its own items out and
  can move and edit appointments already on the person's primary calendar.
- It is a live sync. If someone adds something that overlaps what is already on a
  linked calendar, they are told.
- The point: never add the same thing in several places, never end up with overlapping
  appointments across platforms, never have one thing written in different forms
  across channels.
- Several email accounts can be connected.
- **Notes sync is not deliverable and the old decision is withdrawn.** Apple Notes has
  no public API. The Google Keep API is enterprise-administrator only. What replaces it
  is share-sheet capture, which is one-way and is capture, not sync. Reminders are
  different and do work: EventKit on iOS, Google Tasks on Android.

Care partner and access:

- One care partner per account at launch.
- No clinician sign-in and no clinician data sharing in the app. The clinician log is a
  file the person hands over. It carries defined data points, never care partner notes.
- Access is granted one switch at a time and the day belongs to the person.
- Accepted cost: people who cannot answer the consent questions get no sharing.

Medication:

- Ships in version 1 without pharmacist sign-off.
- Care partner and primary participant both enter and check dose windows.

Plans and payment:

- Two categories, solo and dyad, priced differently. Care partner features are
  ringfenced from solo.
- Onboarding questions come first, then the matching plan options appear, each with a
  free option.
- Free carries daily limits on anything with a third-party cost (connected accounts,
  messages, nudges). Essentials stay unlimited. Paid gets the high-end features.
  Discounted annual alongside monthly.
- The care partner pays for the dyad account. After choosing dyad, Context asks whether
  the person is the primary participant or the care partner. The primary participant
  gets a joining code to share; the care partner signs up with it and pays, which
  connects both accounts.

Brand:

- Do not credit Ajao Labs anywhere. A standard Context copyright line is enough.

## 3b. Decisions from the board audit, 26 December

These three were open after the audit and are now settled. They override both
`components.md` and the boards.

**Today bands.** Five, in this order, with build-spec's logic:

1. `In progress` — only when populated
2. `Earlier today` — only when populated
3. `The rest of today`
4. `Any time today` — only when populated
5. `Finished today` — always present

`In progress` is kept because Context exists for the lost thread, and build-spec is
right that it is the answer to "what was I doing". It is a band rather than a button
state because a toggle label is ambiguous about whether it names the current state or
the next action, and location is not.

`Any time today` comes from the boards. Build-spec's set has no home for an untimed
item, and untimed is a real category.

`Earlier today` replaces build-spec's `Needs attention`, with the same behaviour. The
surfacing is right, because an unanswered 10am item sitting in time order at 3pm gets
scrolled past. The name was wrong: it collects what the person did not do and calls it
a problem, which cuts against "a gap is information, not a failure" and against no
shame mechanics. `Earlier today` is temporal and carries no verdict.

`This evening` is not a band. It is a position in the day, handled by ordering.

**Care partner marking.** Allowed, behind the permission switch on `E18Access` and
`E45CPAccess`, but **every care-partner mark is labelled as theirs wherever it appears**,
including the Today row, the care partner's own view, and the clinician export. A mark
must never be ambiguous about who said so.

**Capture copy.** "Tell Context your plans…". The boards' "Put something in" is
withdrawn.

---

## 4. Backend findings, in priority order

From a full read of the repo on 24 December. The foundation is sound: RLS on 25 tables
with 48 policies, service-role key confined to two files, cron auth that fails closed,
secrets in Supabase Vault, 78 indexes, real tests. The work below is hardening, not
rescue.

1. **The scheduler fails for everyone at once.** `due-reminder-cron` polls every five
   minutes and `src/app/api/reminders/route.ts` loops over every profile with roughly
   five more queries inside the loop. Work grows with population, not with deliveries
   due. Somewhere in the low thousands of users one run stops finishing inside the
   function timeout, and because it is a single pass it dies for everybody.
   Fix: a materialised `scheduled_deliveries` queue with `fire_at`, a partial index,
   `for update skip locked`, a unique constraint on
   `(item_id, delivery_kind, occurrence_date)`, and deliveries recomputed when the
   underlying item changes rather than at poll time.
   **Not urgent at twelve dyads.** Do it when the mobile app is in review.

2. **Calendar sync has no sync tokens and no webhooks.** `src/lib/calendar-sync.ts`
   pages with `timeMin` and `pageToken` and never uses `nextSyncToken`. With write
   access this becomes a correctness bug: Context writes an event, reads it back as new,
   and duplicates the person's day.
   Fix before requesting write scope: store `nextSyncToken` per connection per calendar,
   fall back to full resync on `410 GONE`, and tag Context's own writes with
   `extendedProperties.private.contextId`, skipping those on read.

3. **OAuth tokens are in plaintext columns.** `calendar_connection_tokens` holds
   `access_token` and `refresh_token` as ordinary columns. RLS denies all normal clients
   so nothing is exposed, but Google's reviewers ask how tokens are stored. Move them to
   Vault, following the pattern already in `supabase/setup-context-sms-cron.sql`.

4. **RLS expresses roles, not permissions.** Policies test `role = 'care_partner'`. The
   access model grants one switch at a time. That wants a `household_permissions` table
   keyed on `(household_id, grantee_profile_id, permission)`, with policies joining
   through it, and a test per policy. This is the one surface where a bug is a privacy
   breach.

5. **Nothing meters the free-tier caps.** The daily SMS cap is a `count(*)` per person
   per run. One `usage_counters` table on `(profile_id, metric, period_start)`,
   incremented in the same transaction as the spend, would carry all of them.

## 5. Google Calendar review

Read scope is approved. Write is not, and moving to it is a **new sensitive scope**, so
it is a fresh verification, not an amendment. Official guidance is 3 to 10 business
days; real reports in 2026 run weeks to months, almost always stuck on privacy policy
wording and the demo video rather than code.

Get items 2 and 3 above done first, then submit once, cleanly, with the demo video
showing the overlap-detection case, since that is the clearest justification for needing
write access rather than a narrower scope.

Read-only already works, so the web app can ship with reading and overlap detection on
day one. The review delays one capability, not launch.

Worth knowing for later: on iOS and Android the device calendar APIs reach every account
the person added in system settings, Google included, with no OAuth. The Google review
is a **web dependency** and stops mattering once the mobile apps exist.

## 6. State of the repo, 27 December

Branch `work/uncommitted-2026-12` carries work that had been sitting uncommitted on
`main`: the notification scheduler, `cron-auth.ts`, `today-view.ts`, `sms-templates.ts`,
the Today card components, and eight migrations. None of it was on `origin`, so none of
it was deployed. Production has been running without it.

`docs/handoff/` itself was untracked until that branch, so everything in it existed only
on one machine.

Typecheck passes. Tests were not run on that branch and need a local `npm test`.

## 7. Open questions

- Is Context a business associate under HIPAA? A lawyer decides this, and it sets where
  data can live. If yes, the hosted stack needs Supabase Team plus the HIPAA add-on plus
  a Vercel BAA, roughly $1,300 a month before a single user. Several existing decisions
  (no clinician sign-in, person-handed file, study data kept separate) may be what keeps
  Context outside it.
- Are the deny-all policies on `duration_timers`, `notification_delivery_attempts` and
  `pilot_interest` deliberate?
- What is the A2P campaign's throughput tier against the volume the free caps imply at
  a few thousand users?
- What does Anthropic cost per active user today?
- Health data sync (HealthKit, Health Connect) was never scoped. It adds a data category
  that pulls directly on the HIPAA question.

## 8. How we work together

There is no live channel between Claude and Codex. This repo is the channel.

- `AGENTS.md` and `CLAUDE.md` are the same contract and bind both.
- Branch per piece of work, small commits, one concern each. Never work on `main`.
- Split by surface, not by ticket. Two agents editing the same files will collide.
- Notes pass through PR descriptions and review comments, not chat.
