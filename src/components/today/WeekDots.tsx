import type React from 'react';
import type { DotState } from '../../domain/today';

const DOT_CLASS: Record<DotState, string> = {
  done: 'bg-teal-600 dark:bg-teal-400',
  missed: 'bg-slate-300 dark:bg-slate-600',
  rest: 'w-1.5 h-0.5 rounded-full bg-slate-300 dark:bg-slate-700',
  frozen: 'bg-sky-300 dark:bg-sky-700',
  future: 'border border-slate-300 dark:border-slate-600',
  'before-start': 'bg-transparent'
};

const DOT_LABEL: Record<DotState, string> = {
  done: 'done',
  missed: 'missed',
  rest: 'rest day',
  frozen: 'sick day',
  future: 'not yet',
  'before-start': 'before this habit started'
};

interface WeekDotsProps {
  states: DotState[];
  labels: string[]; // e.g. M T W T F S S
  selectedIndex?: number;
}

/** A quiet row of 7 dots for this week's days on a habit card. */
export const WeekDots: React.FC<WeekDotsProps> = ({ states, labels, selectedIndex }) => (
  <ol className="flex items-center gap-2" aria-label="This week">
    {states.map((state, i) => (
      <li key={i} className="flex flex-col items-center gap-1" aria-label={`${labels[i]}: ${DOT_LABEL[state]}`}>
        <span
          className={`flex items-center justify-center w-3 h-3 rounded-full ${
            i === selectedIndex ? 'ring-1 ring-offset-1 ring-slate-400 dark:ring-slate-500 ring-offset-white dark:ring-offset-slate-900' : ''
          }`}
        >
          <span className={state === 'rest' ? DOT_CLASS.rest : `w-2 h-2 rounded-full ${DOT_CLASS[state]}`} />
        </span>
        <span className="text-[10px] leading-none font-medium text-slate-400 dark:text-slate-500" aria-hidden="true">
          {labels[i]}
        </span>
      </li>
    ))}
  </ol>
);
