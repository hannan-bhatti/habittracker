/**
 * Habit domain rules: schedules, daily goals, streaks, percentages, votes,
 * the editable window, freezes and migration of older data.
 *
 * Pure: no React, no Capacitor, no clock. Every time-dependent function
 * takes `todayKey` (YYYY-MM-DD, local date) as an argument.
 */
import type {
  DailyGoal,
  DayEntry,
  DayInfo,
  EnrichedHabit,
  Habit,
  HabitStats,
  IdentitySummary,
  Weekday
} from '../types/habit';
import { formatDateKey, parseDateKey } from '../utils/dateUtils';

export const EDIT_WINDOW_DAYS = 7;
export const MAX_FREEZES_PER_MONTH = 2;
export const ALL_DAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
export const WEEKDAYS_MON_FRI: Weekday[] = [1, 2, 3, 4, 5];
export const WEEKEND_DAYS: Weekday[] = [0, 6];
export const MAX_COUNT_VALUE = 999;

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------

export function addDays(key: string, n: number): string {
  const d = parseDateKey(key);
  return formatDateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}

export function weekdayOf(key: string): Weekday {
  return parseDateKey(key).getDay() as Weekday;
}

function isoToDateKey(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return formatDateKey(d);
}

/** Local date the habit starts counting from. */
export function startDateKey(habit: Habit): string {
  return isoToDateKey(habit.createdAt) ?? '1970-01-01';
}

/** Local date the habit stopped counting (exclusive), if archived. */
export function archiveDateKey(habit: Habit): string | undefined {
  return isoToDateKey(habit.archivedAt);
}

export function isArchived(habit: Habit): boolean {
  return Boolean(habit.archivedAt);
}

/** Habit is scheduled, started and not yet archived on this day. */
export function isActiveOn(habit: Habit, key: string): boolean {
  if (key < startDateKey(habit)) return false;
  const archived = archiveDateKey(habit);
  if (archived && key >= archived) return false;
  return habit.days.includes(weekdayOf(key));
}

// ---------------------------------------------------------------------------
// Goals and progress
// ---------------------------------------------------------------------------

export function goalTarget(goal: DailyGoal): number {
  if (goal.kind === 'count') return Math.max(1, Math.floor(goal.target));
  if (goal.kind === 'steps') return Math.max(1, goal.steps.length);
  return 1;
}

export function progressOn(habit: Habit, key: string): number {
  const entry = habit.entries[key];
  if (!entry) return 0;
  const { goal } = habit;
  if (goal.kind === 'steps') {
    const valid = new Set(goal.steps.map((s) => s.id));
    return new Set((entry.stepIds ?? []).filter((id) => valid.has(id))).size;
  }
  const count = Math.max(0, Math.floor(entry.count ?? 0));
  return goal.kind === 'check' ? Math.min(1, count) : count;
}

export function isMetOn(habit: Habit, key: string): boolean {
  return progressOn(habit, key) >= goalTarget(habit.goal);
}

// ---------------------------------------------------------------------------
// Freezes
// ---------------------------------------------------------------------------

export function isFrozen(freezes: readonly string[], key: string): boolean {
  return freezes.includes(key);
}

export function freezesInMonth(freezes: readonly string[], key: string): number {
  const month = key.slice(0, 7);
  return freezes.filter((f) => f.slice(0, 7) === month).length;
}

export function freezesLeftInMonth(freezes: readonly string[], key: string): number {
  return Math.max(0, MAX_FREEZES_PER_MONTH - freezesInMonth(freezes, key));
}

export type FreezeResult =
  | { ok: true; freezes: string[]; frozen: boolean }
  | { ok: false; reason: 'locked' | 'limit' };

/** Freeze or unfreeze a day. Only inside the editable window; max 2 per calendar month. */
export function toggleFreeze(freezes: readonly string[], key: string, todayKey: string): FreezeResult {
  if (!isEditableDay(key, todayKey)) return { ok: false, reason: 'locked' };
  if (freezes.includes(key)) {
    return { ok: true, freezes: freezes.filter((f) => f !== key), frozen: false };
  }
  if (freezesInMonth(freezes, key) >= MAX_FREEZES_PER_MONTH) return { ok: false, reason: 'limit' };
  return { ok: true, freezes: [...freezes, key].sort(), frozen: true };
}

// ---------------------------------------------------------------------------
// Editable window
// ---------------------------------------------------------------------------

