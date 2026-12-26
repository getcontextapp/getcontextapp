# Context: Component Specification

Fourteen components. That is the whole system. If something on a screen is not one of
these, either it is a one-off that should become one of these, or it is a mistake.

Values referenced here (`control`, `green`, `44`) come from `design-tokens.json`.
The `.dc.html` boards are the reference rendering.

**The rule that produced this file:** a button system built by hand five times drifted
into six different label sizes. Build each of these once.

---

## 1. ActionPair

The most used component in the product. Two buttons, equal width, on every actionable row.

```
ActionPair(primary, secondary, onPrimary, onSecondary)
```

**Layout.** CSS grid, `repeat(2, minmax(0, 1fr))`, gap 10. Full row width, no indent.
Primary left, secondary right, always, on every row of every screen.

**Label pairs in use.** Never invent new ones without a reason.

| Context | Primary | Secondary |
|---|---|---|
| Task card, top row | `Done` | `In progress` / `Stop` |
| Task card, bottom row | `Move` | `More options` |
| Past appointment | `Yes` | `No` |
| Future appointment | `Move` / `Move reminder` | `More options` |
| Medication | `Taken` | `Not taken` |
| Yesterday's unfinished | `Bring to today` | `Another day` |
| Confirmation | `Yes, that's right` | `Change` |
| Suggestion | `Yes, add it` | `No` |
| Trip | `Finish stop 2` | `Move the trip` |

`I went` and `Not yet` are both retired. A past appointment is asked
`Did this happen?` and answers `Yes` (`attended`) or `No` (`did_not_attend`).

**Never.** Three buttons in one pair. A destructive action. A label longer than two short
words. Different sizes between the two buttons.

**States.** Default, pressed, done (row moves to Completed with an undo available for
the rest of the day), disabled does not exist. If an action cannot be taken, the row
does not offer it.

---

## 1b. CardActions

What every row renders. It takes **the item and nothing else**, which is how the rule in
`build-spec.md` section 2 holds by construction instead of by discipline.

```
CardActions({ type, owned_by_context, time_has_passed, in_progress })
```

| type | owned | past | Renders |
|---|---|---|---|
| task | n/a | either | `Done` `In progress` / `Move` `More options` |
| appointment | false | no | `Move reminder` `More options` |
| appointment | true | no | `Move` `More options` |
| appointment | either | yes | `Did this happen?` `Yes` `No` / `More options` full width |

**Rules.**
- Two rows of two. Top row changes state, bottom row changes arrangement.
- `Done` and `Yes` are the only filled dark buttons. Everything else outlined.
- No icons inside these buttons. Padding `0 8px`. At 390pt that is what keeps
  `In progress` and `More options` on one line.
- `in_progress` swaps `In progress` for `Stop` on `green.soft`, with `aria-pressed`.
  The state itself is shown by which band the card sits in, not by the button.
- `time_has_passed` is computed in the **participant's** timezone, never the viewer's.
- The component must not accept a rank, a score, a care partner role or an agent
  suggestion. If it ever needs one, the rule has been broken.
- Read-only surfaces (the calendar, the care partner view) render no CardActions at all.

---

## 1c. Band

A whole region of the Today card, not a header strip. This is the component that carries
the delineation.

```
Band(tone, label, count?, note?, children)
BandCard(tone, children)     one row, a white card on the band's tint
EmptyBand(tone, title, sub)  the band with no rows
```

**Anatomy.**

```
┌ 5px rail ┬──────────────────────────────────────┐
│          │ [icon]  LABEL                  count │  sticky header, header tint
│          │ optional note                        │
│          ├──────────────────────────────────────┤
│          │  ┌────────────────────────────────┐  │  band tint
│          │  │ white row card, radius 16      │  │
│          │  └────────────────────────────────┘  │
│          │  ┌────────────────────────────────┐  │
│          │  │ white row card                 │  │
│          │  └────────────────────────────────┘  │
└──────────┴──────────────────────────────────────┘
```

**Tones.** `progress` · `attention` · `upcoming` · `later` · `completed`. Each carries a
band fill, a header fill, a border, a rail, an ink and an icon, all from
`design-tokens.json` under `color.section`.

**Labels are per surface, tones are not.** Today uses the five band names. A calendar
day, a past day and the evening preview of tomorrow use two bands only, `upcoming`
labelled **At a time** and `later` labelled **Any time**, plus `completed` labelled
**Marked that day** where it applies. Pass `label` to override; never invent a new tone.

**Rules.**
- The tint reaches the last row of the band, never only the header.
- Rows are white cards on the tint: radius 16, 1px border in the band border value,
  10px gap, 12px inset.
- The 5px left rail runs the band's full height. It is what identifies the band once the
  header has scrolled away.
- The header is `position: sticky` to the scroll container.
- No two tones share a hue. Never reuse one tone for two bands.
- Colour is never the only signal: every band also has its name in words and its icon.
- The five bands render in one fixed sequence. `progress` and `attention` are drawn only
  when populated. See `build-spec.md` section 16.
- `count` is a short string (`1`, `next 3`, `all done`), right aligned in the header.
- `note` is one line under the label, used by `attention` to say nothing was lost.

---

## 2. Row

One item. **The title is the content, everything else is furniture.**

```
[ time ]                                   [ one pill, at most ]
[ ★ ] [ title, 21/700, full width ]                  [ chevron ]
[ detail, 15/400 muted ]
[ ↻ property, 13/600 muted ]
[ ActionBlock, per type and time ]
```

