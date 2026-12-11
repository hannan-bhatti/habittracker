import type React from 'react';

/** JS Date.getDay() numbering: 0 = Sunday ... 6 = Saturday */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface GoalStep {
  id: string;
  label: string;
}

export type DailyGoal =
  | { kind: 'check' }
  | { kind: 'count'; target: number; unit: string }
  | { kind: 'steps'; steps: GoalStep[] };

export interface DayEntry {
  count?: number; // check: 1, count: 0..n
  stepIds?: string[]; // steps: ids ticked that day
}

export interface Habit {
  id: string;
  name: string;
  category: string;
  identity?: string; // Identity Statement: "I am the type of person who..."
  days: Weekday[]; // scheduled weekdays
  goal: DailyGoal;
  entries: Record<string, DayEntry>; // keyed YYYY-MM-DD
  priorStreak: number; // streak carried in from before the app; ends at first miss
  priorBestStreak: number; // user-stated best before the app (floor only)
  note: string;
  time: string; // "HH:mm"
  location: string;
  stackedOnHabitId?: string;
  createdAt: string; // ISO; local date of this is the habit's start date
  archivedAt?: string; // ISO; habit is inactive from this local date on
}

export interface HabitStats {
  completedThisWeek: number; // scheduled days met this week
  scheduledThisWeek: number; // scheduled (unfrozen) days in the visible week
  completionRateThisWeek: number; // met / scheduled days elapsed so far
  currentStreak: number;
  longestStreak: number;
  isTargetMet: boolean; // every scheduled day of the week met
  totalVotesCast: number; // lifetime days the goal was met
}

export interface EnrichedHabit extends Habit {
  stats: HabitStats;
  stackedAnchorHabit?: Habit;
}

export interface IdentitySummary {
  identity: string;
  category: string;
  totalVotes: number;
  weeklyVotes: number;
  levelName: string;
  levelTier: number; // 1 to 4
  levelProgressPct: number;
  nextTierVotes: number;
  habits: EnrichedHabit[];
}

export interface DayInfo {
  key: string; // "Mon", "Tue", etc.
  label: string; // "Mon"
  full: string; // "Monday"
  dateStr: string; // "YYYY-MM-DD"
  displayDate: string; // "Oct 15"
  dayNumber: number; // 15
  isToday: boolean;
  isFuture: boolean;
}

export interface CategoryInfo {
  id: string;
  label: string;
  icon: React.ElementType;
  badgeClass: string;
  accent: string;
  /** Muted dot colour (CSS colour value) used to tell habits apart on cards. */
  dot: string;
}

export interface DailyChartPoint {
  day: string;
  fullDay: string;
  date: string;
  dateStr: string;
  percentage: number;
  completed: number;
  total: number;
  isSelected: boolean;
  isFuture: boolean;
  isFrozen: boolean;
}

export interface NotificationConfig {
  enabled: boolean;
  morningTime: string;
  eveningTime: string;
  soundEnabled: boolean;
  habitRemindersEnabled?: boolean;
  reminderLeadMinutes?: number; // Advance reminder minutes (e.g. 10m before). Default: 10
  remindAtExactTime?: boolean; // Also alert right at habit start time. Default: true
}

export interface BadgeItem {
  id: string;
  title: string;
  desc: string;
  icon: React.ElementType;
  isUnlocked: boolean;
  progressText: string;
  progressPct: number;
}

export interface CoachSuggestedHabit {
  name: string;
  category: string;
  identity?: string;
  days: Weekday[];
  goal: DailyGoal;
  time: string;
  location: string;
  stackedOnHabitId?: string;
  note: string;
}

export type CoachOfflineReason = 'no-key' | 'no-consent' | 'error' | 'offline-mode';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'cloud-llm' | 'local-coach';
  offlineReason?: CoachOfflineReason;
  suggestedHabit?: CoachSuggestedHabit;
  habitAdded?: boolean;
}

export interface CoachSettings {
  provider: 'groq' | 'local-only';
  apiKey: string; // stored on device only, never in backups
  model: string;
  consentVersion?: number; // version of the data-sharing notice the user accepted
  consentAt?: string;
}
