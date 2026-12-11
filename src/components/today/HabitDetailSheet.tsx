import type React from 'react';
import { Archive, Clock, Link2, MapPin, Pencil, Repeat, Target } from 'lucide-react';
import type { EnrichedHabit } from '../../types/habit';
import { describeDays, describeGoal } from '../../domain/habits';
import { weekDotStates, type DotState } from '../../domain/today';
import { categoryOf } from '../../constants/categories';
import { formatDateKey, parseDateKey } from '../../utils/dateUtils';
import { Sheet } from '../ui/Sheet';

interface HabitDetailSheetProps {
  habit: EnrichedHabit;
  todayKey: string;
  freezes: string[];
  onEdit: () => void;
  onArchive: () => void;
  onClose: () => void;
}

const CELL: Record<DotState, string> = {
  done: 'bg-teal-600 dark:bg-teal-500 text-white',
  missed: 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
  rest: 'text-slate-300 dark:text-slate-700',
  frozen: 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
  future: 'text-slate-400 dark:text-slate-600',
  'before-start': 'text-slate-300 dark:text-slate-700'
};

function monthDays(todayKey: string): { dateStr: string; day: number }[] {
  const t = parseDateKey(todayKey);
  const days: { dateStr: string; day: number }[] = [];
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  for (let d = 1; d <= last; d++) days.push({ dateStr: formatDateKey(new Date(t.getFullYear(), t.getMonth(), d)), day: d });
  return days;
}

const Stat: React.FC<{ label: string; value: number | string }> = ({ label, value }) => (
  <div className="flex-1 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 px-3 py-3">
    <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">{value}</p>
    <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
  </div>
);

const Row: React.FC<{ icon: React.ElementType; children: React.ReactNode }> = ({ icon: Icon, children }) => (
  <li className="flex items-start gap-3 py-2.5 text-sm text-slate-700 dark:text-slate-200">
    <Icon className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
    <span className="min-w-0">{children}</span>
  </li>
);

export const HabitDetailSheet: React.FC<HabitDetailSheetProps> = ({ habit, todayKey, freezes, onEdit, onArchive, onClose }) => {
  const category = categoryOf(habit.category);
  const days = monthDays(todayKey);
  const states = weekDotStates(habit, days, todayKey, freezes);
  const leading = (parseDateKey(days[0].dateStr).getDay() + 6) % 7; // Monday-first
  const monthName = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(parseDateKey(todayKey));
  const anchor = habit.stackedAnchorHabit;

  return (
    <Sheet
      eyebrow={
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: category.dot }} aria-hidden="true" />
          {category.label}
        </span>
      }
      title={habit.name}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onArchive}
            className="h-12 px-4 rounded-full inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-200/70 dark:bg-slate-800 cursor-pointer"
          >
            <Archive className="w-4 h-4" /> Archive
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="flex-1 h-12 rounded-full inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-teal-600 dark:bg-teal-500 cursor-pointer"
          >
            <Pencil className="w-4 h-4" /> Edit habit
          </button>
        </div>
      }
    >
      {habit.identity && (
        <p className="font-serif italic text-lg leading-snug text-slate-700 dark:text-slate-200 mb-4">&ldquo;{habit.identity}&rdquo;</p>
      )}

      <div className="flex gap-2">
        <Stat label="Current streak" value={habit.stats.currentStreak} />
        <Stat label="Best streak" value={habit.stats.longestStreak} />
        <Stat label="Votes" value={habit.stats.totalVotesCast} />
      </div>

      <section className="mt-5" aria-label={`${monthName} history`}>
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">{monthName}</h3>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <span key={i} className="text-[11px] font-medium text-slate-400">
              {d}
            </span>
          ))}
          {Array.from({ length: leading }, (_, i) => (
            <span key={`b${i}`} />
          ))}
          {days.map((d, i) => (
            <span
              key={d.dateStr}
              className={`aspect-square rounded-lg flex items-center justify-center text-xs font-medium tabular-nums ${CELL[states[i]]} ${
                d.dateStr === todayKey ? 'ring-1 ring-slate-400 dark:ring-slate-500' : ''
              }`}
              title={`${d.dateStr}: ${states[i].replace('-', ' ')}`}
            >
              {d.day}
            </span>
          ))}
        </div>
      </section>

      <ul className="mt-5 divide-y divide-slate-200 dark:divide-slate-800">
        <Row icon={Repeat}>{describeDays(habit.days)}</Row>
        <Row icon={Target}>{describeGoal(habit.goal)}</Row>
        {habit.time && <Row icon={Clock}>{habit.time}</Row>}
        {habit.location && <Row icon={MapPin}>{habit.location}</Row>}
        {anchor && (
          <Row icon={Link2}>
            After {anchor.name}
            {anchor.archivedAt && <span className="ml-2 text-xs font-semibold text-amber-700 dark:text-amber-400">(archived)</span>}
          </Row>
        )}
        {habit.note && <Row icon={Pencil}>{habit.note}</Row>}
      </ul>
    </Sheet>
  );
};
