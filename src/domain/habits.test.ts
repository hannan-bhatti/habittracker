import { describe, expect, it } from 'vitest';
import type { Habit, Weekday } from '../types/habit';
import { getWeekDates, parseDateKey } from '../utils/dateUtils';
import {
  addDays,
  applyEntryChange,
  calculateHabitStats,
  changeGoal,
  currentStreak,
  dayMetrics,
  daysFromWeeklyTarget,
  isEditableDay,
  longestStreak,
  normalizeHabit,
  normalizeHabits,
  overallStreak,
  templateHabits,
  toggleFreeze,
  totalVotes,
  weekVolume
} from './habits';

// 2026-12-09 is a Wednesday
const TODAY = '2026-12-09';
const NOW_ISO = parseDateKey(TODAY).toISOString();

function iso(key: string): string {
  return parseDateKey(key).toISOString();
}

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Test',
    category: 'Health',
    days: [0, 1, 2, 3, 4, 5, 6],
    goal: { kind: 'check' },
    entries: {},
    priorStreak: 0,
    priorBestStreak: 0,
    note: '',
    time: '07:00',
    location: 'Home',
    createdAt: iso('2026-11-01'),
    ...overrides
  };
}

function checks(...keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, { count: 1 }]));
}

describe('per-habit streak', () => {
  it('counts consecutive met days and treats today as pending', () => {
    const h = habit({ entries: checks('2026-12-06', '2026-12-07', '2026-12-08') });
    expect(currentStreak(h, TODAY)).toBe(3);
    const done = { ...h, entries: { ...h.entries, ...checks(TODAY) } };
    expect(currentStreak(done, TODAY)).toBe(4);
  });

  it('skips rest days instead of breaking', () => {
    // Mon-Fri habit; done Fri 4th, Mon 7th, Tue 8th. Weekend is rest.
    const h = habit({ days: [1, 2, 3, 4, 5], entries: checks('2026-12-04', '2026-12-07', '2026-12-08') });
    expect(currentStreak(h, TODAY)).toBe(3);
  });

  it('breaks on a missed scheduled day', () => {
    const h = habit({ entries: checks('2026-12-05', '2026-12-06', '2026-12-08') });
    expect(currentStreak(h, TODAY)).toBe(1);
  });

  it('ignores days before the habit started', () => {
    const h = habit({ createdAt: iso('2026-12-07'), entries: checks('2026-12-07', '2026-12-08') });
    expect(currentStreak(h, TODAY)).toBe(2);
  });

  it('skips frozen days', () => {
    const h = habit({ entries: checks('2026-12-06', '2026-12-08') });
    expect(currentStreak(h, TODAY, ['2026-12-07'])).toBe(2);
    expect(currentStreak(h, TODAY, [])).toBe(1);
  });
});

describe('prior streak', () => {
  it('carries forward while nothing has been missed', () => {
    const h = habit({ createdAt: iso('2026-12-07'), priorStreak: 21, entries: checks('2026-12-07', '2026-12-08') });
    expect(currentStreak(h, TODAY)).toBe(23);
  });

  it('carries forward on the first day before anything is logged', () => {
    const h = habit({ createdAt: iso(TODAY), priorStreak: 21 });
    expect(currentStreak(h, TODAY)).toBe(21);
  });

  it('is dropped after the first miss', () => {
    // Missed the 7th, then checked in on the 8th
    const h = habit({ createdAt: iso('2026-12-06'), priorStreak: 21, entries: checks('2026-12-06', '2026-12-08') });
    expect(currentStreak(h, TODAY)).toBe(1);
  });
});

describe('best streak', () => {
  it('is the longest run actually achieved, including a live prior streak', () => {
    const h = habit({
      createdAt: iso('2026-12-01'),
      priorStreak: 5,
      entries: checks('2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06')
    });
    // First run: prior 5 + Dec 1-2 = 7; then miss on 3rd; then 3
    expect(longestStreak(h, TODAY)).toBe(7);
  });

  it('cannot be inflated by ticking and unticking a day', () => {
    const h = habit({ createdAt: iso('2026-12-08'), entries: {} });
    const on = applyEntryChange(h, TODAY, { type: 'toggle' }, TODAY);
    if (!on.ok) throw new Error('expected ok');
    const off = applyEntryChange(on.habit, TODAY, { type: 'toggle' }, TODAY);
    if (!off.ok) throw new Error('expected ok');
    expect(longestStreak(off.habit, TODAY)).toBe(0);
  });

  it('respects the user-stated best as a floor', () => {
    expect(longestStreak(habit({ priorBestStreak: 40 }), TODAY)).toBe(40);
  });
});

