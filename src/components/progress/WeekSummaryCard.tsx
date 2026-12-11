import type React from 'react';
import type { EnrichedHabit } from '../../types/habit';

interface WeekSummaryCardProps {
  met: number;
  possible: number;
  pct: number;
  overallStreak: number;
  bestHabit: EnrichedHabit | null;
  isCurrentWeek: boolean;
}

export const WeekSummaryCard: React.FC<WeekSummaryCardProps> = ({ met, possible, pct, overallStreak, bestHabit, isCurrentWeek }) => (
  <section className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" aria-label="Week summary">
    <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-50">{isCurrentWeek ? 'This week' : 'That week'}</h2>
    <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-300">
      {possible > 0 ? (
        <>
          <span className="font-semibold text-slate-900 dark:text-slate-50 tabular-nums">{met}</span> of{' '}
          <span className="tabular-nums">{possible}</span> scheduled check-ins so far
        </>
      ) : (
        'Nothing was scheduled.'
      )}
    </p>
    <div className="mt-4 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden" role="img" aria-label={`${pct}% of the week done`}>
      <div className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-500" style={{ width: `${pct}%` }} />
    </div>
    <dl className="mt-5 grid grid-cols-2 gap-4">
      <div>
        <dt className="text-[13px] text-slate-500 dark:text-slate-400">Overall streak</dt>
        <dd className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
          {overallStreak} <span className="text-base font-normal text-slate-500">{overallStreak === 1 ? 'day' : 'days'}</span>
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="text-[13px] text-slate-500 dark:text-slate-400">Most consistent</dt>
        <dd className="text-[15px] font-semibold text-slate-900 dark:text-slate-50 truncate">{bestHabit ? bestHabit.name : '—'}</dd>
        {bestHabit && (
          <dd className="text-[13px] text-slate-500 dark:text-slate-400 tabular-nums">
            {bestHabit.stats.completedThisWeek} of {bestHabit.stats.scheduledThisWeek} days
          </dd>
        )}
      </div>
    </dl>
  </section>
);
