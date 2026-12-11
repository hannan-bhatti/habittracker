# Spec: Habit model overhaul, honest streaks and a consented AI coach

- **Date:** 2026-12-11
- **Status:** Ready to build (decisions settled in a grilling session, 2026-12-11)
- **Supersedes:** `AI_COACH_IMPLEMENTATION_PLAN.md` (the coach plan is folded into this spec)
- **Delivery:** one change set, with unit tests, verified before the APK is rebuilt

## Problem Statement

I use Habit Tracker every day, and the numbers it shows me aren't true.

- Loading the starter templates gives me check-ins I never did and prior streaks of 5 to 21 days.
- My prior streak gets added to my current streak forever, so breaking a streak and checking in once still shows 22 days.
- My best streak only ever goes up, even from an accidental tap I immediately undid.
- I can tick days in the future, and any day in the past, so votes for my identities prove nothing.
- A habit I do 5 days a week loses its streak on its rest days, and its completion rate divides by 7.
- Adding new habits today can wipe my overall streak, because past days are judged against habits that didn't exist yet.
- Reminders fire every day, including rest days and days I've already done the habit, so I've learned to ignore them.
- "5 Daily Prayers" is one checkbox, so praying 4 of 5 looks the same as praying none.
- "Drink 8 glasses of water" is yes/no, so I can't log progress through the day.
- Deleting a habit throws away its history and the votes it cast.
- Being ill for two days destroys streaks I built over months.
- The AI coach sends my journals and prayer habits to an anonymous free API without asking, shows raw markdown symbols, sends my message twice, and calls itself "Antigravity".
- Six tabs sit in a scrolling bar at the top, so half of them are off-screen on my phone.

The app is for me first. Nothing in this work should block a later Play Store release.

## Solution

The habit model becomes honest and schedule-aware:

- Each habit runs on **chosen days of the week**. Streaks, percentages and reminders only count those days.
- Each habit has a **daily goal**: a single check, a count (8 glasses), or named steps (Fajr, Dhuhr, Asr, Maghrib, Isha). A day counts when the goal is met.
- **Streaks** count consecutive scheduled days where the goal was met. Rest days, days before the habit existed, and frozen days are skipped. The prior streak carries forward only until the first missed scheduled day.
- The **overall streak** counts days where every habit scheduled that day, and existing by then, met its goal.
- **Logging rules:** today and the previous 7 days are editable. Future days are locked. Older days are read-only.
- **Streak freezes:** up to 2 sick days per calendar month. A frozen day neither counts nor breaks any streak.
- **Archive** replaces delete as the everyday action. History and votes are kept, and permanent delete is still available for archived habits.
- **Templates** add clean habits with no history.
- **Reminders** fire only on scheduled days and are skipped once the habit's goal is met for that day.
- **AI coach:** cloud replies run on Groq with my own key, after a one-time consent screen that says exactly what is sent. With no key, or when Groq fails, the offline coach answers and its replies are labelled as offline.
- **Navigation** moves to a bottom bar with 4 tabs: Today, Progress, Identity, Coach.

## User Stories

### Scheduling
1. As a user, I want to choose which days of the week each habit runs, so that planned rest days don't count as misses.
2. As a user, I want quick presets (Every day, Weekdays, Weekends, Custom), so that setting a schedule takes one tap for common cases.
3. As a user with existing habits, I want them converted from their weekly target automatically (7 to every day, 6 to Mon–Sat, 5 to Mon–Fri, 4 to Mon/Tue/Thu/Fri, 3 to Mon/Wed/Fri, 2 to Tue/Thu, 1 to Mon), so that I don't have to redo my setup.
4. As a user, I want to change a habit's days later in its edit screen, so that the converted schedule can match my real week.
5. As a user, I want non-scheduled days shown as visibly "rest" in the week grid, so that I can tell a rest day from a missed day.
6. As a user, I want the weekly target shown as "x of y scheduled days", so that the numbers match my plan.

