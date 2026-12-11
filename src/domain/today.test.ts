import { describe, expect, it } from 'vitest';
import type { Habit } from '../types/habit';
import { getWeekDates, parseDateKey } from '../utils/dateUtils';
import { normalizeHabit } from './habits';
import { sortTodayCards, weekDotStates } from './today';

// 2026-12-09 is a Wednesday; its week runs Mon 7 to Sun 13
const TODAY = '2026-12-09';

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h',
    name: 'Habit',
    category: 'Health',
    days: [0, 1, 2, 3, 4, 5, 6],
    goal: { kind: 'check' },
    entries: {},
    priorStreak: 0,
    priorBestStreak: 0,
    note: '',
    time: '07:00',
    location: '',
    createdAt: parseDateKey('2026-11-01').toISOString(),
    ...overrides
  };
}

describe('sortTodayCards', () => {
  it('sorts open habits by time with untimed habits last', () => {
    const cards = sortTodayCards(
      [habit({ id: 'c', name: 'C', time: '' }), habit({ id: 'b', name: 'B', time: '21:00' }), habit({ id: 'a', name: 'A', time: '05:15' })],
      TODAY
    );
    expect(cards.open.map((h) => h.id)).toEqual(['a', 'b', 'c']);
  });

  it('moves met habits to done and unscheduled ones to resting', () => {
    const cards = sortTodayCards(
      [
        habit({ id: 'done', entries: { [TODAY]: { count: 1 } } }),
        habit({ id: 'weekend', days: [0, 6] }),
        habit({ id: 'partial', goal: { kind: 'count', target: 8, unit: 'glasses' }, entries: { [TODAY]: { count: 3 } } })
      ],
      TODAY
    );
    expect(cards.done.map((h) => h.id)).toEqual(['done']);
    expect(cards.resting.map((h) => h.id)).toEqual(['weekend']);
    expect(cards.open.map((h) => h.id)).toEqual(['partial']);
  });

  it('leaves out archived habits and habits that did not exist yet', () => {
    const cards = sortTodayCards(
      [habit({ id: 'old', archivedAt: parseDateKey('2026-12-01').toISOString() }), habit({ id: 'new', createdAt: parseDateKey('2026-12-10').toISOString() })],
      TODAY
    );
    expect(cards.open).toHaveLength(0);
    expect(cards.resting).toHaveLength(0);
  });
});

describe('weekDotStates', () => {
  it('labels every day of the week', () => {
    const h = habit({
      days: [1, 2, 3, 4, 5], // weekdays
      createdAt: parseDateKey('2026-12-08').toISOString(),
      entries: { '2026-12-08': { count: 1 } }
    });
    const week = getWeekDates(0, TODAY);
    expect(weekDotStates(h, week, TODAY, [])).toEqual([
      'before-start', // Mon 7
      'done', // Tue 8
      'future', // Wed 9 (today, not yet done)
      'future', // Thu 10
      'future', // Fri 11
      'rest', // Sat 12
      'rest' // Sun 13
    ]);
  });

  it('shows missed and frozen past days', () => {
    const h = habit();
    const week = getWeekDates(0, TODAY);
    const states = weekDotStates(h, week, TODAY, ['2026-12-08']);
    expect(states.slice(0, 3)).toEqual(['missed', 'frozen', 'future']);
  });
});

describe('habits without a time', () => {
  it('keep an empty time through normalisation', () => {
    expect(normalizeHabit({ ...habit(), time: '' }, 0, new Date().toISOString()).time).toBe('');
  });
});