describe('overall streak', () => {
  const a = habit({ id: 'a', entries: checks('2026-12-06', '2026-12-07', '2026-12-08') });

  it('counts days where every active habit met its goal', () => {
    expect(overallStreak([a], TODAY)).toBe(3);
  });

  it('is not damaged by a habit added today', () => {
    const b = habit({ id: 'b', createdAt: iso(TODAY) });
    expect(overallStreak([a, b], TODAY)).toBe(3);
  });

  it('breaks when any active habit missed', () => {
    const b = habit({ id: 'b', entries: checks('2026-12-08') });
    expect(overallStreak([a, b], TODAY)).toBe(1);
  });

  it('skips days with no active habits', () => {
    // Weekday-only habit; Sat 5th and Sun 6th have nothing scheduled
    const w = habit({ days: [1, 2, 3, 4, 5], entries: checks('2026-12-04', '2026-12-07', '2026-12-08') });
    expect(overallStreak([w], TODAY)).toBe(3);
  });

  it('is zero with no habits', () => {
    expect(overallStreak([], TODAY)).toBe(0);
  });
});

describe('count and steps goals', () => {
  it('count goal is met only at the target', () => {
    const h = habit({ goal: { kind: 'count', target: 8, unit: 'glasses' } });
    const partial = applyEntryChange(h, TODAY, { type: 'count', value: 5 }, TODAY);
    if (!partial.ok) throw new Error('expected ok');
    expect(partial.isMet).toBe(false);
    expect(totalVotes(partial.habit)).toBe(0);
    const full = applyEntryChange(partial.habit, TODAY, { type: 'count', value: 8 }, TODAY);
    if (!full.ok) throw new Error('expected ok');
    expect(full.wasMet).toBe(false);
    expect(full.isMet).toBe(true);
  });

  it('steps goal needs every step', () => {
    const [prayers] = templateHabits(NOW_ISO);
    let h: Habit = { ...prayers, createdAt: iso('2026-12-01') };
    for (const id of ['fajr', 'dhuhr', 'asr', 'maghrib']) {
      const r = applyEntryChange(h, TODAY, { type: 'step', stepId: id }, TODAY);
      if (!r.ok) throw new Error('expected ok');
      h = r.habit;
    }
    expect(dayMetrics([h], TODAY, []).met).toBe(0);
    const last = applyEntryChange(h, TODAY, { type: 'step', stepId: 'isha' }, TODAY);
    if (!last.ok) throw new Error('expected ok');
    expect(last.isMet).toBe(true);
  });

  it('rejects a change that does not match the goal kind', () => {
    const h = habit({ goal: { kind: 'count', target: 3, unit: '' } });
    expect(applyEntryChange(h, TODAY, { type: 'toggle' }, TODAY)).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('changing a goal', () => {
  it('keeps met days met when switching kinds', () => {
    const h = habit({ entries: checks('2026-12-07', '2026-12-08') });
    const counted = changeGoal(h, { kind: 'count', target: 8, unit: 'glasses' });
    expect(counted.entries['2026-12-07']).toEqual({ count: 8 });
    expect(totalVotes(counted)).toBe(2);
    const stepped = changeGoal(counted, { kind: 'steps', steps: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] });
    expect(currentStreak(stepped, TODAY)).toBe(2);
  });

  it('keeps partial counts when only the target changes', () => {
    const h = habit({ goal: { kind: 'count', target: 8, unit: '' }, entries: { [TODAY]: { count: 3 } } });
    expect(changeGoal(h, { kind: 'count', target: 10, unit: '' }).entries[TODAY]).toEqual({ count: 3 });
  });
});

describe('editable window', () => {
  const h = habit({ createdAt: iso('2026-10-01') });

  it('allows today and the previous 7 days', () => {
    expect(isEditableDay(TODAY, TODAY)).toBe(true);
    expect(isEditableDay(addDays(TODAY, -7), TODAY)).toBe(true);
    expect(applyEntryChange(h, addDays(TODAY, -7), { type: 'toggle' }, TODAY).ok).toBe(true);
  });

  it('locks older days and the future', () => {
    expect(applyEntryChange(h, addDays(TODAY, -8), { type: 'toggle' }, TODAY)).toEqual({ ok: false, reason: 'too-old' });
    expect(applyEntryChange(h, addDays(TODAY, 1), { type: 'toggle' }, TODAY)).toEqual({ ok: false, reason: 'future' });
  });

  it('locks days before the habit started and after it was archived', () => {
    const fresh = habit({ createdAt: iso(TODAY) });
    expect(applyEntryChange(fresh, addDays(TODAY, -1), { type: 'toggle' }, TODAY)).toEqual({ ok: false, reason: 'before-start' });
    const archived = habit({ archivedAt: iso('2026-12-08') });
    expect(applyEntryChange(archived, TODAY, { type: 'toggle' }, TODAY)).toEqual({ ok: false, reason: 'archived' });
  });
});

describe('freezes', () => {
  it('allows two per calendar month', () => {
    let freezes: string[] = [];
    for (const day of ['2026-12-08', '2026-12-07']) {
      const r = toggleFreeze(freezes, day, TODAY);
      if (!r.ok) throw new Error('expected ok');
      freezes = r.freezes;
    }
    expect(toggleFreeze(freezes, '2026-12-06', TODAY)).toEqual({ ok: false, reason: 'limit' });
  });

  it('counts each month separately at the boundary', () => {
    const today = '2026-12-02';
    const r = toggleFreeze(['2026-11-29', '2026-11-30'], '2026-12-01', today);
    expect(r.ok).toBe(true);
    expect(toggleFreeze(['2026-11-29', '2026-11-30'], '2026-11-28', today)).toEqual({ ok: false, reason: 'limit' });
  });

  it('can be undone and is locked outside the window', () => {
    const r = toggleFreeze(['2026-12-08'], '2026-12-08', TODAY);
    expect(r).toEqual({ ok: true, freezes: [], frozen: false });
    expect(toggleFreeze([], '2026-11-01', TODAY)).toEqual({ ok: false, reason: 'locked' });
  });

  it('frozen days are excluded from percentages', () => {
    const h = habit({ entries: checks('2026-12-07') });
    const week = getWeekDates(0, TODAY); // Mon 7th .. Sun 13th
    const stats = calculateHabitStats(h, week, TODAY, ['2026-12-08']);
    // Elapsed scheduled: Mon 7 (met), Wed 9 (today, pending); Tue 8 frozen
    expect(stats.completionRateThisWeek).toBe(50);
    expect(stats.scheduledThisWeek).toBe(6);
  });
});

describe('weekly stats', () => {
  it('divides by scheduled days, not 7', () => {
    const h = habit({ days: [1, 2, 3, 4, 5], entries: checks('2026-12-07', '2026-12-08', TODAY) });
    const stats = calculateHabitStats(h, getWeekDates(0, TODAY), TODAY);
    expect(stats.scheduledThisWeek).toBe(5);
    expect(stats.completedThisWeek).toBe(3);
    expect(stats.completionRateThisWeek).toBe(100);
  });

  it('week volume counts only elapsed scheduled habit-days', () => {
    const a = habit({ id: 'a', entries: checks('2026-12-07') });
    const vol = weekVolume([a], getWeekDates(0, TODAY), TODAY, []);
    expect(vol).toEqual({ met: 1, possible: 3, pct: 33 });
  });
});

describe('migration', () => {
  it.each([
    [7, [0, 1, 2, 3, 4, 5, 6]],
    [6, [1, 2, 3, 4, 5, 6]],
    [5, [1, 2, 3, 4, 5]],
    [4, [1, 2, 4, 5]],
    [3, [1, 3, 5]],
    [2, [2, 4]],
    [1, [1]],
    [0, [1, 2, 3, 4, 5]]
  ] as Array<[number, Weekday[]]>)('maps weekly target %i to days', (target, days) => {
    expect(daysFromWeeklyTarget(target)).toEqual(days);
  });

  it('converts a v7 habit', () => {
    const legacy = {
      id: 'h0',
      name: '5 Daily Prayers',
      category: 'Prayer',
      identity: 'A devoted servant',
      targetPerWeek: 7,
      priorStreak: 21,
      bestStreakRecord: 35,
      note: 'n',
      time: '05:15',
      location: 'Mosque',
      completedDates: { '2026-12-07': true, '2026-12-08': true, '2026-12-01': false },
      createdAt: iso(TODAY)
    };
    const h = normalizeHabit(legacy, 0, NOW_ISO);
    expect(h.days).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(h.goal).toEqual({ kind: 'check' });
    expect(h.entries).toEqual({ '2026-12-07': { count: 1 }, '2026-12-08': { count: 1 } });
    expect(h.priorBestStreak).toBe(21); // inflated 35 dropped
    // Start date moved back to the first check-in so history counts
    expect(currentStreak(h, TODAY)).toBe(2 + 21);
  });

  it('keeps current-shape habits as they are', () => {
    const h = habit({ archivedAt: iso('2026-12-08'), priorBestStreak: 9, goal: { kind: 'count', target: 8, unit: 'glasses' } });
    expect(normalizeHabit(JSON.parse(JSON.stringify(h)), 0, NOW_ISO)).toEqual(h);
  });

  it('drops stack links to missing habits', () => {
    const list = normalizeHabits([habit({ id: 'x', stackedOnHabitId: 'missing' })], NOW_ISO);
    expect(list[0].stackedOnHabitId).toBeUndefined();
  });
});

describe('templates', () => {
  it('have no check-ins and no prior streaks', () => {
    for (const t of templateHabits(NOW_ISO)) {
      expect(t.entries).toEqual({});
      expect(t.priorStreak).toBe(0);
      expect(t.priorBestStreak).toBe(0);
    }
  });
});

describe('date keys', () => {
  it('step correctly across month end, year end and DST changes', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30'); // EU DST start
    expect(addDays('2026-11-01', 1)).toBe('2026-11-02'); // US DST end
  });
});
