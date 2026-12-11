import type React from 'react';
import { Check, Flame, Plus, Snowflake } from 'lucide-react';
import type { EnrichedHabit } from '../../types/habit';
import type { LockReason } from '../../domain/habits';
import { goalTarget, progressOn } from '../../domain/habits';
import type { DotState } from '../../domain/today';
import { categoryOf } from '../../constants/categories';
import { WeekDots } from './WeekDots';

interface HabitCardProps {
  habit: EnrichedHabit;
  dateStr: string;
  dayLabel: string; // "today" or "Tuesday", for accessible names
  lock: LockReason | null;
  frozen: boolean;
  dots: DotState[];
  dotLabels: string[];
  selectedIndex?: number;
  variant: 'open' | 'done';
  onToggle: () => void;
  onIncrement: () => void;
  onToggleStep: (stepId: string) => void;
  onOpenEntry: () => void;
  onOpenDetail: () => void;
  onLocked: (reason: LockReason) => void;
}

function cueLine(time: string, location: string): string {
  return [time, location].filter((s) => s && s.trim()).join(' · ');
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  dateStr,
  dayLabel,
  lock,
  frozen,
  dots,
  dotLabels,
  selectedIndex,
  variant,
  onToggle,
  onIncrement,
  onToggleStep,
  onOpenEntry,
  onOpenDetail,
  onLocked
}) => {
  const category = categoryOf(habit.category);
  const progress = progressOn(habit, dateStr);
  const target = goalTarget(habit.goal);
  const cue = cueLine(habit.time, habit.location);
  const streak = habit.stats.currentStreak;
  const act = (fn: () => void) => () => (lock ? onLocked(lock) : fn());
  const lockedClass = lock ? 'opacity-50' : '';

  const nameButton = (compact: boolean) => (
    <button
      type="button"
      onClick={onOpenDetail}
      className="flex-1 min-w-0 text-left cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-teal-600"
      aria-label={`${habit.name}: open details`}
    >
      <span className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: category.dot }} aria-hidden="true" />
        <span
          className={`truncate font-semibold ${
            compact ? 'text-[15px] text-slate-500 dark:text-slate-400' : 'text-base text-slate-900 dark:text-slate-50'
          }`}
        >
          {habit.name}
        </span>
      </span>
      {!compact && cue && <span className="block mt-0.5 pl-4 text-[13px] text-slate-500 dark:text-slate-400 truncate">{cue}</span>}
    </button>
  );

  const streakBadge = streak > 0 && (
    <span className="inline-flex items-center gap-0.5 text-[13px] font-semibold tabular-nums text-slate-500 dark:text-slate-400" aria-label={`${streak}-day streak`}>
      <Flame className="w-3.5 h-3.5" aria-hidden="true" />
      {streak}
    </span>
  );

  // -------------------------------------------------------------------------
  // Done: one compact row
  // -------------------------------------------------------------------------
  if (variant === 'done') {
    return (
      <article className="flex items-center gap-3 pl-4 pr-2 py-1.5 rounded-2xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800/70 animate-fade-up">
        {nameButton(true)}
        {streakBadge}
        <button
          type="button"
          onClick={act(habit.goal.kind === 'check' ? onToggle : onOpenEntry)}
          className={`w-11 h-11 rounded-full flex items-center justify-center cursor-pointer ${lockedClass}`}
          aria-label={habit.goal.kind === 'check' ? `${habit.name} done ${dayLabel}. Tap to undo` : `${habit.name} done ${dayLabel}. Tap to adjust`}
        >
          <span className="w-8 h-8 rounded-full bg-teal-600 dark:bg-teal-500 text-white flex items-center justify-center">
            <Check className="w-4 h-4 stroke-[3] animate-tick" />
          </span>
        </button>
      </article>
    );
  }

  // -------------------------------------------------------------------------
  // Open: full card
  // -------------------------------------------------------------------------
  const frozenPill = (
    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300">
      <Snowflake className="w-3.5 h-3.5" /> Sick day
    </span>
  );

  let action: React.ReactNode = null;
  if (frozen) action = frozenPill;
  else if (habit.goal.kind === 'check') {
    action = (
      <button
        type="button"
        onClick={act(onToggle)}
        aria-disabled={lock ? true : undefined}
        className={`w-12 h-12 rounded-full border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center text-transparent hover:border-teal-500 hover:text-teal-500/40 active:scale-95 transition cursor-pointer ${lockedClass}`}
        aria-label={`Mark ${habit.name} done ${dayLabel}`}
      >
        <Check className="w-5 h-5 stroke-[3]" />
      </button>
    );
  } else if (habit.goal.kind === 'count') {
    action = (
      <div className={`flex items-center gap-1 ${lockedClass}`}>
        <button
          type="button"
          onClick={act(onOpenEntry)}
          className="h-11 px-2 rounded-xl text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          aria-label={`${habit.name}: ${progress} of ${target} ${habit.goal.unit} ${dayLabel}. Tap to adjust`}
        >
          {progress}/{target}
          {habit.goal.unit && <span className="ml-1 font-normal text-slate-500 dark:text-slate-400">{habit.goal.unit}</span>}
        </button>
        <button
          type="button"
          onClick={act(onIncrement)}
          className="h-11 px-3.5 rounded-full bg-teal-600 dark:bg-teal-500 text-white text-sm font-bold inline-flex items-center gap-1 active:scale-95 transition cursor-pointer"
          aria-label={`Add one to ${habit.name}`}
        >
          <Plus className="w-4 h-4 stroke-[3]" />1
        </button>
      </div>
    );
  }

  const steps = habit.goal.kind === 'steps' ? habit.goal.steps : [];
  const ticked = new Set(habit.entries[dateStr]?.stepIds ?? []);

  return (
    <article className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 animate-fade-up">
      <div className="flex items-start gap-3">
        {nameButton(false)}
        <div className="flex items-center gap-2 shrink-0">
          {streakBadge}
          {habit.goal.kind === 'steps' && !frozen && (
            <span className="text-[13px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
              {progress}/{target}
            </span>
          )}
          {habit.goal.kind === 'check' && action}
          {habit.goal.kind === 'steps' && frozen && frozenPill}
        </div>
      </div>

      {habit.goal.kind === 'steps' && !frozen && (
        <div className={`mt-3 flex flex-wrap gap-2 ${lockedClass}`}>
          {steps.map((step) => {
            const on = ticked.has(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={act(() => onToggleStep(step.id))}
                aria-pressed={on}
                className={`h-10 px-3.5 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer ${
                  on
                    ? 'bg-teal-600 dark:bg-teal-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {on && <Check className="w-3.5 h-3.5 stroke-[3] animate-tick" />}
                {step.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-3 flex items-end justify-between gap-3">
        <WeekDots states={dots} labels={dotLabels} selectedIndex={selectedIndex} />
        {habit.goal.kind === 'count' && action}
      </div>
    </article>
  );
};
