# Context: SMS messaging spec

What every text message says, when it is sent, and why. Derived from the research in
`research/SMS wording for MCI reminders.md`, which carries the citations.

This file governs SMS only. In-app notifications follow `build-spec.md` section 20, and
the two are coordinated by the suppression rules in section 4 below.

---

## 1. The one rule everything else follows from

**Remove free recall from every message.**

Prospective memory is the disproportionately impaired process in MCI, pooled effect
g = -0.89 against controls. Recognition and cued recall are comparatively spared. That
single asymmetry decides almost every wording question in this document: show, never
ask; model the answer, never request one from nothing; and when a question is
unavoidable, make it a forced choice.

Errorless learning adds the reason this matters more by text than in person. One of its
four named components is **prevention of guessing**, because a person with MCI cannot
reliably reject their own error afterwards. A clinician can catch a wrong answer in the
same second. An SMS thread cannot, so a wrong reply persists and is reinforced. **Every
question must therefore contain its own answer.**

---

## 2. Twelve wording rules

1. **Show the plan before inviting anything.** The displayed plan is the worked example
   that makes the invitation answerable.
2. **No question marks where no answer is required.** A direct second-person instruction
   outperforms an interrogative for this audience.
3. **Model the reply.** "Like: 4pm [task]" converts composition into completion, which is
   a lower rung of the cueing hierarchy than an open question.
4. **One idea per sentence.** The comprehension cost in aging tracks syntactic
   complexity and working-memory load, not raw word count. NHS caps sentences at 20
   words; one clause per sentence is the better rule.
5. **No idioms or metaphors.** Idiom comprehension is impaired in Alzheimer's disease
   from very mild stages. NHS guidance independently says avoid metaphors.
6. **Never assert a failure the person cannot verify.** No "still", "overdue", "missed",
   "you have not yet", "second reminder", "as I mentioned". These are unfalsifiable from
   the inside, and they are the phrasings associated with withdrawal and resistance.
7. **One canonical phrasing per item.** Spaced retrieval requires verbatim repetition of
   the target. If the morning calls it one thing and midday calls it another, they are
   two targets to learn instead of one. This overrides the normal copywriting instinct
   to vary wording.
8. **Numerals for times, lower case am and pm.** Short, scannable, and it saves
   characters. Prose times stay in the app, where there is room.
9. **No emoji.** They carry no meaning here, they read badly aloud, and one emoji flips
   the whole message from GSM-7 to UCS-2, halving the segment from 160 characters to 70.
10. **At most three items in any message.** NIA caps action steps at one or two per piece
    of communication. Three is the ceiling, not the target.
11. **Never a count, a streak, a score or a tally.** "You finished four things" is a
    scoreboard, and on a thin day it reads as a verdict.
12. **Two routes, one verb.** Reply is a verb, the app is a place, always in that order.
    Never pose the channel as a question.

**Two rules deliberately not adopted.** First-name personalisation shows no significant
effect on response in the trial evidence, so the name is used for warmth and address, not
because it lifts response. Autonomy-supportive framing has a real but small effect
(d = 0.15 to 0.23) and none of it measured in a cognitively impaired sample, so it does
not get to override a clearer rule when the two conflict.

---

### 2.1 Sentence framing, enforceable in review

Every one of these was a real defect in a sent message. They are review items, not style
preferences.

1. **The item comes before its time.** `[task] at [time]`, never `[time] [task]`. The
   second form puts a clock where the object of the sentence belongs.
2. **Every line is a complete sentence with a verb and a full stop.** No labelled
   fragments. `Tomorrow you have "[task]" at [time].` not `Tomorrow: [time] [task]`.
3. **A label is never left holding an empty value.** If the value is missing, the whole
   line is omitted. Never `Tomorrow: nothing`, never `at: `, never a dangling colon.
4. **Item titles are always wrapped in straight double quotes.** `"[task]"`. A title is
   whatever the person typed, so it can start with a lowercase word, contain "and", "at" or
   a time, or be a whole sentence. The quotes mark where it begins and ends so the
   surrounding sentence still parses. Straight `"` only, which is GSM-7 safe. A curly quote
   is a defect, because it flips the message to UCS-2 and halves the segment length.