### Daily goals (check, count, steps)
7. As a user, I want a habit to be a simple check by default, so that most habits stay one tap.
8. As a user, I want a count goal with a unit (e.g. 8 glasses), so that I can log progress through the day.
9. As a user, I want to increase and decrease a count from the habit row, so that logging a glass of water is one tap.
10. As a user, I want a habit made of named steps, so that I can track each of the 5 daily prayers inside one Prayers habit.
11. As a user, I want to tick each step on its own, so that partial days show up as 3/5 instead of nothing.
12. As a user, I want a day to count as done only when the goal is met (all steps, or the full count), so that votes stay honest.
13. As a user, I want partial progress shown as a fill or fraction in the grid, so that I can see how close I got.
14. As a user with an existing "5 Daily Prayers" habit, I want it to stay a check habit after migration, so that nothing changes until I choose to convert it to steps.
15. As a user, I want the Prayers template to use the 5 named steps, so that new setups track each prayer.

### Streaks and stats
16. As a user, I want a habit's streak to count consecutive scheduled days where the goal was met, so that it reflects what I actually did.
17. As a user, I want today's not-yet-done habit not to break my streak until the day is over, so that I'm not penalised in the morning.
18. As a user, I want my prior streak (from before the app) to count only until my first missed scheduled day, so that it isn't added forever.
19. As a user, I want my best streak to be the longest run I actually achieved (or my stated prior best), recomputed from history, so that a mistaken tap can't inflate it.
20. As a user, I want the overall streak to count days where every habit scheduled that day met its goal, so that it means a complete day.
21. As a user, I want days with no habits scheduled to be skipped by the overall streak, so that they neither extend nor break it.
22. As a user, I want habits that didn't exist yet on a past day to be ignored for that day, so that adding habits never damages my past.
23. As a user, I want completion percentages to divide by scheduled days only, so that a 5-day habit done 5 times reads 100%.
24. As a user, I want the heatmap to colour each day by goals met out of habits scheduled that day, so that it matches the rest of the app.
25. As a user, I want identity votes counted as one vote per day a habit's goal is met, so that votes mean real evidence.

### Logging rules
26. As a user, I want to tick today and the previous 7 days, so that I can catch up if I forget to log.
27. As a user, I want future days locked, so that I can't log something I haven't done.
28. As a user, I want days older than 7 days visible but read-only, so that my history can't be quietly rewritten.
29. As a user, I want a short explanation when I tap a locked day, so that I know why nothing happened.

### Streak freezes
30. As a user, I want to mark a day as a sick day (freeze), so that illness or travel doesn't destroy my streaks.
31. As a user, I want at most 2 freezes per calendar month, so that streaks still mean something.
32. As a user, I want to freeze today or any day in the 7-day editable window, so that I can freeze after the fact.
33. As a user, I want a frozen day to be neutral for every habit and the overall streak, and excluded from percentages, so that it neither helps nor hurts.
34. As a user, I want to see how many freezes I have left this month, so that I can plan.
35. As a user, I want to undo a freeze inside the editable window, so that a mistaken freeze can be removed.
36. As a user, I want frozen days marked distinctly in the week grid and heatmap, so that my history stays readable.

### Archive
37. As a user, I want to archive a habit instead of deleting it, so that its history and votes are kept.
38. As a user, I want archived habits hidden from Today, reminders, percentages and the overall streak from the archive date on, so that a retired habit stops affecting my day.
39. As a user, I want archived habits' past check-ins to keep counting in identity votes, the heatmap and badges, so that my history is intact.
40. As a user, I want a list of archived habits where I can restore one or delete it permanently (with confirmation), so that archive is reversible.
41. As a user, I want habits stacked on an archived anchor to show the anchor as archived, so that the stack doesn't silently break.

### Templates and reset
42. As a new user, I want templates to add habits with times, days, goals and identities but no check-ins and no prior streak, so that I start from zero honestly.

### Reminders
43. As a user, I want habit reminders only on that habit's scheduled days, so that rest days are quiet.
44. As a user, I want today's reminders for a habit skipped once its goal is met, so that I'm not nagged about something done.
45. As a user, I want reminders to come back if I untick a habit for today before its reminder time, so that the skip follows my actual state.
46. As a user, I want my existing lead-time and exact-time reminder settings kept, so that nothing I configured is lost.
47. As a user, I want to be asked for notification permission when I turn reminders on, with a sentence explaining why, so that the request makes sense.
48. As a user, I want reminders not to be rebuilt on every tap, so that the app stays fast and the alarm list doesn't churn.