/** Today and the 7 days before it. Future days are never editable. */
export function isEditableDay(key: string, todayKey: string): boolean {
  return key <= todayKey && key >= addDays(todayKey, -EDIT_WINDOW_DAYS);
}

export type LockReason = 'future' | 'too-old' | 'before-start' | 'archived';

export function entryLockReason(habit: Habit, key: string, todayKey: string): LockReason | null {
  if (key > todayKey) return 'future';
  if (key < addDays(todayKey, -EDIT_WINDOW_DAYS)) return 'too-old';
  if (key < startDateKey(habit)) return 'before-start';
  const archived = archiveDateKey(habit);
  if (archived && key >= archived) return 'archived';
  return null;
}

export type EntryChange =
  | { type: 'toggle' } // check goal: flip done
  | { type: 'count'; value: number } // count goal: set value
  | { type: 'step'; stepId: string }; // steps goal: flip one step

export type EntryResult =
  | { ok: true; habit: Habit; wasMet: boolean; isMet: boolean }
  | { ok: false; reason: LockReason | 'invalid' };

/** Apply a change to one day's entry, enforcing the editable window. */
export function applyEntryChange(
  habit: Habit,
  key: string,
  change: EntryChange,
  todayKey: string
): EntryResult {
  const lock = entryLockReason(habit, key, todayKey);
  if (lock) return { ok: false, reason: lock };

  const wasMet = isMetOn(habit, key);
  const current: DayEntry = habit.entries[key] ?? {};
  let next: DayEntry | null;

  if (change.type === 'toggle') {
    if (habit.goal.kind !== 'check') return { ok: false, reason: 'invalid' };
    next = (current.count ?? 0) >= 1 ? null : { count: 1 };
  } else if (change.type === 'count') {
    if (habit.goal.kind !== 'count') return { ok: false, reason: 'invalid' };
    const value = Math.min(MAX_COUNT_VALUE, Math.max(0, Math.floor(change.value)));
    next = value === 0 ? null : { count: value };
  } else {
    if (habit.goal.kind !== 'steps') return { ok: false, reason: 'invalid' };
    if (!habit.goal.steps.some((s) => s.id === change.stepId)) return { ok: false, reason: 'invalid' };
    const ids = new Set(current.stepIds ?? []);
    if (ids.has(change.stepId)) ids.delete(change.stepId);
    else ids.add(change.stepId);
    const order = habit.goal.steps.map((s) => s.id).filter((id) => ids.has(id));
    next = order.length === 0 ? null : { stepIds: order };
  }

  const entries = { ...habit.entries };
  if (next) entries[key] = next;
  else delete entries[key];
  const updated: Habit = { ...habit, entries };
  return { ok: true, habit: updated, wasMet, isMet: isMetOn(updated, key) };
}

function fullEntry(goal: DailyGoal): DayEntry {
  if (goal.kind === 'steps') return { stepIds: goal.steps.map((s) => s.id) };
  if (goal.kind === 'count') return { count: goalTarget(goal) };
  return { count: 1 };
}

/**
 * Changes a habit's daily goal without rewriting history: days that met the old
 * goal stay met under the new one; partial days are kept only when still meaningful.
 */
export function changeGoal(habit: Habit, goal: DailyGoal): Habit {
  const sameShape = JSON.stringify(habit.goal) === JSON.stringify(goal);
  if (sameShape) return { ...habit, goal };
  const entries: Record<string, DayEntry> = {};
  for (const key of Object.keys(habit.entries)) {
    if (isMetOn(habit, key)) {
      entries[key] = fullEntry(goal);
    } else if (goal.kind === habit.goal.kind) {
      const old = habit.entries[key];
      if (goal.kind === 'steps') {
        const valid = new Set(goal.steps.map((s) => s.id));
        const ids = (old.stepIds ?? []).filter((id) => valid.has(id));
        if (ids.length) entries[key] = { stepIds: ids };
      } else if (goal.kind === 'count' && old.count) {
        entries[key] = { count: old.count };
      }
    }
  }
  return { ...habit, goal, entries };
}

// ---------------------------------------------------------------------------
// Streaks
// ---------------------------------------------------------------------------

interface StreakWalk {
  run: number; // met active days in the current run
  unbroken: boolean; // no missed active day from start date to yesterday
}

