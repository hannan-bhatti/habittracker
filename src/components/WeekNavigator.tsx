import type React from 'react';
import { ChevronLeft, ChevronRight, Snowflake } from 'lucide-react';
import type { DayInfo } from '../types/habit';
import { formatWeekRangeDisplay } from '../utils/dateUtils';
import { triggerHaptic } from '../utils/haptics';

interface WeekNavigatorProps {
  weekDays: DayInfo[];
  selectedDateStr: string;
  onSelectDate: (dateStr: string) => void;
  weekOffset: number;
  onChangeWeekOffset: (newOffset: number) => void;
  dayCompletionRates: Record<string, number>;
  frozenDates?: string[];
}

export const WeekNavigator: React.FC<WeekNavigatorProps> = ({
  weekDays,
  selectedDateStr,
  onSelectDate,
  weekOffset,
  onChangeWeekOffset,
  dayCompletionRates,
  frozenDates = []
}) => {
  const go = (offset: number) => {
    triggerHaptic('selection');
    onChangeWeekOffset(offset);
  };

  return (
    <nav aria-label="Week" className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{formatWeekRangeDisplay(weekDays)}</span>
        <div className="flex items-center">
          {weekOffset !== 0 && (
            <button
              type="button"
              onClick={() => go(0)}
              className="h-9 px-3 text-sm font-semibold text-teal-700 dark:text-teal-400 rounded-full hover:bg-teal-50 dark:hover:bg-teal-950/50 cursor-pointer"
            >
              This week
            </button>
          )}
          <button
            type="button"
            onClick={() => go(weekOffset - 1)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Previous week"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => go(weekOffset + 1)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Next week"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {weekDays.map((d) => {
          const isSelected = d.dateStr === selectedDateStr;
          const pct = dayCompletionRates[d.dateStr] || 0;
          const frozen = frozenDates.includes(d.dateStr);
          const mark = frozen ? (
            <Snowflake className={`w-3 h-3 ${isSelected ? 'text-white' : 'text-sky-500'}`} aria-hidden="true" />
          ) : pct >= 100 ? (
            <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-teal-600 dark:bg-teal-400'}`} />
          ) : pct > 0 ? (
            <span className={`w-1.5 h-1.5 rounded-full border ${isSelected ? 'border-white' : 'border-teal-600 dark:border-teal-400'}`} />
          ) : (
            <span className="w-1.5 h-1.5" />
          );
          const status = frozen ? 'sick day' : pct >= 100 ? 'all done' : pct > 0 ? `${pct}% done` : '';
          return (
            <button
              key={d.dateStr}
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                onSelectDate(d.dateStr);
              }}
              aria-pressed={isSelected}
              aria-label={`${d.full} ${d.displayDate}${d.isToday ? ', today' : ''}${status ? `, ${status}` : ''}`}
              className={`flex flex-col items-center gap-1 py-2 rounded-2xl transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-teal-600 dark:bg-teal-500 text-white'
                  : d.isToday
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 ring-1 ring-slate-300 dark:ring-slate-700'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900'
              } ${d.isFuture && !isSelected ? 'opacity-60' : ''}`}
            >
              <span className={`text-[11px] font-medium ${isSelected ? 'text-teal-50' : 'text-slate-400 dark:text-slate-500'}`}>{d.label}</span>
              <span className="text-base font-semibold tabular-nums leading-none">{d.dayNumber}</span>
              <span className="h-3 flex items-center justify-center">{mark}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
