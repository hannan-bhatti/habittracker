import React, { useEffect, useMemo, useRef } from 'react';
import type { Habit } from '../../types/habit';
import { formatDateKey, parseDateKey, getTodayDateKey } from '../../utils/dateUtils';
import { dayMetrics, totalVotes } from '../../domain/habits';

interface HeatmapTabProps {
  habits: Habit[];
  freezes: string[];
  todayKey?: string;
  onSelectDate: (dateStr: string) => void;
}

export const HeatmapTab: React.FC<HeatmapTabProps> = ({ habits, freezes, todayKey: propTodayKey, onSelectDate }) => {
  const todayKey = propTodayKey || getTodayDateKey();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Open on the most recent weeks; older weeks are a swipe to the left
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  // Generate real 20-week historical grid ending on current week's Sunday
  const heatmapData = useMemo(() => {
    const totalWeeks = 20;
    const anchorDate = parseDateKey(todayKey);
    const currentDay = anchorDate.getDay();
    // End date is Sunday of current week
    const diffToSunday = (currentDay === 0 ? 0 : 7 - currentDay);
    const endSunday = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() + diffToSunday);

    // Start date is 20 weeks before (total 140 days)
    const startDate = new Date(endSunday);
    startDate.setDate(startDate.getDate() - (totalWeeks * 7 - 1));

    const weeks = [];
    const curDate = new Date(startDate);


    for (let w = 0; w < totalWeeks; w++) {
      const days = [];
      for (let d = 0; d < 7; d++) {
        const dateStr = formatDateKey(curDate);
        const isFuture = dateStr > todayKey;

        // Goals met out of habits scheduled that day
        const metrics = dayMetrics(habits, dateStr, freezes);
        const completedCount = metrics.met;
        const totalHabits = metrics.active;
        const pct = metrics.pct;

        let level = 0;
        if (completedCount > 0) {
          if (pct >= 80) level = 4;
          else if (pct >= 55) level = 3;
          else if (pct >= 30) level = 2;
          else level = 1;
        }

        days.push({
          dateStr,
          dateObj: new Date(curDate),
          level,
          completedCount,
          totalHabits,
          pct,
          isFrozen: metrics.frozen,
          isRest: totalHabits === 0,
          isFuture,
          isToday: dateStr === todayKey
        });

        curDate.setDate(curDate.getDate() + 1);
      }
      weeks.push(days);
    }

    const totalCheckinsCount = habits.reduce((acc, h) => acc + totalVotes(h), 0);
    return { weeks, totalCheckinsCount };
  }, [habits, freezes, todayKey]);

  const levelClasses: Record<number, string> = {
    0: 'bg-slate-100 dark:bg-slate-800',
    1: 'bg-teal-100 dark:bg-teal-950',
    2: 'bg-teal-300 dark:bg-teal-800',
    3: 'bg-teal-500 dark:bg-teal-600',
    4: 'bg-teal-700 dark:bg-teal-400'
  };

  const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <section className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" aria-label="Last 20 weeks">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-50">Last 20 weeks</h2>
        <span className="text-[13px] text-slate-500 dark:text-slate-400 tabular-nums">{heatmapData.totalCheckinsCount} {heatmapData.totalCheckinsCount === 1 ? 'vote' : 'votes'} in all</span>
      </div>
      <p className="text-[13px] text-slate-500 dark:text-slate-400 mb-4">Darker means more of that day's habits were done. Tap a day to open it.</p>

      <div ref={scrollRef} className="overflow-x-auto pb-1 -mx-1 px-1">
        <div className="min-w-[520px] flex gap-2">
          <div className="flex flex-col gap-1 text-[11px] font-medium text-slate-400 select-none" aria-hidden="true">
            {dayLabels.map((l, i) => (
              <span key={i} className="h-4 leading-4">
                {l}
              </span>
            ))}
          </div>
          <div className="flex-1 flex gap-1">
            {heatmapData.weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex-1 flex flex-col gap-1">
                {week.map((d) => (
                  <button
                    key={d.dateStr}
                    type="button"
                    disabled={d.isFuture}
                    onClick={() => onSelectDate(d.dateStr)}
                    className={`h-4 rounded-[5px] cursor-pointer disabled:cursor-default ${
                      d.isFrozen ? 'bg-sky-200 dark:bg-sky-900' : d.isRest ? 'bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800' : levelClasses[d.level]
                    } ${d.isToday ? 'ring-2 ring-slate-500 dark:ring-slate-400 ring-offset-1 ring-offset-white dark:ring-offset-slate-900' : ''} ${d.isFuture ? 'opacity-30' : ''}`}
                    title={d.isFrozen ? `${d.dateStr}: sick day` : d.isRest ? `${d.dateStr}: nothing scheduled` : `${d.dateStr}: ${d.completedCount} of ${d.totalHabits} done`}
                    aria-label={d.isFrozen ? `${d.dateStr}, sick day` : `${d.dateStr}, ${d.completedCount} of ${d.totalHabits} done`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-slate-400" aria-hidden="true">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className={`w-3 h-3 rounded-[4px] ${levelClasses[l]}`} />
        ))}
        <span>More</span>
        <span className="ml-2 w-3 h-3 rounded-[4px] bg-sky-200 dark:bg-sky-900" />
        <span>Sick day</span>
      </div>
    </section>
  );
};
