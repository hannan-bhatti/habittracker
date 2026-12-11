/**
 * Reminder planner: turns habits + settings into the exact list of local
 * notifications to schedule. Pure; the Capacitor adapter only executes the plan.
 *
 * Habit reminders are one-shot alerts over a rolling window (default 14 days), so a
 * single day can be skipped once the habit is done. Morning/evening stay daily repeats.
 */
import type { Habit, NotificationConfig } from '../types/habit';
import { formatDateKey, parseDateKey } from '../utils/dateUtils';
import { addDays, isActiveOn, isArchived, isFrozen, isMetOn } from './habits';

export const REMINDER_WINDOW_DAYS = 14;
export const MORNING_ID = 101;
export const EVENING_ID = 103;
const HABIT_ID_BASE = 10000;
const IDS_PER_HABIT = 64; // 2 alerts x up to 32 days

export interface ReminderRequest {
  id: number;
  title: string;
  body: string;
  /** One-shot time. */
  at?: Date;
  /** Daily repeat at this local time. */
  daily?: { hour: number; minute: number };
}

export interface PlanInput {
  habits: readonly Habit[];
  config: NotificationConfig;
  now: Date;
  freezes: readonly string[];
  windowDays?: number;
}

/** Wraps around midnight: 00:05 with a 10 min lead gives 23:55. */
export function calculateAdvanceTime(
  timeStr: string,
  leadMinutes: number
): { hour: number; minute: number; timeString: string } {
  const parsed = parseTime(timeStr);
  if (!parsed) return { hour: 0, minute: 0, timeString: '00:00' };
  const target = (((parsed.hour * 60 + parsed.minute - leadMinutes) % 1440) + 1440) % 1440;
  const hour = Math.floor(target / 60);
  const minute = target % 60;
  return { hour, minute, timeString: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
}

function parseTime(timeStr: string | undefined): { hour: number; minute: number } | null {
  if (!timeStr) return null;
  const [h, m] = timeStr.split(':').map(Number);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return { hour: h, minute: m };
}

function habitDetail(habit: Habit): string {
  const detail = habit.identity
    ? `“${habit.identity}”`
    : habit.note
      ? habit.note
      : `Stay consistent with your ${habit.category || 'daily'} habit!`;
  return habit.location ? `${detail} • 📍 ${habit.location}` : detail;
}

export function planReminders({ habits, config, now, freezes, windowDays = REMINDER_WINDOW_DAYS }: PlanInput): ReminderRequest[] {
  if (!config.enabled) return [];
  const plan: ReminderRequest[] = [];

  const morning = parseTime(config.morningTime);
  if (morning) {
    plan.push({
      id: MORNING_ID,
      title: 'Habit Tracker ☀️',
      body: 'A fresh day has begun! Check off your morning habits and build momentum.',
      daily: morning
    });
  }
  const evening = parseTime(config.eveningTime);
  if (evening) {
    plan.push({
      id: EVENING_ID,
      title: 'Evening Reflection 🌙',
      body: 'Review your habit streaks and write your 1-sentence reflection.',
      daily: evening
    });
  }

  if (config.habitRemindersEnabled === false) return plan;

  const leadMinutes = Math.max(0, config.reminderLeadMinutes ?? 10);
  const remindAtExact = (config.remindAtExactTime ?? true) || leadMinutes === 0;
  const todayKey = formatDateKey(now);
  const days = Math.min(windowDays, IDS_PER_HABIT / 2);

  const candidates = habits
    .filter((h) => !isArchived(h) && parseTime(h.time))
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  candidates.forEach((habit, index) => {
    const time = parseTime(habit.time)!;
    const detail = habitDetail(habit);
    for (let offset = 0; offset < days; offset++) {
      const key = addDays(todayKey, offset);
      if (!isActiveOn(habit, key) || isFrozen(freezes, key)) continue;
      if (offset === 0 && isMetOn(habit, key)) continue; // already done today

      const day = parseDateKey(key);
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.hour, time.minute);
      const baseId = HABIT_ID_BASE + index * IDS_PER_HABIT + offset * 2;

      if (leadMinutes > 0) {
        const at = new Date(start.getTime() - leadMinutes * 60_000);
        if (at > now) {
          plan.push({
            id: baseId,
            title: `Starting in ${leadMinutes}m: ${habit.name} ⏳`,
            body: `Scheduled for ${habit.time}. ${detail}`,
            at
          });
        }
      }
      if (remindAtExact && start > now) {
        plan.push({ id: baseId + 1, title: `Time for: ${habit.name} ⏰`, body: detail, at: start });
      }
    }
  });

  return plan;
}

/** Stable fingerprint of a plan, used to skip rescheduling when nothing changed. */
export function planSignature(plan: readonly ReminderRequest[]): string {
  return plan
    .map((r) => `${r.id}|${r.at ? r.at.getTime() : `d${r.daily!.hour}:${r.daily!.minute}`}|${r.title}|${r.body}`)
    .join('\n');
}