5. **No mid-word truncation and no ellipsis.** Shorten at a word boundary or drop the
   item. A cut title is a cut cue, and the cue is the reason the item is in the message.
6. **Greeting on the orientation messages only.** `Good morning, [Name].` and
   `Good evening, [Name].` The midday nudge and the T-minus cue open with the content.
7. **One idea per line.** Never join the plan and the invitation in one line.
8. **The person's name is used once, in the greeting.** Not again in the body.
9. **Times are written as the person would say them.** `12pm`, `3pm`, `9:30am`. Not
   `12 pm`, not `12:00`, not `1200`.
10. **Straight ASCII only.** No curly quotes, no en dash, no emoji. Assert GSM-7 on every
    rendered body before send.
11. **No copy is invented at the call site.** Every string comes from an approved template
    in section 5 or 6. `Reply with a plan` is an example of a string that was invented and
    is not approved.

## 3. Timing

**Anything that asks the person to decide or produce goes in the morning.**

Between 65 and 70 percent of adults over 60 are morning chronotypes, and the peak to
off-peak swing on effortful tasks is roughly equivalent to six IQ points. The only large
older-adult prompt dataset found lower response to evening prompts than morning ones.
Sundowning affects about a fifth of community-dwelling people with dementia and opens at
4pm to 5pm.

There is also a safety reason, and it is the one that decides link placement: the
off-peak window degrades **resistance to persuasion**. A message containing a link is
safest in the morning.

| Send | Time | Job | Condition |
|---|---|---|---|
| Morning | 8am | Orient, then invite | Always |
| Midday | 12pm | One untimed item still on the list | Only when an untimed item is unmarked |
| T-minus | before the time, never at it | One item | Backstop only, see section 4 |
| Evening | 8pm | Deliver the day, close it | Always |

**The 4pm send is retired.** It repeated the midday message verbatim, which is the
configuration associated with frustration and uncertainty, and it fell inside the
sundowning window.

**Cap: three texts a day**, plus Important escalations.

**The send time is never the due time.** This message class was previously called "due
now" and sent at T-0. That is retired. It sends at the same T-minus moment the push would
have used, computed by `build-spec.md` section 20.2. See section 20.1 for why: in MCI the
failing stage is monitoring, not retrieval, so a message at the due moment is a deadline
notice, not a reminder.

---

## 4. Coordination with push notifications

Acceptance criterion 7 is one reminder per moment across every channel. Today the
product sends a push and an SMS for the same item, which violates it.

**SMS is the backstop, not a parallel channel.** A T-minus text sends only when:

- the push was not delivered, or no notification permission was ever granted, or
- the push was delivered and the app has not been opened within 20 minutes, or
- the item is marked Important.

Both channels share one budget. An SMS counts against the daily cap in `build-spec.md`
section 20.5 exactly as a push does. Medication, appointments and change notifications sit
outside that cap on either channel.

**Suppression.** If the midday message and a backstop would carry the same item, the
backstop wins and midday is suppressed. Never send the same list twice in one day.

---

## 5. The four messages

Character counts assume GSM-7 and a single 160-character segment. Placeholders are
`[Name]`, `[task]`, `[time]`, `[place]`.

### Morning, 8am

```
Good morning, [Name].
Today you have "[task]" at [time] and "[task]" at [time].
Is there anything else for today? Reply here, like: 3pm call the clinic.
Or open getcontextapp.com/today

Reply STOP to stop these texts. START to turn them back on.
```

**The item comes before its time.** `Today you have "[task]" at [time]`, never
`today you have [time] "[task]"`. The second form puts a clock where the object of the
sentence belongs and stops being a sentence at all with one item. This was a defect in an
earlier version of this file.

**Greeting.** The morning and evening messages open with a greeting, because they are the
orientation messages and the greeting carries part of that work. The midday nudge and the
T-minus cue carry no greeting, because they are read at a glance and a greeting delays the
content.

Joining, by count:

| Items | Line |
|---|---|
| 1 | `Today you have "[task]" at [time].` |
| 2 | `Today you have "[task]" at [time] and "[task]" at [time].` |
| 3 | `Today you have "[task]" at [time], "[task]" at [time] and "[task]" at [time].` |
| Untimed only | `Today you have "[task]", any time.` |
| Mixed | Timed items first, then `and "[task]", any time.` |

