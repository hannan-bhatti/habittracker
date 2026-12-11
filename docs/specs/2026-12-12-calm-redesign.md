# Spec: Calm redesign and a card-based Today screen

- **Date:** 2026-12-12
- **Status:** Ready to build (decisions settled in a grilling session, 2026-12-12)
- **Builds on:** `2026-12-11-habit-model-overhaul.md` (schedules, goals, freezes, archive, coach, 4 tabs). No data or rule in that spec changes here.
- **Delivery:** one change set, straight into code (no mockup round), verified in the browser and with the existing test suite before the APK is rebuilt

## Problem Statement

The app now tells the truth, but it doesn't feel good to open.

- The Today tab is a week table. On my phone the day cells are tiny, the habit names get squeezed, and logging Prayers or Water means a sheet for every tap.
- Above the habits there are 4 stat cards, a reflection box, a freeze card, category chips and a search box. I scroll past all of it every morning to reach the thing I came for.
- Teal-to-sky gradients are on almost every surface, so nothing stands out and the app feels busy.
- Confetti and a "+1 Vote" pop fire on every tick. That's fun once and noisy by the tenth prayer.
- The header has 5 icon buttons (sound, backup, reminders, theme, new habit), and I can't tell them apart at a glance.
- Adding a habit is a 3-step wizard that won't let me continue without an identity statement and a location, even for something as small as "drink water".
- Dark mode is a manual toggle that ignores my phone's setting.
- The fonts load from Google Fonts, so the APK shows fallback fonts when I'm offline.
- The app icon and splash still use the old gradient look.

## Solution

A calm, focused, minimal look with one flat teal accent, and a Today screen built from big habit cards for the selected day.

- **Mood:** quiet, spacious and restful, with one obvious next action. No gimmicks: the satisfaction comes from a clean, fast check-off.
- **Colour:** teal as the only accent, flat with no gradients. Slightly warm off-white neutrals in light mode, deep ink in dark mode.
- **Type:** Fraunces (a soft serif) for screen titles and identity statements, Plus Jakarta Sans for everything else. Both fonts are bundled with the app.
- **Theme:** follows the phone's light or dark setting by default, with an override in Settings. Both themes are designed with equal care.
- **Today:** a quiet progress header, the week strip, then one card per habit for the selected day, sorted by time, with finished habits dropping into a "Done" section. Counts and prayer steps are logged right on the card.
- **Feedback:** a smooth tick, a light vibration and an optional soft chime. A small moment plays only when the whole day is done.
- **Structure:** the header keeps only "+" and a settings gear. One Settings screen holds reminders, theme, sound, backup and archived habits.
- **Add habit:** one scrolling sheet where only the name is required.
- **Progress:** a week summary, then the year heatmap, then the weekly chart, then a small row of milestones.
- **Identity and Coach:** new look only, same layout.
- **Brand:** a new flat app icon and splash screen in the same style.

## User Stories

### Opening the app
1. As the user, I want the app to match my phone's light or dark setting, so it never flashes white at night.
2. As the user, I want to override the theme in Settings (System, Light, Dark), so I can choose regardless of the phone.
3. As the user, I want the fonts to look right offline, so the app looks the same on a plane as at home.
4. As the user, I want the splash and icon to match the app, so it feels like one product.

### Today
5. As the user, I want the top of Today to show the date, a thin progress ring with "3 of 6 done" and my overall streak, so I can see where I stand in one glance.
6. As the user, I want the week strip below that, so I can still move to the last 7 days to fix a missed tick.
7. As the user, I want each habit as a large card for the selected day, so it's easy to tap with one thumb.
8. As the user, I want each card to show the habit name, its time and place, this week's 7 dots and its streak, so the cue and my momentum are always visible.
9. As the user, I want the 7 dots to distinguish done, missed, rest day, sick day and not yet, so the week reads without numbers.
10. As the user, I want a small coloured dot for the habit's category, so I can tell habits apart without filter chips.
11. As the user, I want cards sorted by their time, so the next habit is always near the top.
12. As the user, I want finished habits to slide into a "Done" section at the bottom, so what's left is what I see.
13. As the user, I want a tick button on check habits, so one tap marks it done and another tap undoes it.
14. As the user, I want Prayers to show 5 named chips (Fajr, Dhuhr, Asr, Maghrib, Isha) on the card, so I tick each prayer with one tap.
15. As the user, I want count habits to show "3/8 glasses" with a "+1" button on the card, so I can log water without opening anything.
16. As the user, I want a way to reduce a count or fix a mistake, so the sheet is still there for corrections.
17. As the user, I want rest days and locked days to look clearly different from open ones, so I don't try to tap them.
18. As the user, I want a day I've frozen to show as a sick day across the screen, so I know my streaks are safe.
19. As the user, I want a quiet empty state when no habits are scheduled for the day, so a rest day feels intentional.
20. As the user, I want a starter option when I have no habits at all, so a fresh install isn't a blank screen.
21. As the user, I want the reflection box and the sick-day control below the habits, so they're there when I want them and out of the way when I don't.

