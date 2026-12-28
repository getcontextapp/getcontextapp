# Landing page specification

Measured from `docs/handoff/boards/live_desk.jpg` (1440 x 8141) and
`live_mob.jpg` (390 x 11872). Every value below was sampled from those renders,
not transcribed from memory. Where this document and the render disagree, the
render wins and the disagreement is a bug in this document.

The renders are the design. The `W1HomeDesktop.dc.html` and `W2HomeMobile.dc.html`
board files are thin wrappers around them and carry no layout of their own, which
is why building from the HTML produced nothing usable.

---

## 1. Page skeleton

```
sticky header            77px tall, transparent over the hero
hero                     dark, ends at y=897
dark day sections        continue to y=5340
cream band               y=5340 to y=7760
footer                   y=7760 to end
```

Content column: **max-width 1136px, centred**. At 1440 that puts the left edge at
x=152 and the right edge at x=1288. Every section honours this column. Nothing is
full-bleed except the background colours themselves.

---

## 2. Colour

Sampled as medians over flat patches, so these are the real values, not JPEG noise.

| Token | Value | Where |
|---|---|---|
| hero top | `#0B1326` | top of the gradient |
| hero bottom | `#090C13` | from roughly 900px down |
| dark body | `#090C13` | all day sections |
| dark body deep | `#080B12` | lowest dark section |
| cream | `#F4EDE3` | the pricing and CTA band |
| card | `#FFFFFF` | pricing cards |
| ink | `#090C13` | buttons, headings on cream |
| accent green | `#1E7B65` | wordmark dot, checkmarks, Save pill |
| phone band green | `#107A5F` | the 9:00am band inside the mockup |
| footer | `#111214` | footer background |
| headline pale blue | `#A8B8D0` | "Context keeps it." |

**The hero background is navy, not brown.** The current build reads warm brown on
the left. It is a vertical linear gradient from `#0B1326` to `#090C13`, with a
very slight cool lift toward the upper right (`#101B31` around y=200, x=700..1100).
A plain two-stop vertical gradient between the two values above is close enough.

**The phone band green is teal `#107A5F`, not the app's olive `#3F5D34`.** The
mockup in this render was drawn in the earlier teal. Match the render here. This
is marketing art, not the app, so it does not have to agree with `design-tokens.json`.

---

## 3. Header

77px tall, transparent so the hero gradient shows through, with a 1px bottom
divider at about 8% white.

Left, at x=152: a 8px green `#1E7B65` dot, 10px gap, then **Context** in Outfit
700 at about 19px, white.

Right: three nav links, **How it works**, **For care partners**, **Pricing**, in
Outfit 400 at about 16px, white at roughly 85% opacity, spaced about 34px apart.

**There is no Support link in the header.** The current build has four links.
Support appears only in the footer, under Help.

Then the **Get started** pill: white fill, ink text, Outfit 600 at 16px, about
142 x 44, radius 999, right edge at x=1288.

---

## 4. Hero

Content starts 151px below the header. Two columns: text left in the 152..720
band, phone right in the 880..1190 band.

### Headline

Four lines, broken exactly like this:

```
The day            white
goes on.           white
Context            #A8B8D0
keeps it.          #A8B8D0
```

Outfit **800**, font-size **104px**, line-height **0.93** (measured line pitch is
97px), letter-spacing **-0.03em**. Cap top of line one sits at y=228.

The current build has these breaks and this colour split right. What is wrong is
the size, which is running roughly a third too large.

### Supporting paragraph

Outfit 400, **20px**, line-height **1.55**, white at about 72% opacity, measure
capped around 560px so it breaks after "held in", "memory" and "them."

Full text: *A place to put your day so that less of it has to be held in your
head. Built with and for people living with memory changes, and the people who
help them.*

Starts 35px below the headline.

### Buttons

47px below the paragraph. Both 48px tall, radius 999, Outfit 600 at 16px.

- **Get started**: white fill, ink text, about 142px wide
- **See a day**: transparent fill, 1px white border at about 40% opacity, white
  text, about 130px wide, 16px to the right of the first

The current build renders the second as a plain underlined text link. It is an
outlined pill.

### Subline

27px below the buttons. Outfit 400, 15px, white at about 45%.

Full text: *Free for one person. A phone number is all you need.*

The build truncates this after "person."

### Phone mockup

A real device frame, not a rounded rectangle: dark `#1C1F26` bezel about 10px
thick, outer radius about 46, a dynamic island notch centred at the top, and a
soft outer shadow. Screen is white.

Screen contents, top to bottom:

1. Status row: **Tuesday 22 December** left, **9:00am** right, 13px, grey
2. Green band `#107A5F`, full width of the screen:
   - **9:00** at about 44px Outfit 700 white, with **am** at 20px baseline-aligned
   - **Take the pills with breakfast** at 20px Outfit 600 white, wrapping to two lines
   - Two buttons: **Mark taken**, white fill with green text, and **Not sure**,
     transparent with a 1px white border and white text. Both radius 999, about
     38px tall.
3. Two rows, each with the time in a left gutter and a 1px vertical rule between
   gutter and content:
   - **2pm** | **Physiotherapy** bold, *Elm Street clinic* grey beneath
   - **4:30pm** | **Collect the dry cleaning** bold, wrapping to two lines
4. White space
5. Tab bar with a hairline top border and four items, each an **icon above a
   label**: Today (calendar), Add (plus), Find (magnifier), Help (map pin).
   Today is active in ink, the rest grey.

The current build is missing the device frame, both green-band buttons, the time
gutter and its rule, and all four tab icons.

### Decoration

