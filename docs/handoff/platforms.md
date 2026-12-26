# Context: platform specification

iOS, Android, web. Same product, three different sets of what the operating system will
actually allow.

Read this alongside `build-spec.md`. Where a platform cannot deliver a behaviour the
spec requires, the answer is stated here, not improvised in the branch.

---

## 1. The premise that decides everything else

**Reminder delivery is the product.** For someone with MCI, a reminder that does not
arrive is worse than no app, because trust does not come back after it happens twice.

That single fact forces three conclusions:

1. **Native is load-bearing on iOS.** A PWA cannot guarantee a reminder arrives on
   iPhone. Web push works only when the person has installed to the home screen, and
   even then it is not dependable.
2. **SMS is the reliability backstop, not a nuisance to reduce.** It is the one channel
   that behaves identically on every platform, which is why it already sits in the
   design. The 4-hour cadence was the defect, not the channel.
3. **The web app must not promise reminders.** See section 6.

---

## 2. Capability matrix

| Capability | iOS | Android | Web |
|---|---|---|---|
| Push notifications | APNs, reliable | FCM, reliable | iOS: installed to home screen only, unreliable. Desktop: fine |
| Scheduled local reminder | Limited. Content fixed at schedule time | Full control, but see Doze | No |
| Time-critical interruption | Time Sensitive, needs justification. Critical Alerts need an Apple entitlement | Notification channel importance | No |
| Exact-time alarm | Limited | `SCHEDULE_EXACT_ALARM`, runtime permission, Android 12+ | No |
| Background sync | BGAppRefresh, opportunistic, not guaranteed | WorkManager, plus Doze and OEM killers | Service worker, unreliable on iOS |
| Read device calendar | EventKit | Calendar Provider | No, OAuth only |
| Google Calendar OAuth | Needed only for accounts not on the device | Same | Required |
| Geofencing | 20 regions, hard limit | 100 geofences | No |
| Background location | Always, provisional flow | Background permission, separate prompt | No |
| Speech recognition | SFSpeechRecognizer, on-device available | SpeechRecognizer or cloud | Web Speech API, poor on iOS |
| BLE, hardware button | Background with state restoration | Foreground service required | No |
| Haptics | UIFeedbackGenerator, fine control | VibrationEffect, coarse | No |
| Assistant | App Intents and Shortcuts, works well | App Actions, weak, Gemini limited | No |
| Send SMS | Server side only | Server side only | Server side only |
| Text size | Dynamic Type | Font scale | Browser zoom |

---

## 3. Notifications, per platform

### iOS
- Time Sensitive for medication and leave-now reminders. Everything else is default.
  A justification is required at review; write it against the MCI use case.
- Do not plan on Critical Alerts. The entitlement is rarely granted.
- Focus modes will silence you. The person must be told this exists and shown how to
  allow Context, during onboarding, once, in plain words.
- Notification content is fixed when scheduled. Anything whose text depends on current
  state must be delivered by push from the server, not scheduled locally.

### Android
- One channel per kind: reminders, medication, care partner nudges, evening preview.
  Named in the person's language, since the OS shows these names in settings.
- Exact alarms need `SCHEDULE_EXACT_ALARM` at runtime on 12+. Request it only for
  medication and leave-now, and explain why in the prompt.
- **Doze and OEM battery optimization are the real threat.** Samsung, Xiaomi, Oppo and
  Huawei kill background work aggressively. Detect it and ask the person once to exempt
  Context, with a screenshot-level instruction, because the OS dialog is not clear.
- WorkManager for sync. Never rely on it for a timed reminder.

### Web
- No scheduled reminders. Push only for an actively used session, and treat it as best
  effort everywhere.

### Everywhere
- One reminder per moment, across all channels, enforced server side rather than per
  client. Two devices must not both fire.
- Quiet hours enforced server side for the same reason.

---

## 4. Calendars, and the shortcut worth taking

**Native apps can read the device calendar directly.** EventKit on iOS, Calendar
Provider on Android. A Google account already synced to the phone appears there.

This means the native apps can show calendar events **without Google OAuth verification
or the CASA security assessment**, which is the process currently gating you. It removes
a dependency from the critical path.

Trade-offs, stated honestly:

- The device calendar is a mirror. If sync is off on the phone, Context sees stale data.
  Show the last sync time.
- You get less structured data than the Google API provides, notably around recurrence
  edge cases and attendee status.
- It does not cover a calendar the person has not added to their phone.

**Recommendation.** Native reads the device calendar first and offers OAuth as the
fallback for accounts not on the device. Web keeps OAuth. The read-only rule and the
never-write-back rule are unchanged by any of this.

When Google write scope arrives, writing still goes through the API, not the device
calendar, so that Context-created events are identifiable as such.

---

## 5. Constraints that change the design, not just the code

**Geofencing is capped at 20 on iOS.** The arrival places list cannot be unlimited.
Design to 20: the person picks their places, Context says how many are active, and if
they add a 21st it asks which one to retire. Do not silently drop one. Android's 100 is
not a reason to let the iOS list grow.

**Background location has a real battery and privacy cost.** The permission screen
already states it. On iOS the Always prompt should come after the person has set up
their first arrival card, never at launch, so the request has visible purpose.

**Haptics differ in fidelity.** The receipt haptic, the one proving a capture landed, is
the only confirmation the hardware button has. On iOS use two distinct sharpness levels.
On Android use duration and pattern instead, since sharpness does not read. Test both
against the actual second haptic, not in isolation.

**Assistant parity is a promise you cannot keep evenly.** Siri via App Intents works.
The Android side is weaker. The Siri and Gemini board should show Gemini as not set up
by default rather than implying equivalence, which it already does. Keep it that way.

**Speech.** Prefer on-device where available, both for latency and because the audio is
the person's own words. Validate against the participants' actual voices before any
voice test runs, on each platform separately. Recognition quality on older and accented
voices differs between the two engines and that difference will masquerade as a design
finding.

---

## 6. The web app: what it is, and what it must say

Web is for using Context at a desk, and for the care partner. It is not the place anyone
should rely on to be reminded.

**Web does:** capture, Today, marking done, calendar views, notes and journal, the
evening preview when open, care partner view, settings, export.

**Web does not:** browser reminders, medication alerts, arrival cards, the hardware
button, dependable offline, background sync, assistant integration. A web action may
schedule a server-side SMS follow-up. SMS is platform-independent and remains the
reliability backstop; the browser itself must not promise delivery.

**Web must say so.** Once, plainly, where the person will see it:

> Context on the web will not remind you. Install the app on your phone for reminders,
> or turn on text messages.

Not a banner they dismiss and forget. A line in the settings and a line the first time
they use web, since a person who believes web will remind them has been failed silently,
which is the failure mode this product exists to prevent.

**Care partner on web is fine.** Their job is looking and adding, not being reminded.

---

## 7. Shared versus per-platform

**Shared, server side.** Object model, dedup and linking, reminder scheduling decisions,
quiet hours, one-reminder-per-moment enforcement, ranking, parsing, transcription,
nudge caps, SMS. Put the logic where it can be fixed once.

**Per platform.** Notification delivery and permissions, calendar reading, geofencing,
speech capture, BLE, haptics, assistant integration, text size handling.

The division matters because the constraint most likely to be broken, the invariant
contract in `build-spec.md` section 16, lives in the ranking layer. Keep that server
side and both apps inherit it. Duplicate it per platform and they will diverge.

---

## 8. Accessibility, per platform

**Context's own text size setting multiplies the OS setting, it does not replace or
fight it.** A person who has already set large text system-wide must not get small text
in Context, nor unreadably large.

- iOS: support Dynamic Type, then apply the Context multiplier.
- Android: respect font scale, then apply the multiplier.
- Both: test at the largest supported size. The two-column ActionPair is where layouts
  break first. It may wrap to stacked buttons at the largest sizes, and that is
  acceptable, but primary must stay first.

VoiceOver and TalkBack: every source chip is already text, so it reads correctly. Verify
that the confirmation sentence reads as one sentence, not as fragments around the
underlined phrases.

---

## 9. Build order

1. **iOS and Android native, in parallel, sharing the server.** Reminders are the
   product and only native delivers them.
2. **Web after**, scoped as section 6 and honest about it.
3. **Do not ship reminders on web** to keep feature parity on a slide. It would be the
   one part of this product that quietly does not work.
