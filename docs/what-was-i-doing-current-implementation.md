# What Was I Doing Current Implementation

Generated from the current local filesystem state. No code changes were made for this report.

Note: the working tree had uncommitted local changes in relevant files when this was inspected, including `src/app/api/reentry/route.ts`, `src/app/mci-user/MCIUserClient.tsx`, `src/lib/anthropic.ts`, `src/types/index.ts`, and reflection-related files. This report reflects the current local implementation.

## 1. Route And API Handler

Route file:

`src/app/api/reentry/route.ts`

Endpoint:

```ts
export async function POST()
```

The route:

- Authenticates the current user through Supabase.
- Loads the current profile from `profiles`.
- Requires `profile.role === 'mci_user'`.
- Computes today’s local date and UTC day range.
- Fetches timeline events, inbound SMS, activity logs, planned activities, and today’s reflection.
- Builds a list of recall input moments.
- Calls `generateRecallAnswer()` for each unique moment.
- Returns the first answer plus all generated moments.

Response line:

```ts
return NextResponse.json({ ...answer, moments: answers })
```

## 2. Anthropic Recall Prompt

Prompt source:

`src/lib/anthropic.ts`

Function:

```ts
export async function generateRecallAnswer(input: RecallAnswerInput): Promise<RecallAnswer>
```

Prompt:

```ts
const prompt = `You write a short recall answer for Context, an app for older adults with MCI.

User name: ${input.displayName}
Confidence: ${confidenceLabel}
Evidence: ${input.evidenceText ?? 'None'}
Source phrase to show: ${input.sourceText}

Rules:
- Return JSON only: {"answer":"...","source":"..."}.
- Never use em dashes or en dashes.
- Use plain second-person language.
- Do not add facts that are not in the evidence.
- If confidence is Certain, write one declarative sentence.
- If confidence is Best guess, write only a question. Do not use a declarative sentence.
- Keep the answer under 18 words.
- Keep source under 18 words.
- Do not use percentages.`
```

For `guess` confidence, the Anthropic answer is overwritten locally:

```ts
if (input.confidence === 'guess') answer = buildRecallQuestion(input.evidenceText)
```

`buildRecallQuestion()`:

```ts
export function buildRecallQuestion(evidenceText?: string | null) {
  const detail = cleanContextContent(evidenceText ?? 'following your plan')
    .replace(/[?.!]+$/, '')
    .trim()
  if (/^(at|with|having|getting|making|taking|walking|driving|calling|resting|reading|watching|eating|going)\b/i.test(detail)) {
    return `Could you have been ${detail}?`
  }
  return `Could it have been ${detail}?`
}
```

For unknown confidence, no Anthropic call is made:

```ts
if (input.confidence === 'unknown') {
  return {
    confidence: 'unknown',
    confidenceLabel,
    answer: "I don't have a note for the last little while.",
    source: input.sourceText || 'Tell me, and I will remember it.',
    asksConfirmation: false,
  }
}
```

## 3. Supabase Queries Used By Recall

All queries below are from `src/app/api/reentry/route.ts`.

### Current Profile

```ts
const { data: profile } = await supabase
  .from('profiles')
  .select('*')
  .eq('user_id', user.id)
  .single()
```

Reads table: `profiles`

Columns: `*`

Filters:

- `user_id = user.id`

### Timeline Events

```ts
supabase
  .from('timeline_events')
  .select('*')
  .eq('household_id', profile.household_id)
  .gte('created_at', todayRange.start)
  .lt('created_at', todayRange.end)
  .order('created_at', { ascending: false })
  .limit(10)
```

Reads table: `timeline_events`

Columns: `*`

Filters:

- `household_id = profile.household_id`
- `created_at >= todayRange.start`
- `created_at < todayRange.end`

### Inbound SMS