function walkCurrentRun(habit: Habit, todayKey: string, freezes: readonly string[]): StreakWalk {
  const start = startDateKey(habit);
  let run = 0;
  for (let key = todayKey; key >= start; key = addDays(key, -1)) {
    if (!isActiveOn(habit, key) || isFrozen(freezes, key)) continue;
    if (isMetOn(habit, key)) {
      run++;
    } else if (key !== todayKey) {
      return { run, unbroken: false };
    }
  }
  return { run, unbroken: true };
}

export function currentStreak(habit: Habit, todayKey: string, freezes: readonly string[] = []): number {
  const { run, unbroken } = walkCurrentRun(habit, todayKey, freezes);
  return run + (unbroken ? Math.max(0, habit.priorStreak) : 0);
}

/** Longest run ever achieved, including the prior streak while it was still alive. */
export function longestStreak(habit: Habit, todayKey: string, freezes: readonly string[] = []): number {
  const start = startDateKey(habit);
  let best = 0;
  let run = Math.max(0, habit.priorStreak); // first run carries the prior streak
  for (let key = start; key <= todayKey; key = addDays(key, 1)) {
    if (!isActiveOn(habit, key) || isFrozen(freezes, key)) continue;
    if (isMetOn(habit, key)) {
      run++;
    } else if (key !== todayKey) {
      best = Math.max(best, run);
      run = 0;
    }
  }
  best = Math.max(best, run);
  return Math.max(best, Math.max(0, habit.priorBestStreak));
}

export type DayStatus = 'success' | 'fail' | 'neutral';

/** A day succeeds when at least one habit is active and every active habit met its goal. */
export function overallDayStatus(habits: readonly Habit[], key: string, freezes: readonly string[]): DayStatus {
  if (isFrozen(freezes, key)) return 'neutral';
  const active = habits.filter((h) => isActiveOn(h, key));
  if (active.length === 0) return 'neutral';
  return active.every((h) => isMetOn(h, key)) ? 'success' : 'fail';
}

export function overallStreak(habits: readonly Habit[], todayKey: string, freezes: readonly string[] = []): number {
  if (habits.length === 0) return 0;
  const earliest = habits.map(startDateKey).sort()[0];
  let streak = 0;
  for (let key = todayKey; key >= earliest; key = addDays(key, -1)) {
    const status = overallDayStatus(habits, key, freezes);
    if (status === 'neutral') continue;
    if (status === 'success') streak++;
    else if (key !== todayKey) break;
  }
  return streak;
}

// ---------------------------------------------------------------------------
// Stats, day metrics, votes
// ---------------------------------------------------------------------------

export function totalVotes(habit: Habit): number {
  return Object.keys(habit.entries).filter((key) => isMetOn(habit, key)).length;
}

export function calculateHabitStats(
  habit: Habit,
  weekDays: readonly DayInfo[],
  todayKey: string,
  freezes: readonly string[] = []
): HabitStats {
  let completedThisWeek = 0;
  let scheduledThisWeek = 0;
  let elapsedScheduled = 0;
  for (const d of weekDays) {
    if (!isActiveOn(habit, d.dateStr) || isFrozen(freezes, d.dateStr)) continue;
    scheduledThisWeek++;
    if (d.dateStr <= todayKey) elapsedScheduled++;
    if (isMetOn(habit, d.dateStr)) completedThisWeek++;
  }
  return {
    completedThisWeek,
    scheduledThisWeek,
    completionRateThisWeek: elapsedScheduled > 0 ? Math.round((completedThisWeek / elapsedScheduled) * 100) : 0,
    currentStreak: currentStreak(habit, todayKey, freezes),
    longestStreak: longestStreak(habit, todayKey, freezes),
    isTargetMet: scheduledThisWeek > 0 && completedThisWeek >= scheduledThisWeek,
    totalVotesCast: totalVotes(habit)
  };
}

export interface DayMetrics {
  met: number;
  active: number;
  pct: number;
  frozen: boolean;
}

export function dayMetrics(habits: readonly Habit[], key: string, freezes: readonly string[]): DayMetrics {
  const frozen = isFrozen(freezes, key);
  const active = habits.filter((h) => isActiveOn(h, key));
  const met = active.filter((h) => isMetOn(h, key)).length;
  return {
    met,
    active: active.length,
    pct: active.length > 0 ? Math.round((met / active.length) * 100) : 0,
    frozen
  };
}