- The plan comes first, so it is doing double duty as orientation and as the worked
  example for the invitation.
- **The question mark stays, and this is a correction to an earlier draft.** The evidence
  is against *unprimed* free recall. Asking "what are your plans today?" cold is that.
  Once the plan sits directly above it, the ask is cued, not free, and cued recall is the
  spared ability. The word **else** is load-bearing: it ties the question to what was
  just read.
- **Full sentence, not a fragment.** "Is there anything else for today?" beats "Anything
  else for today?" at the same length. An elliptical fragment makes the reader
  reconstruct the missing words, which is working memory, which is the thing being
  protected.
- **"Plan" is not used as a noun.** People think in terms of doing, not plans, and plans
  is app vocabulary.
- **A blank reply is a correct answer.** Nothing may treat a silent morning as a miss,
  and no later message may reference it.
- **Item titles are never truncated mid-word, and never with an ellipsis.** The title is
  the cue, and a cut cue is worse than no cue. Shorten only at a word boundary, and if it
  still will not fit, drop an item from the message rather than mutilating one. `Go to
  Taofeek...` is a defect.
- **Titles are always in straight double quotes.** See section 2.1 rule 4. Straight `"`
  only. A curly quote is a defect.
- Runtime budget order when the message is too long: drop the worked example first, then
  reduce to two items, then to one. Never list more than three items.
- **`Reply with a plan` is not approved copy and appears nowhere.** The approved invitation
  is `Is there anything else for today?` followed by the worked example. "Plan" is not used
  as a noun anywhere in the product.
- Empty day:

```
Good morning, [Name].
Nothing is scheduled today. Is there anything you want to do?
Reply here, like: 3pm call the clinic.
```

### Midday, 12pm, untimed items only

**Midday exists for items with no time on them.** A timed item already gets a T-minus cue
before the moment it matters, so chasing it at noon is the duplication that made the old
4pm send redundant. An "any time today" item gets nothing between the morning and the
evening, and those are exactly the ones that quietly never happen.

**If every item today has a time, no midday message is sent.**

```
"[task]" is on your list for today, any time.
Reply DONE when it is finished, or open getcontextapp.com/i/[itemId]
```

- "On your list for today" replaces overdue, outstanding and still waiting. It is a
  standing fact with no history attached.
- Carries the **same phrasing the morning used** for that item.
- One item, not a list. If two are waiting, name the earlier one.
- A second send in the same day must add something new, a clearer step or the place,
  never an identical restatement.
- **After two unanswered prompts, stop for the day and tell the care partner.** This is
  the text analogue of the spaced-retrieval discontinuation rule.

### T-minus, backstop only

```
"[task]" at [place] is at [time], in about [N] minutes.
Reply DONE when it is done.
```

- Sent at the T-minus moment from `build-spec.md` section 20.2, never at the due time.
- The shortest message in the product. No link, no service name, no invitation.
- Names **one** item. Grouping at the moment of action splits attention exactly when the
  person has to move. Overdue nudges and anchor digests may group, this may not.
- **`DONE` is not a courtesy, it is the mechanism.** Remembering whether you already did
  something depends on episodic memory, which is the defining deficit in amnestic MCI.
  Without a confirmation the predictable next thought is "did I?", and for medication
  that is a double-dosing risk. The reply moves the record out of the person's head and
  into a thread they can re-read.
- The reply is a record that they said it was done, not proof that it was. Store it as
  such.

### Evening, 8pm

```
Good evening, [Name]. It is [day].
Today you did "[task]" and "[task]".
Tomorrow you have "[task]" at [time].
Tell Context about your day and it will save your recap.
getcontextapp.com/reflection
```

- **It drives the Daily Reflection feature.** See section 6 for the full rules, the empty
  states and the reply classifier.
- `Tomorrow you have "[task]" at [time].` Same item-before-time order as the morning. The
  bare label `Tomorrow:` is retired, because it collapses into nonsense when tomorrow is
  empty. When tomorrow is empty the line is omitted entirely.
