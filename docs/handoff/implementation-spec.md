# Implementation specification

Everything Codex needs to build Context exactly as designed, at the level of
detail where nothing has to be guessed. Where this document and a board in
`boards-standalone/` disagree, the board wins and this document is the bug.

Read in this order: `AGENTS.md`, then this file, then the board for the screen
you are building, then `board-index.md` to check nothing was dropped.

---

## Part 1 — The seventeen open items

Each one states what is wrong, what to change, and how to know it is fixed.

### 1. The green now band does not exist

`src` has no now-band component. `Mark taken` appears in one file, `I did not
take it` in none. Even with a dose due, nothing would render.

Build it from `E1Today`. It is a full-bleed block in `#005C4B` sitting directly
under the date row, before the capture field, holding:

- the time at 72px/700, line-height 0.92, letter-spacing -0.03em, white, with
  the am/pm suffix at 22px on the same baseline
- the item title at 34px/700 white, wrapping freely
- three answers in a two-column grid, 12px gap: `Mark taken` filled white with
  `#005C4B` text and a 19px tick icon at stroke 2.2, `Not sure` transparent with
  a 2px `rgba(255,255,255,0.7)` border, and `I did not take it` spanning both
  columns with the same outline treatment. All three at 64px min-height, 22px/700,
  radius 12, horizontal padding 16.

It renders only when a dose is inside its window and currently unanswered. No
dose due means no band, and the day starts at the capture field.

**Done when** a seeded dose inside its window renders the band at 390px and the
screenshot matches `E1Today`.

### 2. The login screen contradicts its board

`E31Number` has one field and says, in its own copy, "New to Context or coming
back, this is the same screen either way." The build adds a Sign in / Create
account toggle, which is the exact fork the board removes, and drops the privacy
note.

Remove the toggle. Remove `Using a new phone?` unless `E37NewPhone` is reachable
another way. Restore, verbatim:

- label `Your mobile number`
- helper `Context sends you a message to let you in. There is no password to make up and none to forget.`
- below the button `New to Context or coming back, this is the same screen either way.`
- a hairline rule, then `Context uses your number to let you in and to send you reminders if you ask for them. It is never sold or given to anyone.`

One field accepts a number. The same screen handles both cases server-side: if
the number is known, send a sign-in code; if not, create the account and send the
same code. The person never chooses.

### 3. Settings is a card, and should be a flat list

Against `E12Settings`:

- no card wrapper. Rows sit on the page, separated by 1px `#DCDEE0` dividers
- group labels at 17px/700 `#6B7076` with a 2px `#101214` rule beneath. Groups
  are `Reminders` and `Seeing and hearing`
- each row is title 22px/700 ink, subtitle 17px/400 `#4B5157`, and a right-hand
  control
- the right-hand control is either the word `Open`, leading to a sub-screen, or a
  switch. Not an inline field
- the switch is a bordered track with a filled `#101214` circle at the left and
  the word `On` beside it. The word is required; the knob position alone is not
  a signal
- `Back` is a chevron and the word, as a link. Not a boxed button

Name, daily summary time, follow-up interval and phone number move behind their
own `Open` sub-screens. One decision per screen is the point.

### 4. Row controls wrap

`E1Today` sets `white-space: nowrap` on controls 17 times. Nothing in the design
wraps. Where two controls will not fit beside each other, the design gives each
the full width, which is what it does with `I did not take it`.

The timeline leaves 230px after the 24px gutter, 92px time column, 2px rail and
18px padding. A 17px/700 control with 16px padding each side needs about 120px,
so two never fit. Task controls stack.

### 5. 106 controls exist in the boards and not in the code

Listed per screen in `board-build-audit.md`. For a screen already converted this
is a dropped control and a defect. For a screen not yet built it is a to-do.
`git grep "<label>" -- src` tells them apart.

### 6. `Add a note` and `Edit` open the same screen

They are different actions. `Edit` changes what the item is, its words and its
time. `Add a note` appends a dated, attributed note without touching the item.
Notes are kept forever and appear on the item's screen under the item, oldest
first, each with its date and who wrote it.

### 7. Spacing around `Stop repeating` is not on the scale