```ts
supabase
  .from('sms_messages')
  .select('*')
  .eq('profile_id', profile.id)
  .eq('direction', 'inbound')
  .gte('created_at', todayRange.start)
  .lt('created_at', todayRange.end)
  .order('created_at', { ascending: false })
  .limit(5)
```

Reads table: `sms_messages`

Columns: `*`

Filters:

- `profile_id = profile.id`
- `direction = inbound`
- `created_at >= todayRange.start`
- `created_at < todayRange.end`

### Activity Logs

```ts
supabase
  .from('activity_logs')
  .select('*')
  .eq('household_id', profile.household_id)
  .gte('occurred_at', todayRange.start)
  .lt('occurred_at', todayRange.end)
  .order('occurred_at', { ascending: false })
  .limit(5)
```

Reads table: `activity_logs`

Columns: `*`

Filters:

- `household_id = profile.household_id`
- `occurred_at >= todayRange.start`
- `occurred_at < todayRange.end`

### Planned Activities

```ts
supabase
  .from('planned_activities')
  .select('*')
  .eq('household_id', profile.household_id)
  .eq('planned_for', todayKey)
  .order('created_at', { ascending: true })
```

Reads table: `planned_activities`

Columns: `*`

Filters:

- `household_id = profile.household_id`
- `planned_for = todayKey`

### Reflection

```ts
supabase
  .from('reflections')
  .select('*')
  .eq('user_id', profile.user_id)
  .eq('reflection_date', todayKey)
  .maybeSingle()
```

Reads table: `reflections`

Columns: `*`

Filters:

- `user_id = profile.user_id`
- `reflection_date = todayKey`

### Analytics Event

```ts
await trackEvent(supabase, {
  eventName: 'reentry_recall_requested',
  profile,
  userId: user.id,
  properties: { confidence: answer.confidence, moment_count: answers.length },
})
```

Writes to `analytics_events` through `trackEvent()`.

## 4. Moment Construction

The route builds `moments: RecallInput[]`.

### Explicit Timeline Events

Timeline events are filtered as:

```ts
const explicitEvents = timeline.filter(event =>
  event.confidence === 'high' &&
  (event.type === 'doing_now' || event.type === 'did' || event.type === 'sms_reply') &&
  !isRecallRequest(event.text),
)
```

The first two are added as `certain`:

```ts
for (const event of explicitEvents.slice(0, 2)) {
  moments.push({
    displayName: profile.display_name,
    timeZone: profile.timezone,
    confidence: 'certain',
    evidenceText: event.text,
    sourceText: `You told me at ${formatTime(event.created_at, profile.timezone)}.`,
  })
}
```

### Reflection

If `reflection?.ai_summary` exists:

```ts
moments.push({
  displayName: profile.display_name,
  timeZone: profile.timezone,
  confidence: 'certain',
  evidenceText: evidence || reflection.ai_summary,
  sourceText: 'According to your Reflection today.',
})
```

### Inbound SMS

The route picks the first inbound SMS that is not a recall request:

```ts
const inboundSms = (smsResult.data ?? []).find(message => message.body && !isRecallRequest(String(message.body)))
```

If found:

```ts
moments.push({
  displayName: profile.display_name,
  timeZone: profile.timezone,
  confidence: 'certain',
  evidenceText: String(inboundSms.body).trim().slice(0, 160),
  sourceText: `You texted Context at ${formatTime(inboundSms.created_at, profile.timezone)}.`,
})
```

### Activity Logs

The first three activity logs are added as `guess`:

```ts
for (const activity of activities.slice(0, 3)) {
  moments.push({
    displayName: profile.display_name,
    timeZone: profile.timezone,
    confidence: 'guess',
    evidenceText: recallPhrase(activity.note?.trim() || activity.label),
    sourceText: "I'm not certain. This was only marked done in Context.",
  })
}
```

### Nearby Timed Plan

A nearby timed plan is found only if it is planned, has `expected_time`, and is within 90 minutes of local time:

