import type React from 'react';
import type { BadgeItem } from '../../types/habit';

/** Quiet milestones: earned ones in teal, upcoming ones muted with their progress. */
export const MilestoneRow: React.FC<{ badges: BadgeItem[] }> = ({ badges }) => {
  const earned = badges.filter((b) => b.isUnlocked).length;
  return (
    <section aria-label="Milestones">
      <div className="flex items-baseline justify-between px-1 mb-3">
        <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-50">Milestones</h2>
        <span className="text-[13px] text-slate-500 dark:text-slate-400">
          {earned} of {badges.length}
        </span>
      </div>
      <ul className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 snap-x">
        {badges.map((b) => {
          const Icon = b.icon;
          return (
            <li
              key={b.id}
              className="snap-start shrink-0 w-32 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
              aria-label={`${b.title}: ${b.isUnlocked ? 'earned' : b.progressText}`}
            >
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center ${
                  b.isUnlocked ? 'bg-teal-600 dark:bg-teal-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <p className={`mt-2 text-sm font-semibold leading-tight ${b.isUnlocked ? 'text-slate-900 dark:text-slate-50' : 'text-slate-500 dark:text-slate-400'}`}>
                {b.title}
              </p>
              <p className="mt-0.5 text-[12px] leading-snug text-slate-500 dark:text-slate-400">{b.isUnlocked ? b.desc : b.progressText}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