/** Met and possible across the elapsed (non-future, unfrozen) days of a week. */
export function weekVolume(
  habits: readonly Habit[],
  weekDays: readonly DayInfo[],
  todayKey: string,
  freezes: readonly string[]
): { met: number; possible: number; pct: number } {
  let met = 0;
  let possible = 0;
  for (const d of weekDays) {
    if (d.dateStr > todayKey || isFrozen(freezes, d.dateStr)) continue;
    const m = dayMetrics(habits, d.dateStr, freezes);
    met += m.met;
    possible += m.active;
  }
  return { met, possible, pct: possible > 0 ? Math.round((met / possible) * 100) : 0 };
}

/** Groups habits by identity and calculates votes cast, tiers, and momentum levels. */
export function calculateIdentitySummaries(
  habits: readonly EnrichedHabit[],
  customIdentities: readonly string[] = []
): IdentitySummary[] {
  const map = new Map<string, { category: string; habits: EnrichedHabit[] }>();

  habits.forEach((h) => {
    if (h.identity && h.identity.trim().length > 0) {
      const idKey = h.identity.trim();
      const existing = map.get(idKey) || { category: h.category, habits: [] };
      existing.habits.push(h);
      map.set(idKey, existing);
    }
  });

  customIdentities.forEach((cid) => {
    const trimmed = cid.trim();
    if (trimmed && !map.has(trimmed)) {
      map.set(trimmed, { category: 'Personal', habits: [] });
    }
  });

  const summaries: IdentitySummary[] = [];
  map.forEach((data, identity) => {
    let totalVotesSum = 0;
    let weeklyVotes = 0;
    data.habits.forEach((h) => {
      totalVotesSum += h.stats.totalVotesCast;
      weeklyVotes += h.stats.completedThisWeek;
    });

    let levelName = '🌱 Aspiring';
    let levelTier = 1;
    let levelProgressPct = Math.min(100, Math.round((totalVotesSum / 10) * 100));
    let nextTierVotes = 10;

    if (totalVotesSum >= 50) {
      levelName = '👑 Embodied Identity';
      levelTier = 4;
      levelProgressPct = 100;
      nextTierVotes = 50;
    } else if (totalVotesSum >= 25) {
      levelName = '🌲 Consistent Habit';
      levelTier = 3;
      levelProgressPct = Math.min(100, Math.round(((totalVotesSum - 25) / 25) * 100));
      nextTierVotes = 50;
    } else if (totalVotesSum >= 10) {
      levelName = '🌿 Emerging Habit';
      levelTier = 2;
      levelProgressPct = Math.min(100, Math.round(((totalVotesSum - 10) / 15) * 100));
      nextTierVotes = 25;
    }

    summaries.push({
      identity,
      category: data.category,
      totalVotes: totalVotesSum,
      weeklyVotes,
      levelName,
      levelTier,
      levelProgressPct,
      nextTierVotes,
      habits: data.habits
    });
  });

  return summaries.sort((a, b) => b.totalVotes - a.totalVotes);
}

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

const SHORT_DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function describeDays(days: readonly Weekday[]): string {
  const set = new Set(days);
  if (set.size === 7) return 'Every day';
  if (set.size === 5 && WEEKDAYS_MON_FRI.every((d) => set.has(d))) return 'Weekdays';
  if (set.size === 2 && WEEKEND_DAYS.every((d) => set.has(d))) return 'Weekends';
  // Monday-first order
  return [1, 2, 3, 4, 5, 6, 0]
    .filter((d) => set.has(d as Weekday))
    .map((d) => SHORT_DAY[d])
    .join(', ');
}

export function describeGoal(goal: DailyGoal): string {
  if (goal.kind === 'count') return `${goal.target} ${goal.unit}`.trim();
  if (goal.kind === 'steps') return `${goal.steps.length} steps`;
  return 'Done / not done';
}

// ---------------------------------------------------------------------------
// Normalisation and migration
// ---------------------------------------------------------------------------

/** Legacy weekly target → scheduled weekdays. */
export function daysFromWeeklyTarget(target: number): Weekday[] {
  switch (Math.round(target)) {
    case 7:
      return [...ALL_DAYS];
    case 6:
      return [1, 2, 3, 4, 5, 6];
    case 4:
      return [1, 2, 4, 5];
    case 3:
      return [1, 3, 5];
    case 2:
      return [2, 4];
    case 1:
      return [1];
    default:
      return [...WEEKDAYS_MON_FRI];
  }
}

