import type React from 'react';
import { Bot, CalendarCheck, TrendingUp, UserCheck } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

export type AppTab = 'today' | 'progress' | 'identity' | 'coach';

const TABS: Array<{ id: AppTab; label: string; icon: React.ElementType }> = [
  { id: 'today', label: 'Today', icon: CalendarCheck },
  { id: 'progress', label: 'Progress', icon: TrendingUp },
  { id: 'identity', label: 'Identity', icon: UserCheck },
  { id: 'coach', label: 'Coach', icon: Bot }
];

export const BottomNav: React.FC<{ active: AppTab; onChange: (tab: AppTab) => void }> = ({ active, onChange }) => (
  <nav
    className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    aria-label="Main"
  >
    <div className="max-w-xl mx-auto grid grid-cols-4">
      {TABS.map(({ id, label, icon: Icon }) => {
        const on = id === active;
        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              if (!on) triggerHaptic('selection');
              onChange(id);
            }}
            aria-current={on ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              on ? 'text-teal-700 dark:text-teal-300' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <span className={`px-4 py-1 rounded-full transition-colors ${on ? 'bg-teal-100/70 dark:bg-teal-950' : ''}`}>
              <Icon className="w-5 h-5" />
            </span>
            {label}
          </button>
        );
      })}
    </div>
  </nav>
);
