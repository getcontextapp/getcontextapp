# Plans, payment and care partner: implementation specification

Everything needed to build the account model, plan selection, entitlements and
the care partner relationship. Every figure, limit and sentence below is taken
from the boards in `boards-standalone/`, not written from memory. Where this
file and a board disagree, the board wins.

Open each board named here before building its screen.

---

## Part 1 — The routing graph

This is the whole flow. Build it in this order, because each screen depends on
the one before it.

```
sign in / create account          E31Number
        |
        v
Who is Context for?               E34WhoFor
        |
        +-- "It is for me" ---------------> Choose a plan (solo)   E52PlanSolo
        |                                         |
        |                                         +-- Stay on free -----> app
        |                                         +-- Try it for 30 days -> app
        |
        +-- "I am helping someone" -------> Join someone's Context  E58Join
        |                                         |
        |                                         v
        |                                   confirm the person
        |                                         |
        |                                         v
        |                                   You pay for this one   E59CPPays
        |                                         |
        |                                         v
        |                                   You are helping        E43CPStart
        |
        +-- "This is a new phone" --------> E37NewPhone
```

A participant who later wants help goes:

```
app -> Invite someone to help     E35Invite
         |
         v
     Send Ruth this code          E57Code
         |
         ( the care partner's side runs E58Join -> E59CPPays -> E43CPStart )
         |
         v
     the participant chooses what the care partner can see   E45CPAccess
```

The care partner's invitation arrives as a message containing a join link.
`E35Invite` gives the exact wording:

> Damian has asked you to help with Context. Open this to say yes:
> getcontextapp.com/join/9T2M

`E36Accept` is what the care partner sees when they open that link, before any
account exists.

---

## Part 2 — `E34WhoFor`, the fork that decides everything

Heading: **Who is Context for?**
Subtitle: *This decides whose day it is. It is not about who is holding the
phone right now.*

Three choices, each with its own explanation beneath:

| Choice | Explanation beneath it |
|---|---|
| **It is for me** | You keep your own day. If you want someone to help, you can ask them later. |
| **I am helping someone** | They send you a code. You set up your side and pay, and they decide what you can see. |
| **This is a new phone** | (routes to `E37NewPhone`) |

Two notes on that screen, both of which must be carried verbatim because they
are the product's position, not filler:

> Context cannot be set up for someone who is not there. The person has to
> answer a few questions themselves, on their own phone, before anyone can see
> anything of theirs.

> Some people who would benefit cannot answer those questions. For them,
> Context works on its own, without anyone sharing.

**This choice sets `account.category`** to `solo` or `dyad`, and it decides
which plan screen is shown next. It is not cosmetic.

---

## Part 3 — The plans

### Solo, `E52PlanSolo`

Heading **Choose a plan**, subtitle *You can change or stop at any time.
Nothing you have saved is lost either way.*

**Free**, priced `Free` with `always` beside it:

- Your whole day, with nothing held back
- Reminders on this phone, as many as you need
- Medicine times and the evening recap
- 2 text messages a day
- Speak something in 3 times a day
- Photograph a note 5 times a month
- One calendar, read only

Action: **Stay on free**

**Context Plus**, `$4.99` with `a month` beside it:

- Everything on free
- Text messages up to the daily limit of 3
- Speak and photograph as much as you like
- Five accounts, read and write
- Notebooks and reminder apps
- Places that open when you arrive
- A file you can take to your doctor

Annual line: *Or $44 a year, which is 8 months at the monthly price.*

Action: **Try it for 30 days**

Footnote: *No card needed to start the trial. If you stop paying you go back to
free with everything still here.*

> **No card at trial start.** This is explicit on the board. A solo participant
> reaching Context Plus through the 30 day trial provides no payment method.
> Do not add a card step to this path.

### Dyad, `E53PlanTogether`

Heading **Choose a plan**, subtitle *One payment covers you both, and the
person helping you is the one who pays it.*

**Free**:

- Everything on the solo free plan
- Ruth can see what is on your day
- Ruth can send you 1 reminder a day
- Ruth cannot add or change anything
- Ruth has no private notes

Action: **Stay on free**

**Context Together**, `$8.99` `a month`:

- Everything on Context Plus
- Ruth can add and change things, with your say so
- Ruth can send 2 reminders a day
- Ruth keeps private notes you never see
- You decide each thing she can do, one at a time

Annual line: *Or $79 a year. Ruth pays for this one. You never need a card.*

Action: **Choose this**

