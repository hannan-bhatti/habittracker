import type React from 'react';
import { Plus, X } from 'lucide-react';
import type { DailyGoal, Weekday } from '../../types/habit';
import { ALL_DAYS, PRAYER_STEPS, WEEKDAYS_MON_FRI, WEEKEND_DAYS, describeDays } from '../../domain/habits';
import { triggerHaptic } from '../../utils/haptics';

interface ScheduleGoalFieldsProps {
  days: Weekday[];
  onChangeDays: (days: Weekday[]) => void;
  goal: DailyGoal;
  onChangeGoal: (goal: DailyGoal) => void;
}

const DAY_BUTTONS: Array<{ day: Weekday; label: string }> = [
  { day: 1, label: 'M' },
  { day: 2, label: 'T' },
  { day: 3, label: 'W' },
  { day: 4, label: 'T' },
  { day: 5, label: 'F' },
  { day: 6, label: 'S' },
  { day: 0, label: 'S' }
];

const PRESETS: Array<{ label: string; days: Weekday[] }> = [
  { label: 'Every day', days: ALL_DAYS },
  { label: 'Weekdays', days: WEEKDAYS_MON_FRI },
  { label: 'Weekends', days: WEEKEND_DAYS }
];

const sameDays = (a: readonly Weekday[], b: readonly Weekday[]) =>
  a.length === b.length && a.every((d) => b.includes(d));

export const ScheduleGoalFields: React.FC<ScheduleGoalFieldsProps> = ({ days, onChangeDays, goal, onChangeGoal }) => {
  const toggleDay = (day: Weekday) => {
    triggerHaptic('selection');
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
    onChangeDays((next as Weekday[]).sort());
  };

  const setKind = (kind: DailyGoal['kind']) => {
    triggerHaptic('selection');
    if (kind === goal.kind) return;
    if (kind === 'check') onChangeGoal({ kind: 'check' });
    else if (kind === 'count') onChangeGoal({ kind: 'count', target: 8, unit: 'times' });
    else onChangeGoal({ kind: 'steps', steps: [{ id: 's1', label: 'Step 1' }, { id: 's2', label: 'Step 2' }] });
  };

  const inputClass =
    'h-12 px-4 rounded-2xl text-[15px] bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500';

  return (
    <div className="space-y-6">
      {/* Schedule */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">Days</h3>
          <span className="text-sm font-medium text-teal-700 dark:text-teal-400">
            {days.length === 0 ? 'Pick at least one day' : describeDays(days)}
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Days of the week">
          {DAY_BUTTONS.map(({ day, label }) => {
            const on = days.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                aria-pressed={on}
                aria-label={['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day]}
                className={`h-11 rounded-full text-sm font-semibold transition cursor-pointer ${
                  on
                    ? 'bg-teal-600 dark:bg-teal-500 text-white'
                    : 'bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                onChangeDays([...p.days]);
              }}
              aria-pressed={sameDays(days, p.days)}
              className={`h-9 px-3.5 rounded-full text-sm font-medium cursor-pointer ${
                sameDays(days, p.days)
                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 ring-1 ring-teal-600/40'
                  : 'bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="text-[13px] text-slate-500 dark:text-slate-400">Days you don't pick are rest days. They never break your streak.</p>
      </section>

      {/* Daily goal */}
      <section className="space-y-3">
        <h3 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">Daily goal</h3>
        <div role="radiogroup" aria-label="Goal type" className="grid grid-cols-3 gap-1 p-1 rounded-full bg-slate-200/60 dark:bg-slate-800">
          {(
            [
              ['check', 'Tick'],
              ['count', 'Number'],
              ['steps', 'Steps']
            ] as const
          ).map(([kind, label]) => (
            <button
              key={kind}
              type="button"
              onClick={() => setKind(kind)}
              role="radio"
              aria-checked={goal.kind === kind}
              className={`h-10 rounded-full text-sm font-semibold cursor-pointer transition-colors ${
                goal.kind === kind ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {goal.kind === 'count' && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={999}
              value={goal.target}
              onChange={(e) => onChangeGoal({ ...goal, target: Math.max(1, Math.min(999, Number(e.target.value) || 1)) })}
              className={`${inputClass} w-20`}
              aria-label="Daily target"
            />
            <input
              type="text"
              value={goal.unit}
              maxLength={24}
              onChange={(e) => onChangeGoal({ ...goal, unit: e.target.value })}
              placeholder="glasses, pages, minutes…"
              className={`${inputClass} flex-1`}
              aria-label="Unit"
            />
          </div>
        )}

        {goal.kind === 'steps' && (
          <div className="space-y-2">
            {goal.steps.map((step, i) => (
              <div key={step.id} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={step.label}
                  maxLength={40}
                  onChange={(e) =>
                    onChangeGoal({
                      ...goal,
                      steps: goal.steps.map((s) => (s.id === step.id ? { ...s, label: e.target.value } : s))
                    })
                  }
                  className={`${inputClass} flex-1`}
                  aria-label={`Step ${i + 1}`}
                />
                <button
                  type="button"
                  disabled={goal.steps.length <= 1}
                  onClick={() => onChangeGoal({ ...goal, steps: goal.steps.filter((s) => s.id !== step.id) })}
                  className="w-11 h-11 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 disabled:opacity-30 cursor-pointer"
                  aria-label={`Remove step ${i + 1}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={goal.steps.length >= 12}
                onClick={() => {
                  let n = goal.steps.length + 1;
                  while (goal.steps.some((s) => s.id === `s${n}`)) n++;
                  onChangeGoal({ ...goal, steps: [...goal.steps, { id: `s${n}`, label: `Step ${goal.steps.length + 1}` }] });
                }}
                className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full text-sm font-medium bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add step
              </button>
              <button
                type="button"
                onClick={() => onChangeGoal({ kind: 'steps', steps: PRAYER_STEPS.map((s) => ({ ...s })) })}
                className="h-9 px-3.5 rounded-full text-sm font-medium bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Use the 5 daily prayers
              </button>
            </div>
          </div>
        )}
        <p className="text-[13px] text-slate-500 dark:text-slate-400">
          {goal.kind === 'check'
            ? 'One tap marks the day done.'
            : goal.kind === 'count'
              ? 'The day counts once you reach the number.'
              : 'The day counts once every step is ticked.'}
        </p>
      </section>
    </div>
  );
};