- "Nothing else needed tonight" has moved to the save confirmation in section 6.2. It
  removes the residual monitoring demand, but in the 8pm body it closed the door on the
  recap being asked for.
- Second person, credited to the person: "today you did", never "the reminders worked".
- Nothing unconfirmed appears. Nothing missed is named.
- A day with no confirmations: "Today was quiet." Never a count.

---

## 6. The evening recap, and how the reply is saved

Daily Reflection is a feature of Context, not a courtesy question. It stores the person's
own account of the day. The 8pm text exists to drive that feature by SMS, for the people who
will answer a text but will not open an app in the evening.

An earlier version of this section said the evening text should deliver the day and ask
nothing. That was wrong for this product, and it is retired. The evidence it leaned on is
against **unprimed** free recall, asking "how did today go" cold. The 8pm text does not do
that. It shows the completed day back first, so the prompt is cued, and a cued prompt is a
different demand from an open one. The same reasoning already applies to the morning
message.

### 6.1 The message

```
Good evening, [Name]. It is [day].
Today you did "[task]" and "[task]".
Tomorrow you have "[task]" at [time].
Tell Context about your day and it will save your recap.
getcontextapp.com/reflection
```

- The completed items come first. They are the cue that makes the prompt answerable.
- The Tomorrow line is omitted entirely when tomorrow is empty. It is never rendered as
  "Tomorrow: nothing" and the label `Tomorrow:` is not used on its own.
- `Tell Context about your day and it will save your recap.` is the approved wording. The
  verb carries the work. "Reply" alone does not tell the person anything is being kept.
- **The link is always present** and lands directly on Daily Reflection, with the reply
  already in the composer if one was sent. Not the home screen, not a day view.
- Item titles are wrapped in straight double quotes, per section 2.1 rule 4. Straight `"`
  only, never curly.
- `Nothing else needed tonight` is retired from this message. It closes the door on the
  thing being asked for. It moves to the save confirmation.

### 6.2 The save confirmation

```
Saved to your recap for [day]. Nothing else needed tonight.
```

Sent once, after the reflection reply is stored. Never sent for a task-addition reply.

### 6.3 Link placement, stated as a tradeoff

The research found links are safest in the morning, because the off-peak window degrades
resistance to persuasion. An evening link is a real cost, accepted here because the feature
needs it. Mitigations, all required:

- First-party path only. Never a shortener, never a redirect through a third party.
- The bare domain is visible in the message body.
- No token in the visible URL that looks like a credential.
- Replying by text always works. Nobody has to open the link to use the feature.

### 6.4 Classifying the reply

An inbound SMS can be one of three things: a reflection, a task or item addition, or a
command (DONE, STOP, HELP). Commands are matched first and exit.

The remaining decision is reflection versus addition. Tense is the primary signal, and the
rule is **Daily Reflection is past tense only**. But tense alone is not sufficient, and
shipping it as the sole rule will misfile replies:

- `I forgot to take my pills` is past tense and is an addition, or at least an item the
  person wants acted on.
- `I need to call the clinic tomorrow` is future and is an addition. Easy case.
- `Today was hard` is past and is a reflection. Easy case.
- `Saw the doctor and he moved my appointment to Tuesday` is past tense and is both.

So the classifier uses three signals in this order:

1. **Thread window.** A reply arriving after the 8pm send and before the 8am send, with no
   intervening T-minus or medication message, defaults to reflection. This is the strongest
   signal, stronger than tense, because the person is answering the message in front of them.
2. **Tense and aspect.** Past tense, perfect aspect, and past time adverbs (today,
   this morning, earlier, yesterday) push toward reflection. Future and modal forms
   (will, need to, have to, tomorrow, next) push toward addition and override signal 1.
3. **A concrete future datetime.** Any parsed future date or time forces addition,
   regardless of tense, because a person naming a time wants a reminder.

**Both.** A reply that contains a past-tense account **and** a future datetime is saved as
a reflection **and** offers the addition separately. Never silently create an item from a
reflection, and never drop the reminder because the sentence was past tense.

```
Saved to your recap for [day].
You also mentioned [item] on [date]. Add it to your list? Reply YES.
```

