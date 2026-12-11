import type React from 'react';

interface DailyHabitTrackerLogoProps {
  size?: number;
  className?: string;
  /** Kept for API compatibility; the calm mark does not animate. */
  animated?: boolean;
  onClick?: () => void;
}

/** Flat brand mark: an open loop (the daily cycle) closing on a tick. */
const BRAND_MARK_PATHS = {
  loop: 'M40.26 17.72 A16 16 0 1 0 44 28',
  tick: 'M21 28.5 L26 33.5 L36 23'
};

export const DailyHabitTrackerLogo: React.FC<DailyHabitTrackerLogoProps> = ({ size = 40, className = '', onClick }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 56 56"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    onClick={onClick}
    role="img"
    aria-label="Habit Tracker"
    className={`shrink-0 ${onClick ? 'cursor-pointer active:scale-95 transition-transform' : ''} ${className}`}
  >
    <rect width="56" height="56" rx="16" className="fill-teal-600 dark:fill-teal-500" />
    <path d={BRAND_MARK_PATHS.loop} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    <path d={BRAND_MARK_PATHS.tick} stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