```ts
function getNearbyTimedPlan(plans: PlannedActivity[], timeZone?: string | null) {
  return plans
    .filter(item => item.status === 'planned' && item.expected_time)
    .map(item => ({ item, distance: minutesFromLocalTime(item.expected_time!, timeZone) }))
    .filter(entry => entry.distance <= 90)
    .sort((left, right) => left.distance - right.distance)[0]?.item ?? null
}
```

If found:

```ts
moments.push({
  displayName: profile.display_name,
  timeZone: profile.timezone,
  confidence: 'guess',
  evidenceText: recallPhrase(nearbyTimedPlan.note?.trim() || nearbyTimedPlan.label, 'getting ready for '),
  sourceText: `I'm not certain. This is only near your ${formatPlanClock(nearbyTimedPlan.expected_time!)} plan.`,
})
```

### Unknown Or Plan Context Fallback

The route always pushes one fallback:

```ts
moments.push(
  moments.length > 0
    ? unknownMoment(profile.display_name, profile.timezone)
    : planContextMoment(profile.display_name, profile.timezone, currentPlan),
)
```

Unknown moment:

```ts
function unknownMoment(displayName: string, timeZone?: string | null): RecallInput {
  return {
    displayName,
    timeZone,
    confidence: 'unknown',
    evidenceText: null,
    sourceText: 'Tell me, and I will remember it.',
  }
}
```

Plan context moment:

```ts
function planContextMoment(displayName: string, timeZone?: string | null, currentPlan?: PlannedActivity | null): RecallInput {
  const planText = currentPlan?.note?.trim() || currentPlan?.label
  const sourceText = planText
    ? `I can only see today's plan: ${planText}.`
    : "I can only see today's plan, not what happened."
  return {
    displayName,
    timeZone,
    confidence: 'unknown',
    evidenceText: null,
    sourceText,
  }
}
```

## 5. Response Shape Returned To Frontend

Type:

```ts
export interface RecallAnswer {
  confidence: 'certain' | 'guess' | 'unknown'
  confidenceLabel: 'Certain' | 'Best guess' | 'Not sure'
  answer: string
  source: string
  asksConfirmation: boolean
}
```

Actual route response:

```ts
{
  confidence,
  confidenceLabel,
  answer,
  source,
  asksConfirmation,
  moments: RecallAnswer[]
}
```

The route de-duplicates moments and caps them at 4:

```ts
const uniqueMoments = moments.filter((moment, index, list) =>
  index === list.findIndex(item =>
    item.confidence === moment.confidence &&
    item.evidenceText === moment.evidenceText &&
    item.sourceText === moment.sourceText,
  ),
).slice(0, 4)
```

Then:

```ts
const answers = await Promise.all(uniqueMoments.map(moment => generateRecallAnswer(moment)))
const answer = answers[0]
return NextResponse.json({ ...answer, moments: answers })
```

## 6. Frontend Recovery Card Rendering

File:

`src/app/mci-user/MCIUserClient.tsx`

### Recall State

```ts
type RecallAnswer = {
  confidence: 'certain' | 'guess' | 'unknown'
  confidenceLabel: 'Certain' | 'Best guess' | 'Not sure'
  answer: string
  source: string
  asksConfirmation: boolean
}
```

State:

```ts
const [recallOpen, setRecallOpen] = useState(false)
const [recallLoading, setRecallLoading] = useState(false)
const [recallAnswer, setRecallAnswer] = useState<RecallAnswer | null>(null)
const [recallMoments, setRecallMoments] = useState<RecallAnswer[]>([])
const [recallMomentIndex, setRecallMomentIndex] = useState(0)
const [recallResolved, setRecallResolved] = useState<'yes' | 'no' | null>(null)
const [recallCorrection, setRecallCorrection] = useState('')
const [recallSaving, setRecallSaving] = useState(false)
```

### Button

```tsx
<button
  type="button"
  onClick={openRecall}
  className="w-full min-h-[68px] rounded-[18px] bg-sage-600 px-5 text-xl font-semibold text-white shadow-card active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-sage-300/70 transition-all"