All vertical rhythm comes from the 4px scale: 4, 8, 12, 16, 24, 32. Between a
control and the next control is 12. Between a group of controls and a heading is
32. `Cancel` and `Save changes` take the same gap as every other control pair,
which is 12. No value outside the scale appears anywhere.

### 8. Button borders are too dark

Outlined controls take `1.5px solid #9DA3A9`, which is what the boards draw.
Card and row borders take `1px solid #DCDEE0`. Those are different jobs and
different values. Nothing uses a darker border than `#9DA3A9`.

### 9. The Add field has no caret

The textarea must show a visible blinking caret on focus and must be focused
automatically when the Add screen opens, so the first thing the person sees is
that this is where they type. Caret colour `#101214`, standard blink. Do not
suppress it with `caret-color: transparent` or a custom overlay.

### 10. `Speak instead` and `Take a photo` have no icons

The boards give both an icon at 19px, stroke 2.1, drawn in the label colour,
8px to the left of the words. Microphone for speak, camera for photo. Icons sit
inside the button beside the label, never replace it.

### 11. The calendar does not match `E7Calendar`

Rebuild it from the board. Do not carry over the current month-grid layout
without checking it against the file.

### 12. `Leave by 1:25pm` is static

Covered in full in Part 2, geolocation.

### 13. The camera is not connected

Covered in full in Part 2, photo capture.

### 14. Speech is unreliable on Android

Covered in full in Part 2, speech.

### 15. `Open the appointment` and `Open the reminder` are designed, not built

Both are in `E1Today` and in no file in `src`. They are now replaced by the
per-type control sets in Part 3, with `More options ›` as the way into the
item's own screen.

### 16. Unwired features must say so

Standing rule. Every feature that needs a backend gets either a working
implementation or a written note in the PR stating exactly what it needs: which
API, which credential, which environment variable, which migration. Nothing
ships looking finished while doing nothing. A button that opens a camera and
discards the photo is worse than a button that is not there.

### 17. Three boards were not updated, and eight were

Already carrying the new pattern, in the repo and in the canvas: `E1Today`,
`E5NewTime`, `E6Day`, `E7Calendar`, `E51TripNow`, `E67Offline`, `E28Banner` and
`E9Partner`. `E1Today` also gained an `Earlier today` section holding an 8am
appointment after its time, so the `Did this happen?` row exists to build from.

Still to do by hand

`E26Calm`, `E20Received` and `E21Arrival` carry `Mark done` in markup the
pattern script did not match. Check each against its board. Calm mode may be a
deliberate exception, since that screen strips back to one thing.

---

## Part 2 — Feature wiring

### Speech to text

**What is wrong now.** `WebSpeechMicButton.tsx` uses the Web Speech API with
`continuous = true` and `interimResults = true`. On Chrome for Android the
`continuous` flag is not honoured the way it is on desktop: recognition ends at
the first sustained pause and returns what it has. Someone who speaks slowly,
pauses to think, or has word-finding difficulty gets cut off mid-sentence. That
is the population this product is for, so this is not an edge case.

**What to build.** Two paths, chosen by capability, not by user setting.

Path A, desktop Chrome and Edge. Keep the Web Speech API. It is instant, free,
and works well there. Keep `interimResults` so the words appear as they are
spoken, which is itself reassuring.

Path B, Android and anywhere Path A is absent or unreliable. Record with
`MediaRecorder` into `audio/webm;codecs=opus` at 16kHz mono, which is all a
speech model needs and keeps the upload small. Record until the person taps stop.
Do not auto-stop on silence. Show elapsed time and a live level meter so it is
obvious that it is still listening. On stop, upload to a new route
`POST /api/speech/transcribe` and show the text in the confirmation screen.

**Server side.** Transcribe with a Whisper-class model. Anthropic does not do
audio, so this is a second provider. In order of fit:

- **Groq**, `whisper-large-v3-turbo`. Free tier is generous, latency is very low,
  and because it transcribes a complete recording rather than streaming, pauses
  cost nothing. This is the recommendation.
- **OpenAI**, `whisper-1`. Paid per minute, reliable, no free tier.
- **Deepgram** `nova-2`. Free credits, good diarisation that this product does
  not need.

Env: `GROQ_API_KEY`. Route accepts multipart audio, max 25MB, returns
`{ text }`. Never store the audio. Transcribe, return, discard.

