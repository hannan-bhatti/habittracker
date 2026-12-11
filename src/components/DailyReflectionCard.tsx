import type React from 'react';
import { useId } from 'react';

interface DailyReflectionCardProps {
  selectedDateStr: string;
  selectedDisplayDate: string;
  journalText: string;
  onChangeJournal: (dateStr: string, text: string) => void;
}

export const DailyReflectionCard: React.FC<DailyReflectionCardProps> = ({ selectedDateStr, journalText, onChangeJournal }) => {
  const id = useId();
  return (
    <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
      <label htmlFor={id} className="block font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">
        Reflection
      </label>
      <p className="text-[13px] text-slate-500 dark:text-slate-400 mb-2">One sentence on what went well.</p>
      <textarea
        id={id}
        rows={2}
        value={journalText}
        onChange={(e) => onChangeJournal(selectedDateStr, e.target.value)}
        placeholder="Prayed Fajr on time, calm morning…"
        className="w-full resize-none px-3.5 py-3 rounded-2xl text-[15px] bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500 transition-colors"
      />
    </div>
  );
};
