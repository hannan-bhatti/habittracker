import type React from 'react';
import { useMemo, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { CategoryInfo, DailyGoal, Habit, Weekday } from '../../types/habit';
import { ALL_DAYS } from '../../domain/habits';
import { IDENTITY_PRESETS } from '../../constants/identities';
import { triggerHaptic } from '../../utils/haptics';
import { Sheet } from '../ui/Sheet';
import { ScheduleGoalFields } from './ScheduleGoalFields';

interface HabitFormSheetProps {
  onClose: () => void;
  onSaveHabit: (habitData: Partial<Habit>) => void;
  editingHabit: Habit | null;
  habits: Habit[]; // active habits, for stacking
  categories: CategoryInfo[];
  defaultCategory?: string;
  initialIdentity?: string;
  customIdentities?: string[];
  deletedIdentities?: string[];
  onAddCustomIdentity?: (identity: string) => void;
}

const COMMON_PLACES = ['Prayer rug', 'Desk', 'Kitchen', 'Bedroom', 'Living room', 'Outside'];

const fieldClass =
  'w-full h-12 px-4 rounded-2xl text-[15px] bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-teal-500';

const Section: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <section className="pt-6">
    <h3 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">{title}</h3>
    {hint && <p className="text-[13px] text-slate-500 dark:text-slate-400 mb-3">{hint}</p>}
    <div className={hint ? '' : 'mt-3'}>{children}</div>
  </section>
);

const Chip: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode; label?: string }> = ({ on, onClick, children, label }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    aria-label={label}
    className={`min-h-10 px-3.5 py-2 rounded-full text-sm font-medium text-left transition cursor-pointer ${
      on ? 'bg-teal-600 dark:bg-teal-500 text-white' : 'bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
    }`}
  >
    {children}
  </button>
);

