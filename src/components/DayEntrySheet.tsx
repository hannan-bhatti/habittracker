import type React from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import type { Habit } from '../types/habit';
import { goalTarget, isMetOn, progressOn } from '../domain/habits';
import { Sheet } from './ui/Sheet';

interface DayEntrySheetProps {
  habit: Habit;
  dateStr: string;
  dayLabel: string;
  onSetCount: (value: number) => void;
  onToggleStep: (stepId: string) => void;
  onClose: () => void;
}

/** Corrections for count and step habits on one day. */
export const DayEntrySheet: React.FC<DayEntrySheetProps> = ({ habit, dateStr, dayLabel, onSetCount, onToggleStep, onClose }) => {
  const progress = progressOn(habit, dateStr);
  const target = goalTarget(habit.goal);
  const met = isMetOn(habit, dateStr);
  const ticked = new Set(habit.entries[dateStr]?.stepIds ?? []);
  const unit = habit.goal.kind === 'count' ? habit.goal.unit : 'steps';

  return (
    <Sheet eyebrow={dayLabel} title={habit.name} onClose={onClose}>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {progress} of {target} {unit}
        {met && <span className="ml-1.5 font-semibold text-teal-700 dark:text-teal-400">· Goal met</span>}
      </p>
      <div className="mt-3 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all" style={{ width: `${Math.min(100, Math.round((progress / target) * 100))}%` }} />
      </div>

      {habit.goal.kind === 'count' && (
        <div className="flex items-center justify-center gap-6 py-6">
          <button
            type="button"
            onClick={() => onSetCount(progress - 1)}
            disabled={progress <= 0}
            className="w-14 h-14 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center disabled:opacity-40 active:scale-95 cursor-pointer"
            aria-label="Remove one"
          >
            <Minus className="w-6 h-6" />
          </button>
          <span className="font-serif text-5xl font-semibold tabular-nums text-slate-900 dark:text-slate-50 w-20 text-center" aria-live="polite">
            {progress}
          </span>
          <button
            type="button"
            onClick={() => onSetCount(progress + 1)}
            className="w-14 h-14 rounded-full bg-teal-600 dark:bg-teal-500 text-white flex items-center justify-center active:scale-95 cursor-pointer"
            aria-label="Add one"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
      )}

      {habit.goal.kind === 'steps' && (
        <div className="grid gap-2 pt-4">
          {habit.goal.steps.map((step) => {
            const on = ticked.has(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onToggleStep(step.id)}
                aria-pressed={on}
                className={`flex items-center justify-between h-14 px-4 rounded-2xl text-[15px] font-semibold transition cursor-pointer active:scale-[0.99] ${
                  on ? 'bg-teal-600 dark:bg-teal-500 text-white' : 'bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                }`}
              >
                <span>{step.label}</span>
                <span className={`w-6 h-6 rounded-full flex items-center justify-center ${on ? 'bg-white/25' : 'border-2 border-slate-300 dark:border-slate-600'}`}>
                  {on && <Check className="w-4 h-4 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Sheet>
  );
};