Footnote: *Moving from the solo plan brings everything with you. Nothing is set
up again and nothing is lost.*

The care partner's name is substituted throughout. Where the board says Ruth,
the build uses the actual care partner's first name, or a neutral phrase before
one exists.

### Price table

| | Monthly | Yearly | Who pays |
|---|---|---|---|
| Free (solo) | 0 | 0 | nobody |
| Context Plus | $4.99 | $44 | the participant |
| Free (dyad) | 0 | 0 | nobody |
| Context Together | $8.99 | $79 | the care partner |

---

## Part 4 — The entitlement model

One row per account. Gating reads this row and nothing else. No feature checks
a plan name inline.

```
account_entitlement
  account_id
  category        solo | dyad
  tier            free | plus | together
  billing         none | monthly | yearly
  payer           null | participant | care_partner
  trial_ends_at   null | timestamptz
  status          active | trialing | lapsed
```

### Free tier limits, enforced server side

| Limit | Free | Paid |
|---|---|---|
| Text messages | 2 a day | up to the daily limit of 3 |
| Speak something in | 3 a day | no limit |
| Photograph a note | 5 a month | no limit |
| Connected calendars | one, read only | five, read and write |
| Notebooks and reminder apps | no | yes |
| Places that open when you arrive | no | yes |
| A file for the doctor | no | yes |

Daily limits reset at the start of the person's own day in their own timezone.
Monthly limits reset on the first of the month. `E55YourPlan` states this to
the person: *These start again tomorrow, and photographs on the first of the
month.*

Counting happens server side. A client that fails to show a limit must not be
able to exceed one.

### `lapsed` never deletes

From `E55YourPlan`: *Context never deletes your days because a payment
stopped.* From `E52PlanSolo`: *If you stop paying you go back to free with
everything still here.* From `E59CPPays`: *If you stop paying, both of you drop
back to the free plan and nothing is deleted.*

A lapsed account reverts to the free tier's limits. It loses no data, and the
items already captured beyond a free limit stay visible and usable.

### `E55YourPlan`, where the person sees all of this

Heading **Your plan**. Shows the current tier, what the care partner can
currently do, and live usage:

```
Today     Text messages       1 of 2 used
          Spoken              3 of 3 used
This month  Photographs read  4 of 5 used
```

Then **Changing or stopping**, holding three rows:

| Row | Detail | Control |
|---|---|---|
| Pay yearly instead | $79 a year rather than $8.99 a month | Change |
| Who pays | Ruth is paying | Change |
| Stop paying | You go back to free and keep everything | Stop |

Those usage numbers come from the same counters the server enforces. Two
sources would drift.

### `E54Limit`, hitting a cap

This is not an error screen. It is an offer of three other ways through.

Title **Photograph a note**, then *That is the fifth photo this month*, then
the reason, stated plainly:

> Reading handwriting costs Context money each time, so the free plan has five
> a month. Yours start again on 1 January.

Then **You can still**, with three rows each carrying its own control:

| Option | Detail | Control |
|---|---|---|
| Type it instead | No limit on this, ever | Type |
| Speak it | 2 left today | Speak |
| Keep the photo as a note | Context will not read it | Keep |

Then the upgrade line: *Or move to Context Plus for $4.99 a month and
photograph as much as you like. Thirty days free, no card to start.* with
**See Context Plus**.

Closing note: *Nothing you have already saved is affected by this.*

Build this screen for every capped feature, with the counts and the reset date
filled from the real counters. The remaining alternatives change by feature;
the shape does not.

---

## Part 5 — The join code

`E57Code`, what the participant sees.

Heading **Send Ruth this code**, subtitle *She uses it to set up her side.
Until she does, nothing changes for you.*

The code is displayed large under the label **Your code**, formatted in two
groups: `H4K 29P`.

Controls: **Send it to Ruth**, **Copy the link instead**.

**What happens next**, carried verbatim:

> Ruth puts the code in, sets up her side, and pays for the plan.
> Then you choose what she can see. She starts with nothing, and you turn
> things on one at a time.

Two rules, both from the board and both load-bearing:

- *The code works once and stops working in seven days.*
- *You can read the code out over the phone. There are no letters in it that
  look like numbers.*

That second one is a generation constraint. Exclude `O`, `0`, `I`, `1`, `L`,
`5`, `S`, `2`, `Z`, `8`, `B`. Six characters, two groups of three.

`E58Join`, what the care partner sees.

Heading **Join someone's Context**, *Put in the code they sent you.* One field
labelled **Their code**.