A thin vertical rule at about x=731 running from y=240 to y=845, in white at
about 15%, with a 5px filled white dot at its top and the label **9:00am** at
12px grey to the left of the dot. Faint dotted diagonals radiate from near that
dot toward the lower left and from the phone's right edge toward the lower right,
at about 8% white.

Omit this only if it costs more than it is worth; it is the one decorative
element on the page and it reads as a timeline.

---

## 5. Day sections

Dark `#090C13`, stacked, each holding an eyebrow and a heading in the left
column and, for the first two only, a phone on the right.

Eyebrow: Outfit 600, 12px, letter-spacing 0.12em, uppercase, white at 45%.
Labels in order: **MORNING**, **MIDDAY**, **QUARTER PAST ONE**, **AFTERNOON**,
**EVENING**.

Heading: Outfit 800, about 44px, line-height 1.05, white, measure capped so each
breaks to two lines.

Body: Outfit 400, 17px, line-height 1.6, white at 65%, measure about 420px.

The current build leaves enormous vertical gaps and empty right columns in these
sections. Tighten to the render: each section is roughly 560px tall, not 1200.

---

## 6. Cream band

Starts at y=5340, `#F4EDE3`.

Order: **Whose day is it?** with two white cards, then a three-item row
(*Yesterday is still there*, *You answer, not the app*, *There is no scoreboard*),
then pricing, then the closing CTA.

### Pricing

Eyebrow **PRICING**, then heading **Free is a real plan.** in Outfit 800 at about
40px ink, then a paragraph in Outfit 400 at 17px, grey, measure about 690px.

**The toggle.** A pill container, white fill, radius 999, about 364 x 52,
holding two segments:

- **On my own**, active: ink fill, white text, radius 999, Outfit 600 at 16px
- **With someone helping**, inactive: transparent, grey text, same size

The current build has no toggle at all.

**The cards.** Two columns inside the content column, each **548px wide** with a
**36px gap**. Left card x=153..697, right card x=734..1286. Radius **24**. Card
top at y=6625.

**Left card, FREE.** White fill, no border, soft shadow.

- Eyebrow **FREE**, Outfit 600, 13px, letter-spacing 0.1em, uppercase, grey
- **$0** at about 54px Outfit 800 ink, with **always** at 16px grey on the baseline
- Seven feature rows at 16px, 39px apart. **The first three carry a green
  `#1E7B65` checkmark. The last four carry a grey em-dash.** That distinction is
  the whole point of the card: checks are what you get, dashes are what is capped.
  1. ✓ Your whole day, with no limit on what goes in it
  2. ✓ Reminders on your phone, as many as you need
  3. ✓ Medicine times and the evening recap
  4. — 2 text messages a day
  5. — Speak something in 3 times a day
  6. — Photograph a note 5 times a month
  7. — One calendar, read only
- Full-width **Start free** button: ink fill, white text, 56px tall, radius 999

**Right card, CONTEXT PLUS.** White fill with a **2px ink border**, same radius,
and a **30 days free** badge: ink pill, white text at 13px Outfit 600,
overlapping the card's top edge, left-aligned about 38px in.

- Eyebrow **CONTEXT PLUS**
- **$4.99** at 54px with **a month** at 16px grey
- Second line: **or $44 a year** at 15px grey, then a **Save 27%** pill in
  `#1E7B65` with white text at 13px, radius 999
- Six feature rows, **all with green checkmarks**:
  1. Everything on free
  2. Speak and photograph as much as you like
  3. Five accounts, read and write
  4. Notebooks and reminder apps
  5. Places that open when you arrive
  6. A file you can take to your doctor
- Full-width **Try 30 days free** button, same treatment as Start free

**Below the cards**, 44px down, a two-line note at 15px grey:
*Starting on one and moving to the other later takes a tap and loses nothing. If
the price is what is stopping you, write to us. Nobody should lose their day over
nine dollars.*

The current build's pricing section is missing the toggle, the annual price, the
Save 27% pill, the 30 days free badge, the border on the Plus card, the
check-versus-dash distinction, and the closing note. It replaces the feature
lists with one line of prose each.

### Closing CTA

**Start with one thing.** Outfit 800, about 40px, ink, centred. Then *Put in the
first thing you do not want to lose. It takes a minute.* at 17px grey, centred.
Then a centred **Get started** pill, ink fill, white text, 56px tall.

---

## 7. Footer

`#111214`, starting y=7760. Four columns inside the content column.

Column one: the green dot and **Context** wordmark, then *A place to put your
day.* at 15px, white at 45%.

Columns two to four, headed **Product**, **Help**, **Legal** at 14px Outfit 600
white, with links beneath at 15px white at 65%, 28px apart:

- Product: How it works, For care partners, Pricing, Get started
- Help: Support, Contact, Accessibility
- Legal: Privacy, Terms, What Context keeps

Then a rule, then: *© 2026 Context. Not a medical device and not a substitute for
care. For anything that matters, set an alarm on your phone as well.* at 14px,
white at 40%, wrapping to two lines.

The build's copyright line omits the year.

---

## 8. Mobile

`live_mob.jpg` is the same page at 390px. The differences that matter:

- The phone mockup moves **above** the headline
- The headline drops to about 40px, same four lines, same colour split
- Buttons go full width and stack
- Day sections become single column, phone above text
- Pricing cards stack with a 20px gap, full width minus 24px margins
- The toggle stays one row, full width
- Footer columns stack in order: brand, Product, Help, Legal

---

## 9. Typeface

Everything on this page is **Outfit**. Weights used: 400, 600, 800.

Fraunces does not appear anywhere on the marketing site. It is the app's display
face only. Scope `--font-serif` so it cannot leak into these routes.