### Habit detail
22. As the user, I want to tap a card (outside the tick area) to open a detail sheet, so editing doesn't clutter the cards.
23. As the user, I want the detail sheet to show my identity statement, current and best streak, a month heatmap, the cue and the habit it's stacked on, so I can see one habit's whole story.
24. As the user, I want Edit and Archive in the detail sheet, so every habit action lives in one place.

### Feedback
25. As the user, I want a smooth tick animation and a light vibration when I finish a habit, so it feels satisfying without noise.
26. As the user, I want an optional soft chime that I can turn off in Settings, so sound is my choice.
27. As the user, I want a small, calm moment when every habit for the day is done, so finishing the day feels different from finishing one habit.
28. As the user, I want no confetti and no "+1 Vote" pop on single ticks, so tapping through five prayers stays calm.
29. As the user, I want animations to respect the phone's reduce-motion setting.

### Header and Settings
30. As the user, I want the header to hold only "+" and a settings gear, so I know what each button does.
31. As the user, I want one Settings screen with reminders, theme, sound, backup and archived habits, so all setup lives in one place.
32. As the user, I want an "All habits" list in Settings with search, so I can find any habit, including ones not scheduled today.
33. As the user, I want archived habits listed in Settings with restore and permanent delete, so the Today screen stays clean.

### Adding and editing a habit
34. As the user, I want adding a habit to be one scrolling sheet, so I don't step through a wizard.
35. As the user, I want only the name to be required, so I can add "drink water" in seconds.
36. As the user, I want the days and the goal near the top of the sheet, so the essentials come first.
37. As the user, I want time, place, identity and stacking further down as optional fields, so I'm still nudged to add a cue without being blocked.
38. As the user, I want editing to use the same sheet, so there's one form to learn.

### Progress, Identity, Coach
39. As the user, I want Progress to open with a calm week summary (done this week, overall streak, best habit), so the numbers that left Today still have a home.
40. As the user, I want the year heatmap next and the weekly chart after it, both restyled to the flat palette.
41. As the user, I want milestones as a small row at the bottom of Progress instead of big locked badge cards.
42. As the user, I want Identity and Coach restyled to match, keeping how they work today.

## Design System

### Colour
- **Accent:** one teal, used flat for primary buttons, done states, the progress ring and the active tab. No gradients anywhere in the app.
- **Light:** warm off-white background, white cards, warm grey text and borders.
- **Dark:** deep ink background (not pure black), slightly lifted ink cards, soft off-white text. In dark mode the teal is lightened so it keeps contrast.
- **Status colours:** sick day uses a soft blue, a destructive action uses a muted rose, and a warning uses amber. Each appears only where it means something.
- **Category dots:** six muted, distinct hues, readable on both backgrounds and never used as large fills.
- All tokens live in the Tailwind v4 `@theme` block as CSS variables with light and dark values. Components use the tokens, not raw `slate-*`/`teal-*` classes.
- Text and controls meet WCAG AA contrast in both themes.

### Type
- **Fraunces:** screen titles, the date on Today, and identity statements.
- **Plus Jakarta Sans:** everything else.
- Both fonts are self-hosted as variable WOFF2 files under `src/assets/fonts` (or `public/fonts`), loaded with `@font-face` and `font-display: swap`. The Google Fonts links are removed from `index.html`.
- A small, fixed type scale (about 5 sizes) replaces the current mix of `text-[9px]` to `text-[11px]` one-offs. Nothing that needs to be read goes below 12px.