On a valid code the screen shows, under **This code belongs to**, the
participant's name and their town:

```
Damian Okonkwo
Sugar Hill, Georgia
```

Confirmation control: **Yes, that is the right person**

Warning beneath: *Check the name before you go on. A mistyped code could belong
to somebody else.*

Show the name and town only. Nothing else about that account is revealed by
holding a code.

---

## Part 6 — The care partner pays, `E59CPPays`

Heading **You pay for this one**, subtitle *Damian does not need a card. You
can stop at any time and he keeps everything.*

Price `$8.99` `a month`, then:

> Free for 30 days. Nothing is taken today and we will write to you before the
> first payment.

Controls: **Pay yearly instead, $79**, then **Start the 30 days**.

**What this does not do**, which is the most important block on the screen:

> Paying connects your account to Damian's. It does not show you anything of
> his.
>
> He decides what you can see, one thing at a time, on his own phone. Today
> that is nothing at all. You will see things appear as he turns them on.
>
> If you stop paying, both of you drop back to the free plan and nothing is
> deleted.

Paying grants the care partner **no visibility whatsoever**. It creates the
link and the billing relationship. Permissions are a separate thing, granted
only by the participant, covered next.

Use Stripe Elements or Link for the card. The card never reaches our form or
our server.

---

## Part 7 — Permissions, the security model

This is the part to get exactly right. It is a security property, not a
settings screen.

`E45CPAccess` is the care partner's view of what they have been given.
Heading **What Damian has given me**, then:

> Everything here started off. Damian turned these on himself, one at a time.
> You can turn any of them off and you cannot turn any back on.

| Permission | Detail | State |
|---|---|---|
| See what is on his day | Times and names of things on his list. | On |
| See his medicines | Dose times, and whether he marked one. | On |
| Add or change something | It shows on his day with your name on it. | On |
| Send him a reminder | Set words only. Two a day at most. | On |
| Mark something done for him | Not medicines, ever. | Off |

Each granted row carries *Turning this off cannot be undone by you*. The
ungranted row carries *Only Damian can turn this on*.

### The four rules

1. **Every permission starts off.** A new link grants nothing. `E43CPStart`
   says it plainly: *Right now you can see nothing at all. That is not a fault.*

2. **Only the participant can turn one on, from their own device.** Not the
   care partner, not support, not an admin. The board states the reason:

   > If you turn something off and want it back, you have to ask Damian. That
   > is on purpose. It means a switch can never be flipped on by someone
   > holding his phone.

   Enforce this in RLS, not only in the UI. An authenticated care partner must
   be unable to grant themselves anything by any route.

3. **The care partner can turn any of their own permissions off**, and that is
   irreversible by them.

4. **Marking medicine is never available to a care partner.** Not a default,
   not a setting. `E45CPAccess` says *Not medicines, ever.* and `E43CPStart`
   says *You cannot mark his medicines. That answer stays with him.*

### Care partner notes

From `E45CPAccess`: *Your own written notes are not on this list. Damian cannot
read them and cannot switch them on.*

The care partner's notes are private to the care partner, permanently, in both
directions. No permission exists that exposes them. The participant cannot
request them.

---

## Part 8 — The care partner's screens

### `E43CPStart`, first run

Heading **You are helping Damian**, *Here is what that means in Context.*

**What this is**: *A shared day, as far as Damian decides. Not a way of keeping
an eye on him.*

**Three things to expect**, each a heading with a line beneath:

- **You will see gaps.** A thing with no mark may well have been done. Context
  does not know, so it will not guess at you.
- **Reminders are capped.** Two a day from you. It is a limit on purpose, not a
  fault.
- **You cannot mark his medicines.** That answer stays with him.

Control: **See Damian's day**

Footer: *Damian can see this screen too.*

### `E9Partner`, the care partner's day view

Same timeline as the participant's Today: the `24px 92px 2px 1fr 24px` grid,
the rail, section labels, 26px titles.

Differences from the participant's own view:

- Heading is **Damian's day** with a summary line beneath, e.g. *Damian has
  marked his walk and his pills.*
- Marks are attributed: `Marked done by Damian`, `Marked taken by Damian at
  9:06am`
- The only control on an item is **Send a reminder**
- Standing caveat beneath: *Medicine marks can be out of date if Damian's phone
  has been offline. A thing with no mark may well have been done.*
- Footer: *Damian can see this screen too, and also sees what you add or sends.*
- Its own nav: **Their day**, **Add**, **Notes**, **Settings**