>
  What was I doing?
</button>
```

### Fetch Logic

```ts
async function openRecall() {
  setRecallOpen(true)
  setRecallLoading(true)
  setRecallAnswer(null)
  setRecallMoments([])
  setRecallMomentIndex(0)
  setRecallResolved(null)
  setRecallCorrection('')
  try {
    const response = await fetch('/api/reentry', { method: 'POST' })
    const result = await response.json()
    if (!response.ok) {
      const fallback = {
        confidence: 'unknown',
        confidenceLabel: 'Not sure',
        answer: "I don't have a note for the last little while.",
        source: 'Tell me, and I will remember it.',
        asksConfirmation: false,
      } satisfies RecallAnswer
      setRecallAnswer(fallback)
      setRecallMoments([fallback])
      return
    }
    const moments = Array.isArray(result.moments) && result.moments.length > 0
      ? result.moments as RecallAnswer[]
      : [result as RecallAnswer]
    setRecallMoments(moments)
    setRecallAnswer(moments[0])
  } catch {
    const fallback = {
      confidence: 'unknown',
      confidenceLabel: 'Not sure',
      answer: "I don't have a note for the last little while.",
      source: 'Tell me, and I will remember it.',
      asksConfirmation: false,
    } satisfies RecallAnswer
    setRecallAnswer(fallback)
    setRecallMoments([fallback])
  } finally {
    setRecallLoading(false)
  }
}
```

### See Another Moment

```ts
function showNextRecallMoment() {
  if (recallMoments.length <= 1) return
  const nextIndex = (recallMomentIndex + 1) % recallMoments.length
  setRecallMomentIndex(nextIndex)
  setRecallAnswer(recallMoments[nextIndex])
  setRecallResolved(null)
  setRecallCorrection('')
}
```

Rendered only when `recallMoments.length > 1`:

```tsx
{recallMoments.length > 1 && (
  <button
    type="button"
    onClick={showNextRecallMoment}
    className="mt-6 w-full min-h-11 text-base font-semibold text-sage-600 focus:outline-none focus:ring-2 focus:ring-sage-300 rounded-xl"
  >
    See another moment ›
  </button>
)}
```

### Render States

The recall sheet renders:

- Loading skeleton if `recallLoading`.
- “All caught up” card if `recallResolved === 'yes'`.
- Correction input if `recallResolved === 'no'`.
- Recall answer card if `recallAnswer`.

For unknown answers:

```tsx
{recallAnswer.confidence === 'unknown' ? (
  <>
    <input
      value={recallCorrection}
      onChange={event => setRecallCorrection(event.target.value)}
      placeholder="What are you doing right now?"
      ...
    />
    <button
      type="button"
      onClick={() => saveRecallCorrection(recallCorrection, 'doing_now')}
      disabled={recallSaving || !recallCorrection.trim()}
    >
      {recallSaving ? 'Saving...' : 'Tell Context'}
    </button>
  </>
) : (
  <>
    <p>
      {recallAnswer.confidence === 'guess' ? 'Does that sound right?' : 'Is that right?'}
    </p>
    <button onClick={() => setRecallResolved('yes')}>Yes</button>
    <button onClick={() => setRecallResolved('no')}>No</button>
  </>
)}
```

Corrections are saved to `/api/timeline-events`:

```ts
body: JSON.stringify({
  text: value,
  type,
  source: 'user-stated',
  confidence: 'high',
})
```

## 7. Related Supabase Schema

No dedicated `recovery_sessions` table was found.

### `planned_activities`

From `supabase-schema.sql`:

```sql
create table if not exists planned_activities (
  id                         uuid primary key default gen_random_uuid(),
  household_id               uuid not null references households(id) on delete cascade,
  created_by                 uuid not null references profiles(id) on delete cascade,
  assigned_to                uuid references profiles(id) on delete set null,
  category                   text not null,
  label                      text not null,
  note                       text,
  expected_period            text not null default 'anytime'
                             check (expected_period in ('morning', 'afternoon', 'evening', 'anytime')),
  expected_time              text,
  planned_for                date not null default current_date,
  status                     text not null default 'planned'
                             check (status in ('planned', 'confirmed', 'not_now', 'skipped', 'abandoned')),
  confirmed_activity_log_id  uuid references activity_logs(id) on delete set null,
  confirmed_at               timestamptz,
  source                     text not null default 'manual' check (source in ('manual', 'sms_ai')),
  created_at                 timestamptz default now(),
  updated_at                 timestamptz default now()
);
```

Note: the TypeScript `PlannedActivity` type includes `repeat_rule`, `series_id`, and `moved_from_id`, but the shown base `supabase-schema.sql` excerpt does not include those columns. They are present in separate task scheduling SQL files.

### `activity_logs`

```sql
create table if not exists activity_logs (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households(id) on delete cascade,
  logged_by     uuid not null references profiles(id) on delete cascade,
  category      text not null,
  label         text not null,
  note          text,
  occurred_at   timestamptz not null default now(),
  created_at    timestamptz default now()
);
```

### `sms_messages`

```sql
create table if not exists sms_messages (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid references households(id) on delete set null,
  profile_id    uuid references profiles(id) on delete set null,
  direction     text not null check (direction in ('inbound', 'outbound')),
  purpose       text not null,
  phone_e164    text not null,
  body          text not null,
  twilio_sid    text,
  reminder_log_id uuid,
  status        text not null default 'recorded',
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);
```

### `timeline_events`

From `supabase/timeline-events.sql`:

```sql
create table if not exists timeline_events (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households(id) on delete cascade,
  user_id       uuid references auth.users(id) on delete set null,
  profile_id    uuid references profiles(id) on delete set null,
  text          text not null,
  type          text not null check (type in ('plan', 'doing_now', 'did', 'completion', 'sms_reply')),
  source        text not null check (source in ('user-stated', 'sms', 'plan', 'system')),
  confidence    text not null check (confidence in ('high', 'low')),
  created_at    timestamptz not null default now()
);
```

### `reflections`

From `supabase/reflections.sql`:

```sql
create table if not exists reflections (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  household_id    uuid not null references households(id) on delete cascade,
  raw_input       text not null,
  ai_summary      text not null,
  nodes           jsonb not null default '{"activities":[],"people":[],"places":[],"feelings":[]}'::jsonb,
  source          text not null default 'app' check (source in ('app', 'sms')),
  reflection_date date not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint reflections_one_per_user_day unique (user_id, reflection_date)
);
```

### `context_cards`

```sql
create table if not exists context_cards (
  id               uuid primary key default gen_random_uuid(),
  household_id     uuid not null references households(id) on delete cascade,
  activity_log_id  uuid references activity_logs(id) on delete set null,
  type             text not null check (type in ('open', 'reentry')),
  title            text not null,
  body             text not null,
  generated_by     text not null default 'ai',
  is_active        boolean not null default true,
  created_at       timestamptz default now()
);
```

### `reminder_logs`

```sql
create table if not exists reminder_logs (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households(id) on delete cascade,
  profile_id    uuid not null references profiles(id) on delete cascade,
  type          text not null check (type in ('reentry', 'daily_summary')),
  sent_at       timestamptz not null default now(),
  twilio_sid    text,
  status        text not null default 'sent'
);
```

### `analytics_events`

```sql
create table if not exists analytics_events (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,
  profile_id    uuid references profiles(id) on delete set null,
  household_id  uuid references households(id) on delete set null,
  role          text,
  event_name    text not null,
  properties    jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);
```

Recall usage is tracked with:

```ts
eventName: 'reentry_recall_requested'
```
