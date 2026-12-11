import type React from 'react';
import { Flame, Snowflake } from 'lucide-react';
import { parseDateKey } from '../../utils/dateUtils';
import { ProgressRing } from './ProgressRing';

interface TodayHeaderProps {
  selectedDateStr: string;
  todayKey: string;
  done: number;
  total: number;
  overallStreak: number;
  isFrozen: boolean;
  celebrateKey?: number;
  onBackToToday: () => void;
}

export const TodayHeader: React.FC<TodayHeaderProps> = ({
  selectedDateStr,
  todayKey,
  done,
  total,
  overallStreak,
  isFrozen,
  celebrateKey,
  onBackToToday
}) => {
  const isToday = selectedDateStr === todayKey;
  const date = parseDateKey(selectedDateStr);
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(date);
  const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' }).format(date);

  let summary: string;
  if (isFrozen) summary = 'Sick day. Streaks are paused.';
  else if (total === 0) summary = 'Nothing scheduled. A rest day.';
  else if (done >= total) summary = isToday ? 'Everything done today.' : 'Everything done that day.';
  else summary = `${done} of ${total} done`;

  return (
    <section className="flex items-center justify-between gap-4" aria-label="Day summary">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {isToday ? 'Today' : dayMonth}
          {!isToday && (
            <button
              type="button"
              onClick={onBackToToday}
              className="ml-2 font-semibold text-teal-700 dark:text-teal-400 underline-offset-2 hover:underline cursor-pointer"
            >
              Back to today
            </button>
          )}
        </p>
        <h1 className="font-serif text-[32px] leading-[1.1] font-semibold text-slate-900 dark:text-slate-50">
          {weekday}
          {isToday && <span className="block text-lg font-normal text-slate-500 dark:text-slate-400">{dayMonth}</span>}
        </h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            {isFrozen && <Snowflake className="w-4 h-4 text-sky-500" />}
            {summary}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
            <Flame className="w-4 h-4" aria-hidden="true" />
            {overallStreak}-day streak
          </span>
        </p>
      </div>
      <ProgressRing done={done} total={total} celebrateKey={celebrateKey} />
    </section>
  );
};