**Ambiguous.** When the classifier is below its confidence threshold, save it as a reflection
and ask one question, once. A misfiled reflection is recoverable. A silently swallowed
reminder is not, which is why the future datetime rule overrides everything.

```
Saved to your recap. Did you also want a reminder for that? Reply YES.
```

**Never ask twice.** No answer means the reflection is kept and nothing is created.

**Every classification is logged** with its signals, the chosen class and the confidence, so
the alpha can report the misclassification rate. This is the number that decides whether the
tense rule survives.

**Evidence note.** There is no published work on tense-based intent classification of SMS
replies from people with MCI. The rule above is a design decision, not a finding. Log it,
measure it, and be ready to replace signal 2 with a trained classifier once there is data.

---

## 7. Duplicate reports

If the person texts in something they already told Context, **accept it as new.**

The correct acknowledgement is **indistinguishable from the first one**:

```
Thanks, noted. [task] is on your list for today at [time].
```

Behind it, the system merges silently: one entry, one canonical phrasing, and the repeat
logged for the care partner and for timing decisions only.

**Forbidden, and these are exactly what a duplicate-detection feature produces by
default:** "You already told me", "As I mentioned", "Just to confirm again", a greyed out
"already added" state, a duplicate warning, a merge prompt. Alzheimer's Association
guidance on repetition is to answer as if for the first time, address the feeling rather
than the behaviour, and move the answer into a written cue the person can consult. The
acknowledgement above does the last of those on purpose.

Pattern identification is for the care partner, never surfaced to the person. A cluster
of repeats after 4pm indicates timing, not decline.

**Honest limit:** this guidance is written for face-to-face carers of people with
moderate dementia. Nobody has studied how people with MCI, who usually retain insight,
react to having a duplicate silently absorbed. It is possible that some would rather be
told. Worth asking in the alpha.

---

## 8. Links

**Use one domain, always the same, never a shortener.**

The trust picture is the reverse of what is usually assumed. Recipients correctly
identify fraudulent SMS 81.4 percent of the time but legitimate SMS only 23.5 percent,
and older brackets detect scam texts better, not worse. The risk to Context is not that
someone falls for a phishing text. It is that **Context's own texts are not believed.**
The FTC's advice to this exact audience is never to click links in unexpected texts.

Three consequences:

1. **The link is never load-bearing.** Every message must work fully if the link is never
   tapped. That is why the reply route is primary in every message that has both.
2. **Public shorteners are out.** AT&T blocks bit.ly, tinyurl and goo.gl outright, and
   T-Mobile's code of conduct discourages them. A branded full domain is simultaneously
   the trust, the accessibility and the deliverability optimum.
3. **Fix the current URL.** Two problems with
   `getcontextapp.com/mci-user?source=sms_link`. The path labels the person by their
   diagnosis, in a product built to protect their dignity, where a care partner or a
   stranger glancing at the phone can read it. And the tracking query string is exactly
   what a scam text looks like.

### The URL scheme

| Message | Link | Lands on |
|---|---|---|
| Morning | `getcontextapp.com/today` | Today, scrolled to the top |
| Midday | `getcontextapp.com/i/[itemId]` | **That item**, open, with its controls |
| T-minus | none | |
| Evening | none | |

**A link about one item must land on that item, never on Today.** A text about one task
that lands on a list makes the person find that task again, which is recall, which is
the thing this product exists to remove.

`/i/[itemId]` resolves to the item in whatever band it currently sits in, with the item
card expanded and in view. If the person is not signed in, the link goes to sign-in and
**then to the item**, not to Today. If the item no longer exists or was marked from
another device, the page says so in one line and shows Today, rather than a 404.

The item id must be opaque and non-sequential, because these URLs travel by text and sit
in a message thread indefinitely.

---

## 9. Opt-out and the compliance gap

**STOP language is not legally required in every message.** CTIA places the disclosure
obligation in the opt-in and confirmation message. Sending it on all four daily messages
is vendor habit, not law.

**Once a day, on the 8am message, and nowhere else.** Reasons, in order of weight:

1. **Never on a message that asks for a free-text reply.** The 8pm and morning messages
   invite replies. A reflection beginning "Stopped by the shop today" is one carrier
   keyword match from ending someone's reminders, and that filtering happens upstream of
   your code.
