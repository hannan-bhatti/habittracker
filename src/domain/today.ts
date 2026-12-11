/**
 * Pure helpers for the card-based Today screen. No React, no clock.
 */
import type { DayInfo, Habit } from '../types/habit';
import { isActiveOn, isArchived, isFrozen, isMetOn, startDateKey } from './habits';

export type DotState = 'done' | 'missed' | 'rest' | 'frozen' | 'future' | 'before-start';

/** Sort key for a habit's time: habits with no time go last, then by name. */
function byTime(a: Habit, b: Habit): number {
  if (a.time && !b.time) return -1;
  if (!a.time && b.time) return 1;
  if (a.time !== b.time) return a.time < b.time ? -1 : 1;
  return a.name.localeCompare(b.name);
}

export interface TodayCards {
  /** Scheduled for the day and not yet met, earliest time first. */
  open: Habit[];
  /** Scheduled for the day and met. */
  done: Habit[];
  /** Not archived, existing, but not scheduled that day. */
  resting: Habit[];
}

/** Splits habits into the Today card sections for one day. */
export function sortTodayCards(habits: readonly Habit[], dateKey: string): TodayCards {
  const open: Habit[] = [];
  const done: Habit[] = [];
  const resting: Habit[] = [];
  for (const h of habits) {
    if (isArchived(h) || dateKey < startDateKey(h)) continue;
    if (!isActiveOn(h, dateKey)) resting.push(h);
    else if (isMetOn(h, dateKey)) done.push(h);
    else open.push(h);
  }
  return { open: open.sort(byTime), done: done.sort(byTime), resting: resting.sort(byTime) };
}

/** One dot per day of the week for a habit card. */
export function weekDotStates(
  habit: Habit,
  weekDays: readonly Pick<DayInfo, 'dateStr'>[],
  todayKey: string,
  freezes: readonly string[]
): DotState[] {
  return weekDays.map(({ dateStr }) => {
    if (dateStr < startDateKey(habit)) return 'before-start';
    if (isMetOn(habit, dateStr)) return 'done';
    if (!isActiveOn(habit, dateStr)) return 'rest';
    if (isFrozen(freezes, dateStr)) return 'frozen';
    if (dateStr >= todayKey) return 'future';
    return 'missed';
  });
}