**Type scale.** Time 17/700 ink with an hour, 15/600 muted without. Title 21/700 ink,
line-height 1.28, in the **sans**. Detail 15/400 muted. Property 13/600 muted with a
glyph. Pill 12/700. All in `design-tokens.json` under `card.type`.

**Rules.**
- The time never wraps: `white-space: nowrap`, `flex-shrink: 0`.
- **One pill per card, at most**, top right, and only for provenance that changes
  behaviour. Never `Context task`. An absent pill means the person's own task, and the
  card carries visually hidden text saying so.
- `Repeats` and similar properties are muted lines with a glyph, never pills.
- The star is inline with the title, not in a gutter.
- Appointment rows put leave-by in the detail line, not in a second chip.

**Variants.** `task`, `appointment` (future or past, see ActionBlock), `readonly`
(calendar, past day, care partner view: no actions), `carePartner` (adds Nudge).

---

## 3. Card

The container everything lives in. White, `radius.card` 22, `line.border`.

```
CardHead(title, right?, sub?)
  rows / groups / advisories
Hint(text)?
```

**CardHead** uses `type.scale.screen`. `right` is a quiet count, never a warning.
**Hint** is the muted line at the foot, used once per card at most.

**The invariant rule.** A card never disappears because it is empty. It renders its
empty state inside itself, in its usual position. See build-spec section 16.

---

## 4. SourceChip

How the person knows where something came from. Always text.

| kind | reads | background |
|---|---|---|
| `context` | `Context task` | band |
| `appointment` | `Appointment · from Google Calendar` | greenSoft |
| `linked` | `From your calendar` | greenSoft |
| `cp` | `From Aishat` | claySoft |
| `assistant` | `Heard by Siri` | band |
| `medication` | `Medication` | band |

A linked row shows two chips. That is the only case where two appear.

---

## 5. Advisory

Context saying something without doing anything.

```
[icon] One or two sentences. Always states what it did NOT change.
```

Green for information, clay for a conflict. Sits **between the two rows it concerns**,
or above the day. Never inside a row.

**Every advisory must state its own limit.** "Your Google calendar is not changed."
An advisory that offers an action pairs with an ActionPair directly beneath it.

---

## 6. Sheet

Bottom sheet over a dimmed screen. Used for nudge confirmation and similar.

Grab handle, display title, one sentence of explanation, content, then a footer with
Cancel and the action. Cancel is always present and always left.

One sheet at a time. Never a sheet from a sheet.

---

## 7. ChoiceGrid

Picking one option from few. 2 or 3 columns, each cell `target.standard`.

Selected is green fill with ivory text **and** `aria-pressed`. Never colour alone.

**Limit.** Six options. More than six means the question is wrong, or it belongs in
SentenceConfirm's edit path instead.

---

## 8. Toggle

A setting with a consequence.

```
[ Label ]                                    [ switch ]
[ What happens when it is on, in plain words ]
```

The description is **required**. A toggle whose effect cannot be described in one
sentence should not exist.

---

## 9. BottomNav

Four tabs: Today, Calendar, Notes, Settings. Order fixed forever.

Active is green icon plus 700 weight label. Icon and label always both present.

**Row 5 variant** adds the floating microphone, 78px, centred, above the bar, and
leaves the four tabs untouched. The mic is an action, never a tab.

---

## 10. Capture

The pill at the top of Today and every list screen.

```
[ + ] Tell Context your plans…                    [ → ]
```

Present on Today, Notes, Journal, and the care partner view. Always in the same place.
Tapping opens the full capture screen. The arrow submits. Voice is the mic, separately.

---

## 11. SentenceConfirm

The most distinctive component in the product. Replaces a form with a sentence.

```
Pick up Amal at [4 in the afternoon], [tomorrow, Tuesday 22 September],
[just once]. Context will remind you [15 minutes before].

[ Yes, that's right ]  [ Change ]
```

**Rules.**
1. Every decision Context made appears in the sentence. Nothing is defaulted silently.
   If it does not repeat, the sentence says "just once".
2. Time of day in words. "9 in the morning", never "9 AM".
3. Each decision is an underlined phrase. Tapping one opens **only** that chooser.
   The sentence rewrites itself as you go and always reads properly.
4. **Low confidence renders two complete sentences**, never two half-filled forms, and
   never more than two. The chosen one states its reason: "like your other gym
   reminders".
5. The same component serves typing, voice, photo, OCR, Siri and the hardware button.
   One confirmation pattern for every way in.
6. In voice mode Context reads the sentence aloud. A form cannot be read aloud. This is
   why it is a sentence.

---

## 12. Timeline

Ordered segments with time between them. Used for multi-stop trips and caregiver
assist time.

```
(1) Kroger on Ponce            2:32 PM
 |  12 minutes driving
(2) Home Depot                 2:58 PM
```

Completed stops fill their marker. Assist segments (`help Mum down to the car`) are
tinted green and labelled as the person's own stored value, not an estimate.

A trip is **one row on Today**. It only becomes a timeline when opened.

---

## Composition rules

1. **Nothing is built outside these twelve.** A new visual pattern is a request to
   extend one of them, reviewed, not invented in a branch.
2. **The frame is fixed, the content is not.** Component order on a screen never
   changes based on data. See build-spec section 16.
3. **Every interactive element is a real element.** `<button>`, `<a href>`,
   `<input>` with a `<label>`. Never a div with a click handler, in any circumstance.
   Tab order must work on every screen.
4. **Contrast.** 4.5:1 for body text, 3:1 at 24px and above. Muted grey on tinted
   bands is the combination that fails; check it.
5. **Touch targets.** 44 is the floor. 52 is the standard.