### Shape and space
- Cards have a generous radius, a hairline border and no heavy shadows. There's more space between cards than today.
- Every tap target is at least 44×44px.
- Safe areas are respected at the top and bottom.

### Motion
- Short, eased transitions (about 150–250ms) for ticks, cards moving into "Done", and sheets.
- The day-complete moment is a gentle animation on the progress ring with a soft haptic, not confetti.
- `prefers-reduced-motion` turns movement into simple fades.
- `canvas-confetti` is removed from the bundle.

### Icons
- lucide-react stays, at one stroke width and a small set of sizes.

## Screens

### Today
1. **Header:** the app name on the left; "+" (add habit) and a gear (Settings) on the right.
2. **Progress block:** the date in Fraunces, a thin teal ring with "X of Y done" for the selected day, and the overall streak with a small flame. When a past day is selected it reads "Tue 8 Dec" instead of "Today".
3. **Week strip:** restyled. Today and the selected day are marked, each day shows a small completion mark, and a sick day shows a snowflake.
4. **Habit cards:** sorted by `time`. Each card has:
   - a category dot, the habit name, and "07:00 · Living room mat" below it;
   - the streak (flame + number) on the right;
   - a row of 7 small dots for this week's days: done, missed, rest day, sick day, future/not yet;
   - the action area, which depends on the goal:
     - **check:** a round tick button;
     - **count:** "3/8 glasses" with a "+1" button; long-press or tapping the count opens the existing `DayEntrySheet` for −1 and corrections;
     - **steps:** one chip per step label, each tapped on its own; the card shows "2/5".
   - Locked days (future, older than 7 days, before the habit started) show the card read-only and explain why on tap, as now.
5. **Done section:** finished habits drop below a quiet "Done" label, collapsed to a single compact row each. They can still be unticked.
6. **Rest-day habits** (not scheduled on the selected day) are not shown as cards. A line at the bottom says "2 habits resting today".
7. **Below the habits:** the reflection box, then the sick-day control.
8. **Empty states:** no habits at all, offer "Add a habit" and "Load starter habits". Nothing scheduled today, show a calm "Rest day" message.

### Habit detail sheet
- Name, category and the identity statement in Fraunces italic.
- Current streak and best streak, plus "N votes" (lifetime goals met).
- A month heatmap for this habit only, using the same dot language.
- Days, goal, time and place, and the habit it's stacked after (marked if that habit is archived).
- **Edit** (opens the habit sheet) and **Archive**.

### Add / edit habit sheet
- A single scrolling sheet replacing the 3-step wizard (`HabitModal`).
- Top section: **name** (the only required field), **category**, then `ScheduleGoalFields` (days and goal).
- "Cue" section: time and place, optional, with a short hint that a cue makes a habit stick.
- "Identity" section: the existing identity picker and custom identities, optional.
- "Stack" section: attach after an existing habit, optional.
- "Note" field.
- Save is sticky at the bottom. Validation stays as today: at least one day, and named steps when the goal is steps.
- New habits without a time default to no reminder time (sorted last), not a made-up 07:00. If the reminder planner needs a time, it skips habits without one.

### Settings screen
- Opened from the gear as a full-height sheet or screen, with a back button.
- Sections: **Appearance** (theme: System / Light / Dark), **Sound** (chime on or off), **Reminders** (the current `NotificationModal` content inline), **Your data** (backup, import, reset, clear all — the current `BackupModal` content inline), **All habits** (searchable list, tap opens the detail sheet), **Archived habits** (the current `ArchivedHabits` list).
- The Groq key and coach settings stay inside the Coach tab.

### Progress
1. **Week summary card:** goals met this week out of scheduled ("24 of 30"), overall streak, and the best habit this week.
2. **Year heatmap:** restyled to the flat teal scale, with sick days in soft blue.
3. **Weekly chart:** restyled bars in the accent colour.
4. **Milestones:** a small horizontal row of earned and upcoming milestones (the current badge rules), each a small icon and label. No big locked cards.

### Identity and Coach
- Same structure and behaviour. They move to the new tokens, type, card style and spacing. The Coach consent card, settings panel and message bubbles follow the new style.

