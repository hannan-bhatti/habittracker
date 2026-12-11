import type React from 'react';
import { Plus, Settings } from 'lucide-react';
import { DailyHabitTrackerLogo } from './DailyHabitTrackerLogo';

interface HeaderProps {
  onOpenAddModal: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenAddModal, onOpenSettings }) => (
  <header className="sticky top-0 z-30 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md">
    <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <DailyHabitTrackerLogo size={28} />
        <span className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">Habit Tracker</span>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-11 h-11 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={onOpenAddModal}
          className="w-11 h-11 rounded-full flex items-center justify-center bg-teal-600 dark:bg-teal-500 text-white active:scale-95 transition cursor-pointer"
          aria-label="Add a habit"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>
      </div>
    </div>
  </header>
);
