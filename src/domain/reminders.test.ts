import { describe, expect, it } from 'vitest';
import type { Habit, NotificationConfig } from '../types/habit';
import { parseDateKey } from '../utils/dateUtils';
import { calculateAdvanceTime, planReminders, planSignature } from './reminders';

// Wednesday 2026-12-09, 06:00 local
const NOW = new Date(2026, 11, 9, 6, 0);

const CONFIG: NotificationConfig = {
  enabled: true,
  morningTime: '07:00',
  eveningTime: '21:30',
  soundEnabled: true,
  habitRemindersEnabled: true,
  reminderLeadMinutes: 10,
  remindAtExactTime: true
};

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Run',
    category: 'Fitness',
    days: [0, 1, 2, 3, 4, 5, 6],
    goal: { kind: 'check' },
    entries: {},
    priorStreak: 0,
    priorBestStreak: 0,
    note: '',
    time: '07:00',
    location: 'Park',
    createdAt: parseDateKey('2026-12-01').toISOString(),
    ...overrides
  };
}

const habitAlerts = (plan: ReturnType<typeof planReminders>) => plan.filter((r) => r.at);
const dayOf = (d: Date) => d.getDate();

describe('planReminders', () => {
  it('plans a lead and exact alert per active day across the window', () => {
    const plan = planReminders({ habits: [habit()], config: CONFIG, now: NOW, freezes: [] });
    expect(plan.filter((r) => r.daily)).toHaveLength(2); // morning + evening
    expect(habitAlerts(plan)).toHaveLength(14 * 2);
    const first = habitAlerts(plan)[0];
    expect(first.at).toEqual(new Date(2026, 11, 9, 6, 50));
  });

  it('skips rest days', () => {
    const plan = planReminders({ habits: [habit({ days: [1, 2, 3, 4, 5] })], config: CONFIG, now: NOW, freezes: [] });
    for (const r of habitAlerts(plan)) {
      expect([0, 6]).not.toContain(r.at!.getDay());
    }
  });

  it('skips today once the habit is done, and restores it when undone', () => {
    const done = habit({ entries: { '2026-12-09': { count: 1 } } });
    const plan = planReminders({ habits: [done], config: CONFIG, now: NOW, freezes: [] });
    expect(habitAlerts(plan).some((r) => dayOf(r.at!) === 9)).toBe(false);
    const undone = planReminders({ habits: [habit()], config: CONFIG, now: NOW, freezes: [] });
    expect(habitAlerts(undone).some((r) => dayOf(r.at!) === 9)).toBe(true);
  });

  it('skips frozen days and archived habits', () => {
    const plan = planReminders({ habits: [habit()], config: CONFIG, now: NOW, freezes: ['2026-12-10'] });
    expect(habitAlerts(plan).some((r) => dayOf(r.at!) === 10)).toBe(false);
    const archived = planReminders({
      habits: [habit({ archivedAt: NOW.toISOString() })],
      config: CONFIG,
      now: NOW,
      freezes: []
    });
    expect(habitAlerts(archived)).toHaveLength(0);
  });

  it('skips habits with no set time', () => {
    const plan = planReminders({ habits: [habit({ time: '' })], config: CONFIG, now: NOW, freezes: [] });
    expect(habitAlerts(plan)).toHaveLength(0);
    expect(plan.some((r) => r.daily)).toBe(true);
  });

  it('drops alerts already in the past', () => {
    const late = new Date(2026, 11, 9, 6, 55); // after the 06:50 lead alert, before 07:00
    const plan = planReminders({ habits: [habit()], config: CONFIG, now: late, freezes: [] });
    const today = habitAlerts(plan).filter((r) => dayOf(r.at!) === 9);
    expect(today.map((r) => r.title)).toEqual(['Time for: Run ⏰']);
  });

  it('honours exact-only and lead-only settings', () => {
    const leadOnly = planReminders({ habits: [habit()], config: { ...CONFIG, remindAtExactTime: false }, now: NOW, freezes: [] });
    expect(habitAlerts(leadOnly)).toHaveLength(14);
    const zeroLead = planReminders({
      habits: [habit()],
      config: { ...CONFIG, reminderLeadMinutes: 0, remindAtExactTime: false },
      now: NOW,
      freezes: []
    });
    expect(habitAlerts(zeroLead)).toHaveLength(14);
  });

  it('returns nothing when disabled, and no habit alerts when habit reminders are off', () => {
    expect(planReminders({ habits: [habit()], config: { ...CONFIG, enabled: false }, now: NOW, freezes: [] })).toEqual([]);
    const off = planReminders({ habits: [habit()], config: { ...CONFIG, habitRemindersEnabled: false }, now: NOW, freezes: [] });
    expect(habitAlerts(off)).toHaveLength(0);
  });

  it('gives every notification a unique id', () => {
    const habits = Array.from({ length: 30 }, (_, i) => habit({ id: `h${i}` }));
    const plan = planReminders({ habits, config: CONFIG, now: NOW, freezes: [] });
    expect(new Set(plan.map((r) => r.id)).size).toBe(plan.length);
  });

  it('has a stable signature for an unchanged plan', () => {
    const a = planReminders({ habits: [habit()], config: CONFIG, now: NOW, freezes: [] });
    const b = planReminders({ habits: [habit()], config: CONFIG, now: NOW, freezes: [] });
    expect(planSignature(a)).toBe(planSignature(b));
    const c = planReminders({ habits: [habit({ time: '08:00' })], config: CONFIG, now: NOW, freezes: [] });
    expect(planSignature(c)).not.toBe(planSignature(a));
  });
});

describe('calculateAdvanceTime', () => {
  it('wraps past midnight', () => {
    expect(calculateAdvanceTime('00:05', 10).timeString).toBe('23:55');
    expect(calculateAdvanceTime('07:00', 10).timeString).toBe('06:50');
    expect(calculateAdvanceTime('bad', 10).timeString).toBe('00:00');
  });
});