**After transcription**, the text goes through the existing
`/api/planned-activities/natural-language` route so that speech and typing reach
the same parser and the same confirmation screen. One path, one behaviour.

**Non-negotiable.** Nothing is ever saved from a recording until the person has
seen it written out and agreed. That is already the product's rule and speech
does not get an exception.

### Photo capture

**What is wrong now.** `PhotoCapture.tsx` opens the camera with
`<input type="file" accept="image/*" capture="environment">` and then does
nothing with the file. No `FileReader`, no upload, no fetch. The image is
discarded.

**What to build.**

1. Read the file as a data URL, downscale client-side to 1568px on the long edge
   with a canvas, and re-encode as JPEG at quality 0.8. This keeps the request
   small and is the largest size Claude's vision uses meaningfully.
2. `POST /api/capture/photo` with the base64 image.
3. Server side, call Claude with the image and a prompt that extracts discrete
   items. Use the existing `@anthropic-ai/sdk` client in `src/lib/anthropic.ts`.
   The current `MODEL` is `claude-haiku-4-5`, which handles this well and is the
   cheap choice. Ask for strict JSON: an array of
   `{ title, date, time, kind, confidence }` where `kind` is one of
   `appointment | task | medicine | note`.
4. Return the array to the confirmation screen, which shows every extracted item
   as a row with a tick, each individually unticked or editable before saving.
   `E24PhotoItems` is the board: a photo of four lines usually becomes four
   separate things, each of which the person confirms.
5. `Keep the photo only` saves the image against the day without extracting.

**Never auto-save.** The landing site states this explicitly: nothing is ever
saved from a photo or a recording until the person has seen it written out and
agreed with it. The model's confidence does not change that.

**Storage.** Photos go to a private Supabase storage bucket, RLS scoped to the
owner, with the same thirty-day deletion rule as everything else. The image is
never sent to any third party other than Anthropic for the extraction call.

### Geolocation and `Leave by`

**What is wrong now.** One `navigator.geolocation.getCurrentPosition` call in
`HelpActions.tsx`. No `watchPosition`. No travel-time calculation anywhere. The
`Leave by 1:25pm` string in `E1Today` implies a live calculation that does not
exist.

**What to build.**

An appointment with an address gets a departure time computed as
`appointment time − travel time − preparation buffer`, recalculated as the day
moves, not fixed when the item was created.

1. Geocode the appointment address once, on save, and store `lat`/`lng` on the
   row. Do not geocode repeatedly.
2. From 90 minutes before the appointment, recompute travel time every 15
   minutes, and every 5 minutes inside the last 30. Use the person's current
   position only if they have granted permission; otherwise use their home
   address, which is already known.
3. Travel time from a routing API. **Mapbox Directions** has a free tier that
   comfortably covers this volume and returns live traffic on driving profiles.
   Google Routes API is more accurate in traffic and costs from the first call.
   Either is acceptable; Mapbox is the cheaper start. Env:
   `MAPBOX_TOKEN` or `GOOGLE_MAPS_KEY`.
4. Preparation buffer defaults to 15 minutes and is editable per item.
5. The recalculation runs server-side on the existing `pg_cron` schedule, not in
   the browser, so it works when the app is closed. The row stores
   `leave_by_at`, and the UI only reads it.
6. When `leave_by_at` passes without the item being answered, the existing
   reminder path fires once. It does not nag.

**Privacy.** The Accessibility and Privacy boards both state that location stays
on the phone and is not sent to Context. That conflicts with server-side
recalculation using live position. Resolve it this way: the server computes from
the **home address**, which Context already holds, and the browser refines it
locally with current position when the app is open and permission is granted.
Current position is never persisted. If you cannot honour that, say so in the PR
rather than quietly sending coordinates.

### Calendar, two-way

Already decided and partly built. The full shape:

- Google OAuth with write scope, which still needs the review Google has not
  granted. Until then, read-only.
- Fetch with `nextSyncToken` incremental sync, plus `events.watch` push channels
  so changes arrive without polling.
- Items Context creates are written out with
  `extendedProperties.private.contextId` so they can be recognised on the way
  back in and never duplicated.
- Context can move and edit appointments that already exist on the primary
  calendar, not only its own.
- Overlap detection runs on write: if a new item collides with anything on any
  linked calendar, the person is told before it saves.