function sanitizeDays(raw: unknown): Weekday[] | null {
  if (!Array.isArray(raw)) return null;
  const days = Array.from(
    new Set(raw.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))
  ).sort() as Weekday[];
  return days.length > 0 ? days : null;
}

export function sanitizeGoal(raw: unknown): DailyGoal | null {
  if (!raw || typeof raw !== 'object') return null;
  const g = raw as Record<string, unknown>;
  if (g.kind === 'check') return { kind: 'check' };
  if (g.kind === 'count') {
    const target = Math.floor(Number(g.target));
    if (!Number.isFinite(target) || target < 1) return null;
    return { kind: 'count', target: Math.min(MAX_COUNT_VALUE, target), unit: String(g.unit ?? '').trim().slice(0, 24) };
  }
  if (g.kind === 'steps' && Array.isArray(g.steps)) {
    const seen = new Set<string>();
    const steps = g.steps
      .map((s, i) => {
        const step = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
        const label = String(step.label ?? '').trim().slice(0, 40);
        let id = String(step.id ?? '').trim() || `s${i + 1}`;
        while (seen.has(id)) id = `${id}_`;
        seen.add(id);
        return { id, label };
      })
      .filter((s) => s.label.length > 0);
    return steps.length > 0 ? { kind: 'steps', steps } : null;
  }
  return null;
}

function sanitizeEntries(raw: unknown): Record<string, DayEntry> {
  const out: Record<string, DayEntry> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !value || typeof value !== 'object') continue;
    const v = value as Record<string, unknown>;
    const entry: DayEntry = {};
    if (Number.isFinite(Number(v.count)) && Number(v.count) > 0) entry.count = Math.floor(Number(v.count));
    if (Array.isArray(v.stepIds)) {
      const ids = v.stepIds.filter((s): s is string => typeof s === 'string');
      if (ids.length > 0) entry.stepIds = ids;
    }
    if (entry.count !== undefined || entry.stepIds) out[key] = entry;
  }
  return out;
}

function legacyEntries(completedDates: unknown): Record<string, DayEntry> {
  const out: Record<string, DayEntry> = {};
  if (!completedDates || typeof completedDates !== 'object') return out;
  for (const [key, value] of Object.entries(completedDates as Record<string, unknown>)) {
    if (value === true && /^\d{4}-\d{2}-\d{2}$/.test(key)) out[key] = { count: 1 };
  }
  return out;
}

function validIso(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  return Number.isNaN(new Date(value).getTime()) ? undefined : value;
}

/**
 * Accepts a stored habit in the current shape or the legacy v6/v7 shape
 * (targetPerWeek, completedDates, bestStreakRecord) and returns a valid Habit.
 */
export function normalizeHabit(raw: unknown, index: number, nowIso: string): Habit {
  const h = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const isLegacy = !Array.isArray(h.days) && !h.entries;

  const entries = isLegacy ? legacyEntries(h.completedDates) : sanitizeEntries(h.entries);
  const days = sanitizeDays(h.days) ?? daysFromWeeklyTarget(Number(h.targetPerWeek) || 5);
  const goal = sanitizeGoal(h.goal) ?? { kind: 'check' as const };
  const priorStreak = Math.max(0, Math.floor(Number(h.priorStreak) || 0));

  let createdAt = validIso(h.createdAt) ?? nowIso;
  if (isLegacy) {
    // Legacy data often has check-ins earlier than createdAt; start from the earliest.
    const firstEntry = Object.keys(entries).sort()[0];
    if (firstEntry && firstEntry < (isoToDateKey(createdAt) ?? firstEntry)) {
      createdAt = parseDateKey(firstEntry).toISOString();
    }
  }

  const identity =
    typeof h.identity === 'string' && h.identity.trim() && !h.identity.startsWith('Someone aligned with ')
      ? h.identity.trim()
      : undefined;

  return {
    id: typeof h.id === 'string' && h.id ? h.id : `h_${Date.parse(nowIso)}_${index}`,
    name: typeof h.name === 'string' && h.name.trim() ? h.name.trim() : 'Untitled Habit',
    category: typeof h.category === 'string' && h.category ? h.category : 'Personal',
    identity,
    days,
    goal,
    entries,
    priorStreak,
    // Legacy bestStreakRecord was inflated by a ratchet bug; reset it to the prior streak.
    priorBestStreak: isLegacy ? priorStreak : Math.max(0, Math.floor(Number(h.priorBestStreak) || 0)),
    note: typeof h.note === 'string' ? h.note : '',
    // '' means no set time (allowed since the redesign); anything else invalid falls back to 07:00
    time: h.time === '' ? '' : typeof h.time === 'string' && /^\d{2}:\d{2}$/.test(h.time) ? h.time : '07:00',
    location: typeof h.location === 'string' && h.location ? h.location : 'Home',
    stackedOnHabitId: typeof h.stackedOnHabitId === 'string' && h.stackedOnHabitId ? h.stackedOnHabitId : undefined,
    createdAt,
    archivedAt: validIso(h.archivedAt)
  };
}

