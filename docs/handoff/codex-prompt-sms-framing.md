# Codex task: fix SMS sentence framing across all templates

## What was sent this morning

```
Ibrahim, today you have 12 pm "Go to Taofeek...".
Reply with a plan.
getcontextapp.com/today
Reply STOP to stop these texts. START to turn them back on.
```

Five defects in four lines:

1. `today you have 12 pm [task]` puts the clock where the object of the sentence belongs.
   With one item it stops being a sentence. The spec template was wrong and has been fixed.
2. The title is truncated mid-word with an ellipsis. The title is the cue. A cut cue is
   worse than no cue. The quotation marks are correct and stay.
3. `Reply with a plan` is invented copy. It is not in the spec and never was.
4. No greeting. The morning message is an orientation message and opens with one.
5. `12 pm` instead of `12pm`.

## Read this first

`docs/handoff/sms-messaging.md`, which has been updated:

- **Section 2.1 is new.** Eleven sentence framing rules, each one a real defect from a sent
  message. These are review items, not style preferences.
- **Section 5** morning, midday, T-minus and evening templates are all rewritten.
- **Section 6.1** evening template rewritten to match.

Section 2.1 and section 5 together are the specification. If this prompt disagrees with
them, they win.

## The corrected morning message

```
Good morning, [Name].
Today you have "[task]" at [time] and "[task]" at [time].
Is there anything else for today? Reply here, like: 3pm call the clinic.
Or open getcontextapp.com/today

Reply STOP to stop these texts. START to turn them back on.
```

One item:

```
Good morning, [Name].
Today you have "[task]" at [time].
Is there anything else for today? Reply here, like: 3pm call the clinic.
Or open getcontextapp.com/today

Reply STOP to stop these texts. START to turn them back on.
```

Joining by count, from section 5:

| Items | Line |
|---|---|
| 1 | `Today you have "[task]" at [time].` |
| 2 | `Today you have "[task]" at [time] and "[task]" at [time].` |
| 3 | `Today you have "[task]" at [time], "[task]" at [time] and "[task]" at [time].` |
| Untimed only | `Today you have "[task]", any time.` |
| Mixed | Timed items first, then `and "[task]", any time.` |

Empty day:

```
Good morning, [Name].
Nothing is scheduled today. Is there anything you want to do?
Reply here, like: 3pm call the clinic.
```

## The corrected evening message

```
Good evening, [Name]. It is [day].
Today you did "[task]" and "[task]".
Tomorrow you have "[task]" at [time].
Tell Context about your day and it will save your recap.
getcontextapp.com/reflection
```

`Tomorrow:` as a bare label is retired. When tomorrow is empty the whole line is omitted.

## The corrected T-minus message

```
"[task]" at [place] is at [time], in about [N] minutes.
Reply DONE when it is done.
```

No greeting. No name. This one is read at a glance and every word before the item delays it.

## The corrected midday message

```
"[task]" is on your list for today, any time.
Reply DONE when it is finished, or open getcontextapp.com/i/[itemId]
```

No greeting, same reason.

## Implementation

### 1. One renderer, no call-site strings

Every outbound body comes from a single template module. No string literal destined for an
SMS body exists anywhere else in the codebase. `Reply with a plan` got in because a call site
wrote its own copy, and that has to become structurally impossible, not just corrected.

### 2. A shared item-phrase helper

```
itemPhrase(item) -> '"[title]" at [time]'   // timed
itemPhrase(item) -> '"[title]", any time'  // untimed
```

Every message that names an item uses it. The title is always wrapped in straight double
quotes, and the time is never emitted before the title anywhere in the codebase. Titles are
arbitrary user input, so the quotes are what keep the surrounding sentence parseable when a
title starts lowercase, contains "and" or "at", or is itself a full sentence.

### 3. Time formatting

`12pm`, `3pm`, `9:30am`. No space before the meridiem, lowercase, no leading zero, no `:00`
on a whole hour. One formatter, used everywhere.

### 4. Truncation

Titles shorten only at a word boundary and never gain an ellipsis. If the body is still too
long, drop items in this order: the worked example, then down to two items, then to one.
Never mutilate a title to make room.

### 5. Empty-value guard

A template line whose value is missing is omitted entirely. Assert that no rendered body
contains a colon followed by end-of-line, the word `nothing` after a label, or the string
`undefined`, `null` or `[`.

### 6. GSM-7 assertion

Assert every rendered body is valid GSM-7 before handing it to the provider. Straight ASCII
only. Straight `"` is GSM-7 safe and is required around titles. A curly quote, an en dash or
an emoji flips the message to UCS-2 and halves the segment length, so normalise curly quotes
in user-entered titles to straight ones before rendering. A body that fails the GSM-7
assertion is an error, not a warning.

## Tests

1. One timed item renders `Today you have "[title]" at 12pm.` and nothing else on that line.
2. Two and three items join per the table. Four items never render.
3. Every item title in every rendered body is wrapped in straight double quotes. No rendered
   body contains a curly quote.
4. No rendered body contains `...` or a word cut mid-token.
5. No rendered body contains the string `Reply with a plan`.
6. The morning and evening bodies begin with `Good morning,` and `Good evening,`.
7. The midday and T-minus bodies contain no greeting and no name.
8. No rendered body contains a time before its item title. Assert on the helper's output.
9. Times render as `12pm`, `9:30am`. Assert `12 pm`, `12:00pm` and `12:00 PM` never appear.
10. Tomorrow empty: the Tomorrow line is absent, and `Tomorrow:` appears in no body.
11. Every rendered body is valid GSM-7.
12. No colon appears at end of line in any rendered body.
13. Grep assertion: no SMS body string literal exists outside the template module.

## Do not

- Do not write copy at a call site.
- Do not emit a time before its item.
- Do not truncate a title mid-word.
- Do not remove the quotation marks around titles. Straight `"` only, never curly.
- Do not greet in the midday or T-minus messages.
- Do not keep a label whose value is empty.