### Bottom navigation
- Same 4 tabs, restyled: flat, hairline top border, the active tab in teal with a soft pill.

### App icon and splash
- A flat teal mark (a simple tick or loop motif) on a warm off-white background for light, matching the new style, with no gradient.
- Regenerated for Android adaptive icons (foreground plus background colour), legacy mipmaps and the splash drawables using `scripts/generate_android_assets.py` (updated as needed).
- The splash background colour matches the app background, so the move from splash to app is seamless. The HTML splash in `index.html` is updated to match.

## Implementation Decisions

- **No rule changes.** All habit, streak, freeze, reminder and coach logic stays in `src/domain` and `src/utils` exactly as specified on 2026-12-11. The redesign is presentational, apart from the small helpers below.
- **New pure helpers (tested):**
  - `sortTodayCards(habits, dateKey)` splits the day's active, scheduled habits into `open` and `done`, each sorted by time, with habits without a time last.
  - `weekDotStates(habit, weekDays, todayKey, freezes)` returns `'done' | 'missed' | 'rest' | 'frozen' | 'future' | 'before-start'` per day.
  - `resolveTheme(setting, systemPrefersDark)` returns `'light' | 'dark'`.
- **Theme setting:** stored as `'system' | 'light' | 'dark'`, replacing the boolean dark-mode key. Migration: an existing `true` becomes `'dark'`, `false` becomes `'system'`. The app listens to `matchMedia('(prefers-color-scheme: dark)')` changes and updates the status bar colours to match.
- **Habit time optional:** `time` may be empty for new habits. Existing habits keep their times. The reminder planner skips habits without a time for per-habit alerts (the morning and evening summaries are unaffected).
- **Components:**
  - New: `TodayHeader`, `HabitCard`, `HabitDetailSheet`, `SettingsScreen`, `WeekSummaryCard`, `MilestoneRow`, `ProgressRing`.
  - Replaced: `HabitTable` (by `HabitCard` list), `DashboardStats` (by `TodayHeader` + `WeekSummaryCard`), `Header` (slimmed), `BadgesTab` (by `MilestoneRow`), the `HabitModal` wizard (by a single-sheet form that reuses `ScheduleGoalFields` and the identity picker).
  - `NotificationModal`, `BackupModal` and `ArchivedHabits` become sections inside `SettingsScreen`.
  - Restyled in place: `WeekNavigator`, `DailyReflectionCard`, `FreezeCard`, `DayEntrySheet`, `HeatmapTab`, `WeeklyChart`, `IdentityTab`, `StacksTab`, `CoachChat`, `BottomNav`, `Markdown`.
- **Removed:** `canvas-confetti` and its types, the "+1 Vote" pop state, the Google Fonts links, all gradient classes.
- **One shared Sheet component** (backdrop, safe-area padding, Escape and back-gesture close, focus handling) used by the entry sheet, detail sheet, habit form and Settings.
- **Accessibility:** every card action has an accessible name stating the habit, day and state. Chips use `aria-pressed`. Contrast is AA in both themes.

## Testing Decisions

- The 73 existing tests must keep passing unchanged: they prove the redesign didn't change any rule.
- New unit tests cover `sortTodayCards`, `weekDotStates`, `resolveTheme` and the dark-mode setting migration.
- The reminder planner gets a test for habits with no time.
- **Browser check** in the preview, in both themes, at phone width (about 390px):
  - tick, untick, +1 and prayer chips on Today; cards moving to and from Done;
  - locked, rest and sick days;
  - the detail sheet, Edit and Archive;
  - adding a habit with only a name;
  - Settings sections, theme switching, and following the system setting;
  - Progress, Identity and Coach rendering;
  - no console errors.
- `npm run lint`, `npm run build` and `npm test` all pass.
- On-device checks (icon, splash, fonts offline, status bar colours, safe areas) happen once the APK is rebuilt.

## Out of Scope

- Any change to habit rules, streaks, freezes, reminders, backups or the coach's behaviour.
- A growing visual, game mechanics or new badge types.
- Insight cards or new analytics.
- Drag-to-reorder habits.
- Adding or removing tabs.
- A Play Store listing and store screenshots.
- iOS.