### `E19PartnerAdd`, adding to the participant's day

Heading **Add to Damian's day**, *He will see it with your name on it, and can
move it or take it off.*

Three editable rows: **What it is**, **When**, **Where**, each with a Change or
Add control.

A preview block headed **Damian will see**, rendering the row exactly as it
will appear on his day, with `Added by Ruth` beneath it.

Controls **Add it to his day** and **Cancel**.

Footnote: *This does not send a reminder. Sending one is a separate step.*

### `E44NoSend`, the reminder cap reached

> Send a reminder about the dry cleaning
> You have sent two reminders today
> You can send two more tomorrow.

The reason, which must be carried because it is a promise about behaviour:

> Context does not hold a reminder back to send later. If it did, you would be
> told it was sent when it was not.

Alternatives: **Text Damian instead**, **Call Damian**, **Leave it**.

Footnote: *Two a day is a limit on reminders from Context, not on you. You can
always ring him.*

Nothing is queued. A reminder refused is refused, not deferred.

### `E20Received`, what the participant sees

Heading **Reminder from Ruth**, the item, its time, then **Mark done** and
**Move it**.

> Ruth is not told whether you opened this, or when. If you want to say
> something back, you can text her.

Controls **Text Ruth** and **Stop reminders from Ruth**.

Footnote: *Ruth can send two reminders a day. These do not use up your own
reminders.*

Care partner reminders are counted separately from the participant's own
message allowance.

### `E30PartnerNotice`, what the care partner is told

Heading **What Context tells you**, *Only what Damian did, and only what he
turned on.*

A dated list of events: *Damian moved physiotherapy to Thursday at 2pm*,
*Damian marked the 9am dose taken*.

Then **What Context will never tell you**, which is a hard specification of
what must never be emitted:

- Whether Damian read a message, or when.
- When he was last on his phone, or where he is.
- That something has no mark yet.
- Any count, score or rate about how he is doing.

> A thing with no mark may well have been done. Context does not know, so it
> says nothing rather than guessing at you.

Control **See what Damian gets**. Footnote: *If you are worried, call Damian.
Context is not a way of checking on him without asking.*

No read receipts. No last-seen. No location. No absence notifications. No
adherence score. These are not features to add later behind a flag.

### `E46CPLeave`, stopping

Heading **Stop helping Damian**, *You can stop at any time. Damian is told that
you stopped, and nothing else.*

**What happens straight away**:

- You stop seeing his day, his medicines and anything else.
- Reminders you have not sent are not sent.
- Things you added to his day stay there. They are his.
- Your name comes off them.

**Your written notes**:

> They are yours and they stay yours. Damian never sees them, before or after.
> You can take a copy now, or delete them. If you do neither, Context keeps
> them for you for a year and then deletes them.

Controls: **Take a copy of my notes**, **Delete my notes**, **Stop helping
Damian**.

Footnote: *If Damian removes you instead, the same things happen and you keep
the same year to take a copy.*

Removal from either side produces identical behaviour, including the year.

---

## Part 9 — Stripe

Test mode, which needs no incorporation. A Stripe account exists on an email
alone and can be used in a sandbox immediately; only live mode requires
verifying the business.

- Stripe Elements or Link for card entry. The card never touches our form or
  our server, which keeps us out of PCI scope
- Env: `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`,
  all test values, never committed
- A successful test payment grants the entitlement by exactly the path a live
  payment will. No bypass branch, no "grant anyway" flag
- Going live must be nothing but swapping the keys. If anything else has to
  change, the design is wrong
- The solo 30 day trial takes no card at all, per `E52PlanSolo`
- The dyad trial does take a card from the care partner, per `E59CPPays`:
  *Nothing is taken today and we will write to you before the first payment.*
  Build that advance notice; it is a promise on the screen

---

## Part 10 — What done means

Per screen, the usual five from `implementation-spec.md`, plus these:

1. Every sentence of explanatory copy is present and verbatim. On these screens
   the copy is the product. *A thing with no mark may well have been done* is
   not filler to be trimmed.
2. Gating has been seen to refuse. Create a free account, exhaust a limit, and
   show `E54Limit` with real counts.
3. A care partner account has been seen to have nothing. Join, pay, and confirm
   the day view is empty until the participant grants something.
4. The grant path has been tested from the wrong side: an authenticated care
   partner attempting to enable a permission by direct API call is refused by
   RLS, not only hidden in the UI.
5. Medicine marking is unavailable to a care partner by every route.