2. **Accidental opt-out is a silent, unrecoverable failure here.** Four disclosures a day
   is four chances to end the thing that is helping you, and a person with memory
   difficulty will not remember doing it or connect the two events.
3. Morning is the clearest cognitive window for a decision about leaving.
4. It stops the product teaching, four times daily, that these messages are something to
   stop.

Put it on its own line after a blank line, so the human part of the message ends cleanly.

### The actual compliance gap, which is worth fixing this week

The FCC revocation order (FCC 24-24, relevant provisions effective 11 April 2025)
requires revocation to be honoured when made **by any reasonable means**, within ten
business days, and the endorsed keyword list is explicitly non-exhaustive with a
rebuttable presumption in the consumer's favour.

Twilio matches opt-out keywords on **single-word messages only**. "STOP PLEASE" does not
trigger a block. So a sentence-form opt-out is legally effective and technically
invisible to you.

**Build a second layer:** scan inbound replies for opt-out intent beyond the exact
keyword, route anything ambiguous to a human, and never let a free-text reflection be
auto-classified as an opt-out without review.

### Recovery

When an opt-out lands, send the carrier confirmation, then:

- tell the care partner, where the participant consented to that at setup, and
- show a persistent in-app banner: "Text messages are off. Turn them back on."

Without that, a thumb slip is the one thing in this product a person cannot recover from.

---

## 10. Cost and encoding

- GSM-7: 160 characters single, 153 per segment when concatenated.
- UCS-2: 70 and 67. **One emoji or one curly quote flips the entire message.** Use
  straight quotes and no emoji, or pay double for every message forever.
- After a short sender name and an opt-out line, the usable content budget is roughly
  **120 characters**.
- Every message in section 5 fits one segment. The current production messages run to
  three. This change roughly halves SMS spend on a normal day.

---

## 11. What to measure in the alpha

The evidence has real holes, listed in section 12. These are the ones worth closing with
your own participants.

1. **Morning reply rate.** If it stays low, the invitation is costing a segment and
   earning nothing, and the morning message should go back to pure orientation.
2. **Forced choice versus open question in the evening.** Section 6 is a principled
   argument, not a measured one.
3. **Reply route versus app route.** Nobody has compared them in this population.
   Instrument it rather than predicting it.
4. **DONE reply accuracy.** Does a confirmed item correlate with the action having
   happened? Ask the care partner.
5. **Duplicate reports.** How often, and does silent absorption feel respectful or
   confusing to someone who retains insight?
6. **Any sign of anxiety, dependence or feeling watched.** No SMS trial in this
   population has measured these, which in this literature usually means they were not
   measured rather than that they were absent.

---

## 12. Where the evidence runs out

State these plainly in any grant, paper or clinical conversation. Do not let them get
rounded up.

- **There is no randomised trial of SMS reminders in an older and cognitively impaired
  population.** Every cadence figure in this document extrapolates across modality, age,
  or both. The strongest cadence trials have mean ages around 51, and every MCI or
  dementia reminder study found is app or tablet based.
- **The 2016 Memory Aids Trial (n = 128) found benefit for non-progressive conditions and
  explicitly not for MCI or Alzheimer's.** This is the most important dampener on the
  whole category and it should be cited honestly.
- **No study quantifies specific versus vague wording in MCI.** The specificity rule here
  rests on mechanism, not on a measured contrast. One healthy-older-adult study found
  older adults did better with *low* salience cues, against the pattern in every other
  age group.
- **No plain-language standard exists for messages under 320 characters**, for any
  audience.
- **Nothing tests reflecting a person's own words back to them by SMS.**
- **No duplication or confusion data exists for two-way capture in cognitive
  impairment.**

---

## 13. Ethical note

Once a reminder system records replies, that record is usable for monitoring whether or
not that was its purpose. Research systems already repurpose reminder data as behavioural
anomaly detection, and reminder output is documented as an object of caregiver
interpretation rather than a neutral signal.

`DONE` replies and repeat patterns are the two places in this spec where that risk is
concrete. Both should be governed by the same rule as everything else in Context: the
care partner sees state, never a report of the person's failures, and the participant
knows what the care partner can see.