export const HabitFormSheet: React.FC<HabitFormSheetProps> = ({
  onClose,
  onSaveHabit,
  editingHabit,
  habits,
  categories,
  defaultCategory = 'Personal',
  initialIdentity = '',
  customIdentities = [],
  deletedIdentities = [],
  onAddCustomIdentity
}) => {
  const [name, setName] = useState(editingHabit?.name ?? '');
  const [category, setCategory] = useState(editingHabit?.category ?? defaultCategory);
  const [days, setDays] = useState<Weekday[]>(editingHabit ? [...editingHabit.days] : [...ALL_DAYS]);
  const [goal, setGoal] = useState<DailyGoal>(editingHabit?.goal ?? { kind: 'check' });
  const [time, setTime] = useState(editingHabit?.time ?? '');
  const [location, setLocation] = useState(editingHabit?.location ?? '');
  const [identity, setIdentity] = useState(editingHabit?.identity ?? initialIdentity);
  const [customIdentity, setCustomIdentity] = useState('');
  const [stackedOn, setStackedOn] = useState(editingHabit?.stackedOnHabitId ?? '');
  const [note, setNote] = useState(editingHabit?.note ?? '');
  const [error, setError] = useState('');

  const identityOptions = useMemo(() => {
    const presets = (IDENTITY_PRESETS[category] ?? IDENTITY_PRESETS.Personal ?? []).filter((s) => !deletedIdentities.includes(s));
    const all = [...customIdentities, ...presets];
    if (identity && !all.includes(identity)) all.unshift(identity);
    return Array.from(new Set(all));
  }, [category, customIdentities, deletedIdentities, identity]);

  // No self-stacking and no two-habit loops
  const anchors = useMemo(
    () => habits.filter((h) => h.id !== editingHabit?.id && (!editingHabit || h.stackedOnHabitId !== editingHabit.id)),
    [habits, editingHabit]
  );

  const addCustomIdentity = () => {
    const trimmed = customIdentity.trim();
    if (!trimmed) return;
    onAddCustomIdentity?.(trimmed);
    setIdentity(trimmed);
    setCustomIdentity('');
  };

  const save = () => {
    if (!name.trim()) {
      setError('Give the habit a name.');
      return;
    }
    if (days.length === 0) {
      setError('Pick at least one day.');
      return;
    }
    const cleanGoal: DailyGoal =
      goal.kind === 'steps'
        ? { kind: 'steps', steps: goal.steps.map((s) => ({ ...s, label: s.label.trim() })).filter((s) => s.label) }
        : goal.kind === 'count'
          ? { ...goal, unit: goal.unit.trim() }
          : goal;
    if (cleanGoal.kind === 'steps' && cleanGoal.steps.length === 0) {
      setError('Name at least one step.');
      return;
    }
    triggerHaptic('success');
    onSaveHabit({
      name: name.trim(),
      category,
      identity: identity.trim() || undefined,
      time,
      location: location.trim(),
      stackedOnHabitId: stackedOn || undefined,
      days,
      goal: cleanGoal,
      note: note.trim()
    });
  };

  return (
    <Sheet
      size="full"
      eyebrow={editingHabit ? 'Edit habit' : 'New habit'}
      title={name.trim() || (editingHabit ? editingHabit.name : 'A small habit')}
      onClose={onClose}
      footer={
        <div className="space-y-2">
          {error && (
            <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
          <button type="button" onClick={save} className="w-full h-12 rounded-full bg-teal-600 dark:bg-teal-500 text-white font-semibold cursor-pointer">
            {editingHabit ? 'Save changes' : 'Add habit'}
          </button>
        </div>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="block">
          <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Name</span>
          <input
            autoFocus={!editingHabit}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="Read 10 pages"
            className={fieldClass}
          />
        </label>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Category">
          {categories.map((c) => (
            <Chip key={c.id} on={category === c.id} onClick={() => setCategory(c.id)}>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: category === c.id ? '#fff' : c.dot }} aria-hidden="true" />
                {c.label}
              </span>
            </Chip>
          ))}
        </div>

        <div className="pt-6">
          <ScheduleGoalFields days={days} onChangeDays={setDays} goal={goal} onChangeGoal={setGoal} />
        </div>

        <Section title="Cue" hint="Optional. A set time and place makes a habit far easier to keep.">
          <div className="flex gap-2">
            <label className="flex-1">
              <span className="sr-only">Time</span>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={fieldClass} aria-label="Time" />
            </label>
            {time && (
              <button
                type="button"
                onClick={() => setTime('')}
                className="h-12 px-4 rounded-2xl text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-200/60 dark:bg-slate-800 cursor-pointer"
              >
                No time
              </button>
            )}
          </div>
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Where? e.g. Desk" aria-label="Place" className={`${fieldClass} mt-2`} />
          <div className="mt-2 flex flex-wrap gap-2">
            {COMMON_PLACES.map((p) => (
              <Chip key={p} on={location === p} onClick={() => setLocation(location === p ? '' : p)}>
                {p}
              </Chip>
            ))}
          </div>
        </Section>

        <Section title="Identity" hint="Optional. Who does this habit make you?">
          <div className="grid gap-2">
            {identityOptions.map((s) => (
              <Chip key={s} on={identity === s} onClick={() => setIdentity(identity === s ? '' : s)}>
                <span className="inline-flex items-start gap-2">
                  {identity === s && <Check className="w-4 h-4 mt-0.5 shrink-0" />}
                  <span className="font-serif italic">{s}</span>
                </span>
              </Chip>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              value={customIdentity}
              onChange={(e) => setCustomIdentity(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomIdentity();
                }
              }}
              placeholder="Write your own: I am someone who…"
              aria-label="Write your own identity"
              className={fieldClass}
            />
            <button
              type="button"
              onClick={addCustomIdentity}
              disabled={!customIdentity.trim()}
              className="w-12 h-12 shrink-0 rounded-2xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              aria-label="Add identity"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </Section>

        {anchors.length > 0 && (
          <Section title="Stack it" hint="Optional. Do this right after a habit you already have.">
            <div className="flex flex-wrap gap-2">
              {anchors.map((h) => (
                <Chip key={h.id} on={stackedOn === h.id} onClick={() => setStackedOn(stackedOn === h.id ? '' : h.id)}>
                  After {h.name}
                </Chip>
              ))}
            </div>
            {stackedOn && (
              <button type="button" onClick={() => setStackedOn('')} className="mt-2 inline-flex items-center gap-1 text-sm text-slate-500 cursor-pointer">
                <X className="w-3.5 h-3.5" /> Remove stack
              </button>
            )}
          </Section>
        )}

        <Section title="Note">
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Lay the mat out the night before"
            aria-label="Note"
            className={`${fieldClass} h-auto py-3 resize-none`}
          />
        </Section>
      </form>
    </Sheet>
  );
};
