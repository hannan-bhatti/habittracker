import type React from 'react';
import { Check } from 'lucide-react';

interface ProgressRingProps {
  done: number;
  total: number;
  size?: number;
  /** Plays the gentle day-complete pulse when this key changes to a new value. */
  celebrateKey?: number;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({ done, total, size = 64, celebrateKey }) => {
  const stroke = 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = total > 0 ? Math.min(1, done / total) : 0;
  const complete = total > 0 && done >= total;

  return (
    <div
      key={celebrateKey}
      className={`relative shrink-0 ${celebrateKey ? 'animate-ring-glow' : ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={total > 0 ? `${done} of ${total} done` : 'Nothing scheduled'}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-slate-200 dark:stroke-slate-800" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="stroke-teal-600 dark:stroke-teal-400 transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {complete ? (
          <Check className="w-6 h-6 text-teal-600 dark:text-teal-400 stroke-[2.5] animate-tick" />
        ) : (
          <span className="text-sm font-bold tabular-nums text-slate-700 dark:text-slate-200">
            {done}/{total}
          </span>
        )}
      </div>
    </div>
  );
};
