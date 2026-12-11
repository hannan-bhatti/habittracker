import type React from 'react';
import { Snowflake } from 'lucide-react';
import { MAX_FREEZES_PER_MONTH, freezesLeftInMonth, isEditableDay, isFrozen } from '../domain/habits';

interface FreezeCardProps {
  selectedDateStr: string;
  selectedLabel: string;
  todayKey: string;
  freezes: string[];
  onToggleFreeze: (dateStr: string) => void;
}

/** Sick-day control for the selected day: max 2 per month, inside the 7-day window. */
export const FreezeCard: React.FC<FreezeCardProps> = ({ selectedDateStr, selectedLabel, todayKey, freezes, onToggleFreeze }) => {
  const frozen = isFrozen(freezes, selectedDateStr);
  const editable = isEditableDay(selectedDateStr, todayKey);
  const left = freezesLeftInMonth(freezes, selectedDateStr);
  const canFreeze = editable && (frozen || left > 0);

  return (
    <div
      className={`p-4 rounded-3xl border flex items-center justify-between gap-3 ${
        frozen ? 'bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-900' : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <Snowflake className="w-5 h-5 mt-0.5 shrink-0 text-sky-500" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-slate-900 dark:text-slate-50">{frozen ? 'Sick day' : 'Not well?'}</p>
          <p className="text-[13px] text-slate-500 dark:text-slate-400">
            {frozen
              ? 'Streaks skip this day.'
              : editable
                ? `Pause streaks for ${selectedLabel}. ${left} of ${MAX_FREEZES_PER_MONTH} left this month.`
                : 'Only today and the past 7 days.'}
          </p>
        </div>
      </div>
      <button
        type="button"
        disabled={!canFreeze}
        onClick={() => onToggleFreeze(selectedDateStr)}
        className={`shrink-0 h-10 px-4 rounded-full text-sm font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
          frozen
            ? 'bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300'
            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
        }`}
      >
        {frozen ? 'Undo' : 'Sick day'}
      </button>
    </div>
  );
};
