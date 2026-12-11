import type React from 'react';
import { useMemo } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import type { DayInfo, EnrichedHabit } from '../../types/habit';
import { entryLockReason, isFrozen, type LockReason } from '../../domain/habits';
import { sortTodayCards, weekDotStates } from '../../domain/today';
import { HabitCard } from './HabitCard';
import { TodayHeader } from './TodayHeader';
import { WeekNavigator } from '../WeekNavigator';
import { DailyReflectionCard } from '../DailyReflectionCard';
import { FreezeCard } from '../FreezeCard';

const DOT_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

interface TodayViewProps {
  habits: EnrichedHabit[]; // active (not archived)
  totalHabitCount: number;
  weekDays: DayInfo[];
  weekOffset: number;
  selectedDateStr: string;
  todayKey: string;
  freezes: string[];
  overallStreak: number;
  dayDone: number;
  dayTotal: number;
  dayCompletionRates: Record<string, number>;
  celebrateKey?: number;
  journalText: string;
  onSelectDate: (dateStr: string) => void;
  onChangeWeekOffset: (offset: number) => void;
  onBackToToday: () => void;
  onToggle: (habitId: string) => void;
  onIncrement: (habitId: string) => void;
  onToggleStep: (habitId: string, stepId: string) => void;
  onOpenEntry: (habitId: string) => void;
  onOpenDetail: (habitId: string) => void;
  onLocked: (reason: LockReason) => void;
  onChangeJournal: (dateStr: string, text: string) => void;
  onToggleFreeze: (dateStr: string) => void;
  onAddHabit: () => void;
  onLoadTemplates: () => void;
}

export const TodayView: React.FC<TodayViewProps> = (p) => {
  const cards = useMemo(() => sortTodayCards(p.habits, p.selectedDateStr), [p.habits, p.selectedDateStr]);
  const byId = useMemo(() => new Map(p.habits.map((h) => [h.id, h])), [p.habits]);
  const frozen = isFrozen(p.freezes, p.selectedDateStr);
  const selectedIndex = p.weekDays.findIndex((d) => d.dateStr === p.selectedDateStr);
  const selectedDay = p.weekDays[selectedIndex];
  const isToday = p.selectedDateStr === p.todayKey;
  const dayLabel = isToday ? 'today' : selectedDay?.full ?? p.selectedDateStr;

  const renderCard = (id: string, variant: 'open' | 'done') => {
    const habit = byId.get(id);
    if (!habit) return null;
    return (
      <HabitCard
        key={id}
        habit={habit}
        dateStr={p.selectedDateStr}
        dayLabel={dayLabel}
        lock={entryLockReason(habit, p.selectedDateStr, p.todayKey)}
        frozen={frozen}
        dots={weekDotStates(habit, p.weekDays, p.todayKey, p.freezes)}
        dotLabels={DOT_LABELS}
        selectedIndex={selectedIndex >= 0 ? selectedIndex : undefined}
        variant={variant}
        onToggle={() => p.onToggle(id)}
        onIncrement={() => p.onIncrement(id)}
        onToggleStep={(stepId) => p.onToggleStep(id, stepId)}
        onOpenEntry={() => p.onOpenEntry(id)}
        onOpenDetail={() => p.onOpenDetail(id)}
        onLocked={p.onLocked}
      />
    );
  };

  return (
    <div className="space-y-6">
      <TodayHeader
        selectedDateStr={p.selectedDateStr}
        todayKey={p.todayKey}
        done={p.dayDone}
        total={p.dayTotal}
        overallStreak={p.overallStreak}
        isFrozen={frozen}
        celebrateKey={p.celebrateKey}
        onBackToToday={p.onBackToToday}
      />

      <WeekNavigator
        weekDays={p.weekDays}
        selectedDateStr={p.selectedDateStr}
        onSelectDate={p.onSelectDate}
        weekOffset={p.weekOffset}
        onChangeWeekOffset={p.onChangeWeekOffset}
        dayCompletionRates={p.dayCompletionRates}
        frozenDates={p.freezes}
      />

      {p.totalHabitCount === 0 ? (
        <section className="text-center py-10 px-6 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700">
          <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-50">Start with one small habit</h2>
          <p className="mt-2 text-[15px] text-slate-500 dark:text-slate-400">Every day you do it is a vote for who you want to become.</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
            <button
              type="button"
              onClick={p.onAddHabit}
              className="h-12 px-5 rounded-full bg-teal-600 dark:bg-teal-500 text-white font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-5 h-5" /> Add a habit
            </button>
            <button
              type="button"
              onClick={p.onLoadTemplates}
              className="h-12 px-5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> Load starter habits
            </button>
          </div>
        </section>
      ) : (
        <section aria-label="Habits" className="space-y-3">
          {cards.open.length === 0 && cards.done.length === 0 && (
            <div className="py-8 text-center">
              <p className="font-serif text-xl font-semibold text-slate-800 dark:text-slate-100">Rest day</p>
              <p className="text-[15px] text-slate-500 dark:text-slate-400">Nothing is scheduled {isToday ? 'today' : 'on this day'}.</p>
            </div>
          )}
          {cards.open.map((h) => renderCard(h.id, 'open'))}

          {cards.done.length > 0 && (
            <div className="pt-2 space-y-2">
              <h2 className="px-1 text-sm font-semibold text-slate-500 dark:text-slate-400">Done</h2>
              {cards.done.map((h) => renderCard(h.id, 'done'))}
            </div>
          )}

          {cards.resting.length > 0 && (
            <p className="px-1 pt-1 text-[13px] text-slate-400 dark:text-slate-500">
              {cards.resting.length} {cards.resting.length === 1 ? 'habit' : 'habits'} resting {isToday ? 'today' : 'this day'}:{' '}
              {cards.resting.map((h) => h.name).join(', ')}
            </p>
          )}
        </section>
      )}

      {p.totalHabitCount > 0 && (
        <div className="space-y-3">
          <DailyReflectionCard
            selectedDateStr={p.selectedDateStr}
            selectedDisplayDate={selectedDay?.displayDate ?? p.selectedDateStr}
            journalText={p.journalText}
            onChangeJournal={p.onChangeJournal}
          />
          <FreezeCard
            selectedDateStr={p.selectedDateStr}
            selectedLabel={isToday ? 'today' : selectedDay?.full ?? 'this day'}
            todayKey={p.todayKey}
            freezes={p.freezes}
            onToggleFreeze={p.onToggleFreeze}
          />
        </div>
      )}
    </div>
  );
};