export function normalizeHabits(raw: readonly unknown[], nowIso: string): Habit[] {
  const habits = raw.map((item, i) => normalizeHabit(item, i, nowIso));
  const ids = new Set(habits.map((h) => h.id));
  // Drop stack links that point nowhere or to the habit itself
  return habits.map((h) =>
    h.stackedOnHabitId && (!ids.has(h.stackedOnHabitId) || h.stackedOnHabitId === h.id)
      ? { ...h, stackedOnHabitId: undefined }
      : h
  );
}

export function normalizeFreezes(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(raw.filter((f): f is string => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f)))
  ).sort();
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

export const PRAYER_STEPS = [
  { id: 'fajr', label: 'Fajr' },
  { id: 'dhuhr', label: 'Dhuhr' },
  { id: 'asr', label: 'Asr' },
  { id: 'maghrib', label: 'Maghrib' },
  { id: 'isha', label: 'Isha' }
];

/** Starter habits: clean, no check-ins and no prior streaks. */
export function templateHabits(nowIso: string): Habit[] {
  const base = { entries: {}, priorStreak: 0, priorBestStreak: 0, createdAt: nowIso };
  const stamp = Date.parse(nowIso);
  return [
    {
      ...base,
      id: `h_${stamp}_prayers`,
      name: '5 Daily Prayers',
      category: 'Prayer',
      identity: 'A devoted servant who grounds each day in prayer & presence',
      days: [...ALL_DAYS],
      goal: { kind: 'steps', steps: PRAYER_STEPS.map((s) => ({ ...s })) },
      note: 'Pray on time with focus and presence',
      time: '05:15',
      location: 'Prayer Rug / Mosque'
    },
    {
      ...base,
      id: `h_${stamp}_remembrance`,
      name: 'Morning & Evening Remembrance',
      category: 'Prayer',
      identity: 'Someone who lives with peace, gratitude, and remembrance',
      days: [...ALL_DAYS],
      goal: { kind: 'check' },
      note: '10 mins peace, gratitude, and reflection',
      time: '05:45',
      location: 'Prayer Rug / Mosque',
      stackedOnHabitId: `h_${stamp}_prayers`
    },
    {
      ...base,
      id: `h_${stamp}_movement`,
      name: 'Morning Calisthenics & Movement',
      category: 'Fitness',
      identity: 'An athlete who honors their body with daily strength & mobility',
      days: [...WEEKDAYS_MON_FRI],
      goal: { kind: 'check' },
      note: 'Push-ups, mobility, and core stretch',
      time: '07:00',
      location: 'Living Room Mat'
    },
    {
      ...base,
      id: `h_${stamp}_study`,
      name: 'Focused Study & Coding',
      category: 'Work & Study',
      identity: 'A focused builder who crafts meaningful work with deep concentration',
      days: [1, 2, 3, 4, 5, 6],
      goal: { kind: 'check' },
      note: '2 hours distraction-free building',
      time: '09:00',
      location: 'Home Work Desk',
      stackedOnHabitId: `h_${stamp}_movement`
    },
    {
      ...base,
      id: `h_${stamp}_water`,
      name: 'Drink Water',
      category: 'Health',
      identity: 'Someone who respects their body through pure hydration & vitality',
      days: [...ALL_DAYS],
      goal: { kind: 'count', target: 8, unit: 'glasses' },
      note: 'Keep a full water bottle on the desk',
      time: '07:30',
      location: 'Kitchen Counter'
    },
    {
      ...base,
      id: `h_${stamp}_sleep`,
      name: 'Sleep Before 11 PM',
      category: 'Health',
      identity: 'Someone who prioritizes restorative sleep and high daily energy',
      days: [...ALL_DAYS],
      goal: { kind: 'check' },
      note: 'Screen off 30 minutes before sleep',
      time: '22:30',
      location: 'Bedside / Bedroom'
    }
  ];
}