### AI coach
49. As a user, I want a one-time consent screen before any cloud AI use that lists exactly what is sent (habit names, times, locations, identities, streaks, my last 3 journal entries, the last 6 chat messages) and to whom (Groq), so that I decide knowingly.
50. As a user, I want to decline consent and still use the offline coach, so that the coach works without sharing data.
51. As a user, I want to withdraw consent in coach settings, so that I can stop sharing at any time.
52. As a user, I want to paste my own Groq API key in coach settings, so that cloud replies run on my account.
53. As a user, I want the key kept only on my device, never bundled in the app and never in data backups, so that it can't leak.
54. As a user, I want offline replies clearly labelled ("Offline coach: add a Groq key for AI replies", or "Groq unavailable, offline coach replied"), so that I know what answered me.
55. As a user, I want my message sent once, so that the AI gets a clean conversation.
56. As a user, I want coach replies rendered as formatted text (headings, bold, lists, quotes), so that I don't see raw `###` and `**`.
57. As a user, I want the coach to call itself the Habit Coach, so that no internal tool names leak into the app.
58. As a user, I want suggested habits checked before I add them (valid category, valid time, an anchor habit that actually exists and isn't archived), so that one-tap add never creates a broken habit.
59. As a user, I want suggested habits to arrive with a schedule and goal in the new model, so that they behave like any other habit.
60. As a user, I want the offline coach to recognise an identity only by its full statement or when I tap "Ask coach" on that identity, so that unrelated questions don't trigger identity advice.

### Navigation and app shell
61. As a phone user, I want a bottom tab bar with Today, Progress, Identity and Coach, so that every section is one thumb-tap away.
62. As a user, I want Progress to hold the heatmap, weekly chart and badges, so that history lives in one place.
63. As a user, I want Identity to hold the identity hub and my habit stacks, so that identity and stacking advice sit together.
64. As a user, I want "Ask coach" on an identity to open the Coach tab with the question sent, so that the flow is direct.
65. As a user, I want the bottom bar to respect the phone's safe area, so that it isn't hidden behind gesture bars.
66. As a user, I want the app to finish loading my saved data before I can tap anything, so that an early tap is never lost or overwritten.
67. As a user, I want one tap to give exactly one chime, one haptic and one confetti burst, so that feedback feels right.

### Data safety
68. As a user, I want my data migrated automatically on first launch after the update, keeping a copy of the old data, so that nothing is lost if migration goes wrong.
69. As a user, I want backups to include schedules, goals, freezes and archived habits, so that a restore brings everything back.
70. As a user, I want to import my older backups and have them migrated the same way, so that old files still work.

## Implementation Decisions

### Module structure
- Domain logic moves out of the App component into a **pure habit domain module** with no React or Capacitor imports. It owns: schedules, daily goal evaluation, streaks (per habit and overall), percentages, identity votes, the editable-window rules, freezes, archive filtering, migration and backup parsing. Every function takes `todayKey` (and other time inputs) as arguments, as the current streak utilities already do.
- A **pure reminder planner** turns (habits, notification settings, today's progress, freezes, now) into a list of notification requests. A thin adapter is the only code that talks to the local notifications plugin.
- **Coach** logic splits into a pure request builder (system prompt, context, messages), a pure response sanitiser (extract and validate the suggested habit), the offline coach, and a thin transport that calls Groq.
- The App component keeps state and wiring only. Side effects (haptics, sound, confetti, toast, pop animation) fire in the event handler after the next state is computed, never inside a state updater.

### Schema (type shapes encode the decision)

```ts
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // JS getDay(): 0 = Sunday

type DailyGoal =
  | { kind: 'check' }                                   // done when ticked
  | { kind: 'count'; target: number; unit: string }     // done when count >= target
  | { kind: 'steps'; steps: { id: string; label: string }[] }; // done when every step ticked

interface DayEntry {
  count?: number;      // check: 1, count: 0..n
  stepIds?: string[];  // steps: ids ticked that day
}

interface Habit {
  id: string;
  name: string;
  category: string;
  identity?: string;
  days: Weekday[];               // replaces targetPerWeek (weekly target = days.length)
  goal: DailyGoal;
  entries: Record<string, DayEntry>; // replaces completedDates, keyed YYYY-MM-DD
  priorStreak: number;
  priorBestStreak: number;       // replaces bestStreakRecord; user-stated floor only
  note: string;
  time: string;
  location: string;
  stackedOnHabitId?: string;
  createdAt: string;             // start date = local date of createdAt
  archivedAt?: string;           // set when archived; absent when active
}

// App-level, alongside habits:
type Freezes = string[];         // YYYY-MM-DD dates frozen for all habits
```

- "Goal met on a day" is derived from `goal` and `entries[day]`. Nothing stores a separate done flag.
- A habit is **active on a day** when the day is on or after its start date, before its archive date (if any), and in its `days`.
- Best streak is **computed**: the maximum of `priorBestStreak`, the prior-streak-plus-run if still valid, and the longest historical run. Toggling a day never writes it.

### Rules
- **Per-habit streak:** walk back from today over the habit's active days, skipping frozen days. Today counts if met; if today is not yet met, start from the previous active day. Stop at the first active, unfrozen day whose goal wasn't met.
- **Prior streak:** added to the current streak only if no active, unfrozen day from the start date to yesterday was missed.
- **Overall streak:** a day is successful when at least one habit is active that day and every active habit met its goal. Days with no active habits and frozen days are skipped. Today, if not yet successful, doesn't break the streak.
- **Percentages:** numerator is active days met; denominator is active days elapsed (today included), excluding frozen days. The weekly view uses the same rule.
- **Identity votes:** one vote per habit per day its goal was met, archived habits included.
- **Editable window:** today and the 7 days before it. The domain function that updates an entry refuses dates outside the window, so the UI can't bypass the rule. Future dates are always refused.
- **Freezes:** at most 2 per calendar month, only on dates inside the editable window, and removable inside the window.
- **Migration:**
  - `targetPerWeek` maps to days as listed in story 3.
  - `completedDates` true becomes a check-goal entry with count 1.
  - Every existing habit gets a check goal.
  - `bestStreakRecord` becomes `priorBestStreak = priorStreak`, which drops values inflated by the old ratchet bug.
- **Storage:** move to a new storage version with a one-time migration from the current keys. Old keys are left untouched as a fallback copy and aren't deleted in this change.
- **Backups:** bump the backup format version. It includes freezes and archived habits; import accepts the old version and runs the same migration. The Groq key, coach settings and chat history are never in backups.

### Reminders
- Use a **rolling window of one-shot notifications** for the next 14 days, not repeating daily alarms. Only active days are scheduled. Today's occurrences are left out once the goal is met.
- Replan on launch, on resume, and when anything reminder-relevant changes: a habit's time, days, goal or archive state; notification settings; today's met/unmet state of a habit; or a freeze. Replan only when the planned set actually differs from the scheduled set.
- The morning and evening reminders stay daily.
- Notification IDs must be unique within a plan; the planner checks for collisions.
- Notification permission is requested from the notification settings flow with an explanation, not at app launch.
- Known limit: if the app isn't opened for 14 days, habit reminders stop until the next launch. That's acceptable for now.

### AI coach
- Providers are reduced to **Groq** and **Offline**. Pollinations, OpenRouter and the build-time environment key are removed.
- Existing settings migrate: `auto-free` and `openrouter` become Groq, still subject to consent and key.
- Consent is stored with a timestamp and a version number. A change to what gets sent bumps the version and asks again. Withdrawing consent switches to Offline.
- The key lives in device preferences only and is excluded from Android auto-backup via backup rules.
- Every assistant message records its source: `cloud` or `offline`, with a reason of `no-key`, `no-consent` or `error`. The UI shows the label for offline replies.
- The user's message is included in the request exactly once.
- The persona is renamed to "Habit Coach".
- **Markdown:** a small renderer for headings, bold, italic, bullet and numbered lists, and blockquotes. It never injects raw HTML.
- **Suggestions:**
  - The category must be one of the known categories.
  - The time must be valid HH:mm.
  - The name is trimmed and capped in length.
  - An anchor that doesn't exist or is archived is dropped.
  - Schedule and goal default to Mon–Fri with a check goal unless the suggestion says otherwise.
  - The coach prompt's JSON format is updated to the new model.
- The offline coach matches an identity only on its full statement (case-insensitive) or when the request came from that identity's "Ask coach" button.

### Navigation and shell
- Bottom tab bar with Today, Progress, Identity and Coach, plus safe-area padding.
- The floating coach button and the slide-over drawer are removed, because Coach is a tab.
- The native splash stays up until storage has loaded, then hides. No interaction happens before that.

### Housekeeping
- The committed APK is untracked and `*.apk` is added to `.gitignore`.
- The Android version is bumped (versionCode 2, versionName 1.1.0).
- `AI_COACH_IMPLEMENTATION_PLAN.md` is deleted once this spec is built.

## Testing Decisions

- **Framework:** Vitest, added as a dev dependency with an `npm test` script. There's no prior art in the codebase, so these are the first tests.
- **What a good test looks like:** call the domain module, the reminder planner or the coach sanitiser with plain data and a fixed `todayKey` or `now`, and assert on the output. Don't mock React or Capacitor, and don't assert on internal helpers.
- **Seams:**
  1. **Habit domain module:** most of the tests live here.
  2. **Reminder planner:** a pure function, tested without the plugin.
  3. **Coach request builder and response sanitiser:** pure, tested without the network.
- **Domain cases:**
  - Streaks across rest days, frozen days and days before the habit was created.
  - Today pending versus met.
  - Prior streak kept, then dropped after a miss.
  - Best streak not inflated by a toggle on and off.
  - Overall streak when a habit is added today.
  - Days with no active habits.
  - Count and steps goals (partial versus met).
  - Archive boundaries.
  - Editable window edges (today, today−7, today−8, tomorrow).
  - The freeze limit per month, including the month boundary.
  - Migration of every `targetPerWeek` value and of a real v7 backup.
  - Date keys across month end, year end and a DST change.
- **Planner cases:**
  - No reminders on rest days, frozen days or archived habits.
  - Today skipped when met and restored when unmet.
  - Lead and exact timing, including wrap past midnight.
  - The 14-day window.
  - Unique IDs.
- **Coach cases:**
  - The user message appears once.
  - Invalid category, time or anchor is rejected or dropped.
  - Missing key or no consent routes to offline with the right reason.
  - Identity matching only on the full statement.
- **Release check:** `npm run lint`, `npm run build` and `npm test` all pass before the APK is rebuilt.

## Out of Scope

- Cloud sync, accounts and multi-device use.
- Play Store release work: privacy policy, store listing, onboarding, crash reporting.
- Per-step reminders (e.g. one per prayer) and prayer-time calculation by location.
- A "Mark done" action on notifications.
- Home-screen widgets.
- OpenRouter, Pollinations and any other provider besides Groq.
- iOS.
- Further splitting of the large habit edit modal beyond what the new schedule and goal fields need.

## Further Notes

- These decisions came from the grilling session on 2026-12-11. The answers were:
  - **Audience:** me first, store later.
  - **Schedule:** days of the week.
  - **Logging:** past 7 days, no future.
  - **Coach:** cloud with a consent screen, sending everything including journals, via Groq with my own key, falling back to a labelled offline coach.
  - **Migration:** map the weekly target to days.
  - **Prior streak:** counts until the first miss.
  - **Overall streak:** all scheduled habits done.
  - **Reminders:** skip if done, and no reminders on rest days.
  - **Templates:** clean, no history.
  - **Navigation:** bottom bar with 4 tabs.
  - **Prayers:** 5 ticks in one habit.
  - **Extras:** archive, counted habits, and 2 freezes a month.
  - **Counts and steps:** one shared goal mechanism.
  - **Delivery:** all at once, with tests.
- Two decisions follow from the answers rather than being asked directly:
  - The floating coach button and drawer are removed, since Coach becomes a tab.
  - Notification permission moves from launch to the settings flow.
- The 4/3/2/1 weekly-target mappings weren't discussed. They're a reasonable default and easy to change per habit.
- The 14-day reminder window is a trade-off: repeating weekly alarms can't skip a single day once it's done.