- Several email accounts can be linked. Each needs its own OAuth grant; one
  consent does not cover the others.

### Notifications and SMS

- Web push via `web-push`, already present, VAPID keys in env.
- SMS via Twilio, campaign already live.
- Three messages a day is the ceiling for ordinary things. Appointments,
  medicines and changes sit outside the count.
- A silent phone silences a notification and a text equally, and the product
  says so plainly rather than pretending otherwise.

### Where AI is used, and where it is not

The Anthropic SDK is already wired in seven files with `MODEL` defaulting to
`claude-haiku-4-5`. Use it for:

- parsing what the person typed or spoke into a structured item
- extracting items from a photograph
- the evening recap, summarising the day in the person's own words
- the re-entry summary, what you were doing when you last put the phone down

Do not use it for: deciding whether something was done, ranking what matters,
or generating reminders in its own words. Nothing marks itself, and the product
does not guess at the person's day. Every model output passes through a
confirmation screen before it becomes a fact.

---

## Part 3 — Row controls, final

Controls are a function of item type and whether the time has passed. Nothing
else.

| Type | In the green now band (3) | In the list (2) |
|---|---|---|
| Task | `Mark done` · `Doing it now` · `Move to another time` | `Mark done` · `Doing it now` |
| Medicine | `Mark taken` · `Not sure` · `I did not take it` | `Mark taken` · `Not sure` |
| Appointment, before, from a provider | `Move reminder` · `I cannot go` · `Open the appointment` | `Move reminder` |
| Appointment, before, Context's own | `Move` · `I cannot go` · `Edit` | `Move` |
| Appointment, after its time | `Did this happen?` `Yes` · `No` | `Did this happen?` `Yes` · `No` |
| Reminder | follows Task | follows Task |

`More options ›` sits below the controls, right-aligned, 17px/700 in `#005C4B`,
on every row of every type. It opens the item's own screen holding
`Move to another time`, `Edit`, `Add a note` and `Stop repeating`.

Wording rules: `Mark done` not `Done`, because the verb says who is doing the
marking. `Doing it now` not `In progress`, and the band carries the same words
as the button. No label is a status where it could be read as an action.

The fourth medicine answer, `Not needed today`, is a deliberate skip rather than
a miss and reads differently on a clinician log. It lives behind `More options`
and is not yet in any board.

---

## Part 4 — The system

Values come from `design-tokens.json`, regenerated 28 Dec from the boards.

One typeface, Atkinson Hyperlegible, weights 400 and 700 only. Sizes 17, 22, 26,
34, 40, 72. 26 was added for row titles so the title outranks its controls.

Nine colours. `#101214` ink, `#4B5157` secondary, `#6B7076` muted, `#FFFFFF`
page, `#005C4B` green, `#DCDEE0` border, `#9DA3A9` control border,
`#FFE9B8` with `#8C6200` for caution. There is no tenth.

Radii 12, 999, 0. Gaps 4, 8, 12, 16. Page gutter 24. Tap targets 48 floor, 56,
64, 72 in the nav.

The day is one continuous timeline on the grid `24px 92px 2px 1fr 24px`. The
2px `#101214` rail runs unbroken down the whole day and fades to `#DCDEE0`
alongside any item that has been answered. Section labels are plain text at
17px/700 `#6B7076`, padding `32px 0 12px 18px`. There are no tinted bands, no
coloured rails, no icons on section labels and no item counts.

Section order: `In progress`, `Earlier today`, `The rest of today`,
`Any time today`, `Finished today`. The first, second and fourth appear only
when populated. The third and fifth are always present.

The marketing routes are the one exception to all of the above and keep the
typeface and palette of `landing-site/`.

---

## Part 5 — What done means

Per screen, all five, stated in the PR body:

1. The route renders from the component primitives. Not a flag, not a branch,
   not one line added to an old file.
2. Its entry is gone from the Tailwind allowlist.
3. A 390px screenshot, signed in, beside the board file rendered in a browser.
   Layout, control set, order and copy match.
4. Typecheck and the full test suite pass.
5. Every control the board shows exists on the screen. Check against
   `board-index.md`.

Anything that needs a backend and does not have one is named in the PR body with
exactly what it needs. Not "to be wired later".
