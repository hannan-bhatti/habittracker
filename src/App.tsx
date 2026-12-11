import { useState, useEffect, useMemo, useCallback } from 'react';
import { Flame, Sparkles, Award, Layers, BookOpen, Footprints } from 'lucide-react';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

import type {
  Habit,
  EnrichedHabit,
  DailyChartPoint,
  BadgeItem,
  NotificationConfig,
  ChatMessage,
  CoachSettings,
  CoachSuggestedHabit
} from './types/habit';
import { CATEGORIES } from './constants/categories';
import { getWeekDates, getWeekOffsetForDate, getTodayDateKey } from './utils/dateUtils';
import { triggerHaptic } from './utils/haptics';
import { playCompletionChime, playUncheckTone } from './utils/soundUtils';
import { pushBackHandler } from './utils/backStack';
import {
  applyEntryChange,
  calculateHabitStats,
  calculateIdentitySummaries,
  changeGoal,
  dayMetrics,
  isArchived,
  overallStreak as computeOverallStreak,
  progressOn,
  templateHabits,
  toggleFreeze,
  totalVotes,
  weekVolume,
  type EntryChange,
  type LockReason
} from './domain/habits';
import { resolveTheme, THEME_CHROME, type ThemeSetting } from './domain/theme';
import { planReminders } from './domain/reminders';
import { requestReminderPermission, syncReminders } from './utils/notificationUtils';
import {
  loadHabitsFromStorage,
  saveHabitsToStorage,
  loadFreezesFromStorage,
  saveFreezesToStorage,
  loadJournalsFromStorage,
  saveJournalsToStorage,
  loadNotificationsFromStorage,
  saveNotificationsToStorage,
  loadThemeFromStorage,
  saveThemeToStorage,
  loadCustomIdentitiesFromStorage,
  saveCustomIdentitiesToStorage,
  loadDeletedIdentitiesFromStorage,
  saveDeletedIdentitiesToStorage,
  hydrateNativeStorage,
  loadChatHistoryFromStorage,
  saveChatHistoryToStorage,
  loadCoachSettingsFromStorage,
  saveCoachSettingsToStorage,
  type BackupData
} from './utils/storageUtils';
import { askHabitCoach, COACH_CONSENT_VERSION } from './utils/coachEngine';

import { Header } from './components/Header';
import { BottomNav, type AppTab } from './components/BottomNav';
import { TodayView } from './components/today/TodayView';
import { HabitDetailSheet } from './components/today/HabitDetailSheet';
import { DayEntrySheet } from './components/DayEntrySheet';
import { WeeklyChart } from './components/WeeklyChart';
import { WeekSummaryCard } from './components/progress/WeekSummaryCard';
import { MilestoneRow } from './components/progress/MilestoneRow';
import { IdentityTab } from './components/tabs/IdentityTab';
import { StacksTab } from './components/tabs/StacksTab';
import { HeatmapTab } from './components/tabs/HeatmapTab';
import { CoachChat } from './components/CoachChat';
import { HabitFormSheet } from './components/modals/HabitFormSheet';
import { SettingsScreen } from './components/settings/SettingsScreen';

const LOCK_MESSAGES: Record<LockReason, string> = {
  future: "You can't log a day that hasn't happened yet.",
  'too-old': 'Only today and the past 7 days can be edited.',
  'before-start': "This habit didn't exist yet on that day.",
  archived: "Archived habits can't be edited."
};

function newId(prefix: string): string {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
  return `${prefix}_${rand}`;
}

const systemPrefersDark = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true;

export default function App() {
  // Loaded synchronously from localStorage, then replaced by native storage on hydration
  const [isHydrated, setIsHydrated] = useState(false);
  const [theme, setTheme] = useState<ThemeSetting>(() => loadThemeFromStorage());
  const [systemDark, setSystemDark] = useState<boolean>(systemPrefersDark);
  const resolvedTheme = resolveTheme(theme, systemDark);
  const [notifications, setNotifications] = useState<NotificationConfig>(() => loadNotificationsFromStorage());
  const soundEnabled = notifications.soundEnabled ?? true;

  const [todayKey, setTodayKey] = useState<string>(() => getTodayDateKey());
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => getTodayDateKey());
  const [reminderTick, setReminderTick] = useState(0);

  const [habits, setHabits] = useState<Habit[]>(() => loadHabitsFromStorage());
  const [freezes, setFreezes] = useState<string[]>(() => loadFreezesFromStorage());
  const [dailyJournals, setDailyJournals] = useState<Record<string, string>>(() => loadJournalsFromStorage());
  const [customIdentities, setCustomIdentities] = useState<string[]>(() => loadCustomIdentitiesFromStorage());
  const [deletedIdentities, setDeletedIdentities] = useState<string[]>(() => loadDeletedIdentitiesFromStorage());
  const [preselectedIdentity, setPreselectedIdentity] = useState<string>('');

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => loadChatHistoryFromStorage());
  const [coachSettings, setCoachSettings] = useState<CoachSettings>(() => loadCoachSettingsFromStorage());
  const [isCoachLoading, setIsCoachLoading] = useState<boolean>(false);

  const [toast, setToast] = useState<string | null>(null);
  const [celebrateKey, setCelebrateKey] = useState<number | undefined>(undefined);

  const [isHabitFormOpen, setIsHabitFormOpen] = useState<boolean>(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [detailHabitId, setDetailHabitId] = useState<string | null>(null);
  const [entrySheet, setEntrySheet] = useState<{ habitId: string; dateStr: string } | null>(null);

  // ---------------------------------------------------------------------------
  // Startup: hydrate from native storage while the splash screen is still up
  // ---------------------------------------------------------------------------
  useEffect(() => {
    let isMounted = true;
    const fallback = setTimeout(() => SplashScreen.hide().catch(() => {}), 4000);
    hydrateNativeStorage().then((data) => {
      if (!isMounted) return;
      if (data.habits !== undefined) setHabits(data.habits);
      if (data.freezes !== undefined) setFreezes(data.freezes);
      if (data.journals !== undefined) setDailyJournals(data.journals);
      if (data.notifications !== undefined) setNotifications(data.notifications);
      if (data.theme !== undefined) setTheme(data.theme);
      if (data.customIdentities !== undefined) setCustomIdentities(data.customIdentities);
      if (data.deletedIdentities !== undefined) setDeletedIdentities(data.deletedIdentities);
      if (data.chatHistory !== undefined) setChatMessages(data.chatHistory);
      if (data.coachSettings !== undefined) setCoachSettings(data.coachSettings);
      setIsHydrated(true);
      clearTimeout(fallback);
      SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => {});
    });
    return () => {
      isMounted = false;
      clearTimeout(fallback);
    };
  }, []);

  // Theme: follow the phone unless overridden
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const dark = resolvedTheme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    document.body.classList.toggle('dark', dark);
    const color = THEME_CHROME[resolvedTheme].background;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', color));
    StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color }).catch(() => {});
  }, [resolvedTheme]);

  // Midnight rollover and app resume
  useEffect(() => {
    const checkDateRollover = () => {
      const freshToday = getTodayDateKey();
      setTodayKey((prevToday) => {
        if (freshToday !== prevToday) {
          setSelectedDateStr((prevSelected) => (prevSelected === prevToday ? freshToday : prevSelected));
          return freshToday;
        }
        return prevToday;
      });
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkDateRollover();
        setReminderTick((t) => t + 1);
      }
    };
    window.addEventListener('focus', checkDateRollover);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    const interval = setInterval(checkDateRollover, 60_000);
    return () => {
      window.removeEventListener('focus', checkDateRollover);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(interval);
    };
  }, []);

  // Persistence (only after hydration, so startup never overwrites native data)
  useEffect(() => {
    if (isHydrated) saveHabitsToStorage(habits);
  }, [habits, isHydrated]);
  useEffect(() => {
    if (isHydrated) saveFreezesToStorage(freezes);
  }, [freezes, isHydrated]);
  useEffect(() => {
    if (isHydrated) saveJournalsToStorage(dailyJournals);
  }, [dailyJournals, isHydrated]);
  useEffect(() => {
    if (isHydrated) saveNotificationsToStorage(notifications);
  }, [notifications, isHydrated]);
  useEffect(() => {
    if (isHydrated) saveThemeToStorage(theme);
  }, [theme, isHydrated]);
  useEffect(() => {
    if (isHydrated) saveChatHistoryToStorage(chatMessages);
  }, [chatMessages, isHydrated]);
  useEffect(() => {
    if (isHydrated) saveCoachSettingsToStorage(coachSettings);
  }, [coachSettings, isHydrated]);
  useEffect(() => {
    if (isHydrated) saveCustomIdentitiesToStorage(customIdentities);
  }, [customIdentities, isHydrated]);
  useEffect(() => {
    if (isHydrated) saveDeletedIdentitiesToStorage(deletedIdentities);
  }, [deletedIdentities, isHydrated]);

  // Reminders: replanned when anything reminder-relevant changes; the adapter skips identical plans
  useEffect(() => {
    if (!isHydrated) return;
    const plan = planReminders({ habits, config: notifications, now: new Date(), freezes });
    void syncReminders(plan);
  }, [habits, notifications, freezes, todayKey, reminderTick, isHydrated]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  const goToTab = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  }, []);

  // Android back: from another tab, return to Today
  useEffect(() => {
    if (activeTab === 'today') return;
    return pushBackHandler(() => goToTab('today'));
  }, [activeTab, goToTab]);

  // ---------------------------------------------------------------------------
  // Derived data
  // ---------------------------------------------------------------------------
  const weekDays = useMemo(() => getWeekDates(weekOffset, todayKey), [weekOffset, todayKey]);
  const activeHabits = useMemo(() => habits.filter((h) => !isArchived(h)), [habits]);

  const enrichedAll = useMemo(() => {
    const habitMap = new Map(habits.map((h) => [h.id, h]));
    return habits.map(
      (h): EnrichedHabit => ({
        ...h,
        stats: calculateHabitStats(h, weekDays, todayKey, freezes),
        stackedAnchorHabit: h.stackedOnHabitId ? habitMap.get(h.stackedOnHabitId) : undefined
      })
    );
  }, [habits, weekDays, todayKey, freezes]);
  const enrichedActive = useMemo(() => enrichedAll.filter((h) => !isArchived(h)), [enrichedAll]);

  // Archived habits keep casting their past votes
  const identitySummaries = useMemo(() => calculateIdentitySummaries(enrichedAll, customIdentities), [enrichedAll, customIdentities]);

  const habitStacksChains = useMemo(() => {
    const anchorMap = new Map<string, EnrichedHabit[]>();
    enrichedActive.forEach((sh) => {
      if (sh.stackedAnchorHabit) {
        const arr = anchorMap.get(sh.stackedAnchorHabit.id) || [];
        arr.push(sh);
        anchorMap.set(sh.stackedAnchorHabit.id, arr);
      }
    });
    const chains: Array<{ anchor: Habit; stacked: EnrichedHabit[] }> = [];
    anchorMap.forEach((stacked, anchorId) => {
      const anchor = habits.find((h) => h.id === anchorId);
      if (anchor) chains.push({ anchor, stacked });
    });
    return chains;
  }, [enrichedActive, habits]);

  const overallStreak = useMemo(() => computeOverallStreak(habits, todayKey, freezes), [habits, todayKey, freezes]);
  const selectedMetrics = useMemo(() => dayMetrics(habits, selectedDateStr, freezes), [habits, selectedDateStr, freezes]);

  const weekData = useMemo(() => {
    const dailyChartData: DailyChartPoint[] = weekDays.map((d) => {
      const m = dayMetrics(habits, d.dateStr, freezes);
      return {
        day: d.label,
        fullDay: d.full,
        date: d.displayDate,
        dateStr: d.dateStr,
        percentage: m.pct,
        completed: m.met,
        total: m.active,
        isSelected: d.dateStr === selectedDateStr,
        isFuture: d.isFuture,
        isFrozen: m.frozen
      };
    });
    const volume = weekVolume(habits, weekDays, todayKey, freezes);
    const bestHabit =
      [...enrichedActive]
        .filter((h) => h.stats.completedThisWeek > 0)
        .sort((a, b) => b.stats.completionRateThisWeek - a.stats.completionRateThisWeek || b.stats.currentStreak - a.stats.currentStreak)[0] || null;
    const rates: Record<string, number> = {};
    dailyChartData.forEach((d) => {
      rates[d.dateStr] = d.percentage;
    });
    return { dailyChartData, volume, bestHabit, rates };
  }, [habits, weekDays, selectedDateStr, enrichedActive, todayKey, freezes]);

  const badges: BadgeItem[] = useMemo(() => {
    const lifetime = habits.reduce((acc, h) => acc + totalVotes(h), 0);
    const journalCount = Object.values(dailyJournals).filter((j) => j && j.trim().length > 0).length;
    const stackedCount = activeHabits.filter((h) => h.stackedOnHabitId).length;
    const pct = (v: number, max: number) => Math.min(100, Math.round((v / max) * 100));
    return [
      { id: 'b1', title: 'First step', desc: 'First goal met', icon: Footprints, isUnlocked: lifetime >= 1, progressText: `${Math.min(1, lifetime)} of 1`, progressPct: pct(lifetime, 1) },
      { id: 'b2', title: '3 full days', desc: 'Every habit, 3 days running', icon: Flame, isUnlocked: overallStreak >= 3, progressText: `${Math.min(3, overallStreak)} of 3 days`, progressPct: pct(overallStreak, 3) },
      { id: 'b3', title: 'A full week', desc: 'Every habit, 7 days running', icon: Award, isUnlocked: overallStreak >= 7, progressText: `${Math.min(7, overallStreak)} of 7 days`, progressPct: pct(overallStreak, 7) },
      { id: 'b4', title: 'Stacker', desc: 'Two habits stacked', icon: Layers, isUnlocked: stackedCount >= 2, progressText: `${Math.min(2, stackedCount)} of 2 stacks`, progressPct: pct(stackedCount, 2) },
      { id: 'b5', title: 'Fifty votes', desc: '50 goals met', icon: Sparkles, isUnlocked: lifetime >= 50, progressText: `${Math.min(50, lifetime)} of 50 votes`, progressPct: pct(lifetime, 50) },
      { id: 'b6', title: 'Reflective', desc: 'Three reflections written', icon: BookOpen, isUnlocked: journalCount >= 3, progressText: `${Math.min(3, journalCount)} of 3 notes`, progressPct: pct(journalCount, 3) }
    ];
  }, [habits, activeHabits, overallStreak, dailyJournals]);

  // ---------------------------------------------------------------------------
  // Check-ins
  // ---------------------------------------------------------------------------
  const applyChange = (habitId: string, dateStr: string, change: EntryChange) => {
    const habit = habits.find((h) => h.id === habitId);
    if (!habit) return;
    const result = applyEntryChange(habit, dateStr, change, todayKey);
    if (!result.ok) {
      if (result.reason !== 'invalid') showToast(LOCK_MESSAGES[result.reason]);
      return;
    }
    const nextHabits = habits.map((h) => (h.id === habitId ? result.habit : h));
    setHabits(nextHabits);

    // Side effects run once per tap, outside any state updater
    if (!result.wasMet && result.isMet) {
      const before = dayMetrics(habits, dateStr, freezes);
      const after = dayMetrics(nextHabits, dateStr, freezes);
      const dayComplete = after.active > 0 && after.met === after.active && before.met < before.active;
      if (dayComplete) {
        triggerHaptic('success');
        playCompletionChime(soundEnabled);
        setCelebrateKey(Date.now());
        showToast(dateStr === todayKey ? 'Every habit done today. Well done.' : 'Every habit done that day.');
      } else {
        triggerHaptic('light');
        playCompletionChime(soundEnabled);
      }
    } else if (result.wasMet && !result.isMet) {
      triggerHaptic('light');
      playUncheckTone(soundEnabled);
    } else {
      triggerHaptic('selection');
    }
  };

  const handleToggleFreeze = (dateStr: string) => {
    const result = toggleFreeze(freezes, dateStr, todayKey);
    if (!result.ok) {
      showToast(result.reason === 'limit' ? "You've used both sick days this month." : LOCK_MESSAGES['too-old']);
      return;
    }
    triggerHaptic('selection');
    setFreezes(result.freezes);
    showToast(result.frozen ? 'Sick day set. Your streaks are safe.' : 'Sick day removed.');
  };

  // ---------------------------------------------------------------------------
  // Identities
  // ---------------------------------------------------------------------------
  const handleAddCustomIdentity = (identity: string) => {
    const trimmed = identity.trim();
    if (!trimmed) return;
    setCustomIdentities((prev) => (prev.includes(trimmed) ? prev : [trimmed, ...prev]));
    setDeletedIdentities((prev) => prev.filter((id) => id !== trimmed));
  };

  const handleDeleteIdentity = (identity: string) => {
    const trimmed = identity.trim();
    if (!trimmed) return;
    setDeletedIdentities((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setCustomIdentities((prev) => prev.filter((id) => id !== trimmed));
    setHabits((prev) => prev.map((h) => (h.identity === trimmed ? { ...h, identity: undefined } : h)));
    if (preselectedIdentity === trimmed) setPreselectedIdentity('');
    showToast('Identity removed.');
  };

  // ---------------------------------------------------------------------------
  // Coach
  // ---------------------------------------------------------------------------
  const handleCoachSendMessage = async (text: string) => {
    const history = chatMessages;
    const userMsg: ChatMessage = { id: newId('msg'), role: 'user', content: text, timestamp: new Date().toISOString() };
    setChatMessages((prev) => [...prev, userMsg]);
    setIsCoachLoading(true);
    try {
      const reply = await askHabitCoach({
        prompt: text,
        history,
        identities: identitySummaries,
        habits: enrichedActive,
        overallStreak,
        journals: dailyJournals,
        settings: coachSettings
      });
      setChatMessages((prev) => [
        ...prev,
        {
          id: newId('msg'),
          role: 'assistant',
          content: reply.content,
          timestamp: new Date().toISOString(),
          source: reply.source,
          offlineReason: reply.offlineReason,
          suggestedHabit: reply.suggestedHabit
        }
      ]);
    } catch {
      showToast('Could not reach the coach right now.');
    } finally {
      setIsCoachLoading(false);
    }
  };

  const handleQuickAddSuggestedHabit = (suggested: CoachSuggestedHabit, messageId: string) => {
    triggerHaptic('success');
    const anchorOk = suggested.stackedOnHabitId && activeHabits.some((h) => h.id === suggested.stackedOnHabitId);
    const newHabit: Habit = {
      id: newId('h'),
      name: suggested.name,
      category: suggested.category,
      identity: suggested.identity,
      days: [...suggested.days],
      goal: suggested.goal,
      entries: {},
      priorStreak: 0,
      priorBestStreak: 0,
      note: suggested.note,
      time: suggested.time,
      location: suggested.location,
      stackedOnHabitId: anchorOk ? suggested.stackedOnHabitId : undefined,
      createdAt: new Date().toISOString()
    };
    setHabits((prev) => [newHabit, ...prev]);
    setChatMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, habitAdded: true } : m)));
    showToast(`Added "${suggested.name}".`);
  };

  const handleAskCoachAboutIdentity = (identity: string) => {
    goToTab('coach');
    void handleCoachSendMessage(`How can I reinforce my identity "${identity}" and build consistent daily evidence?`);
  };

  // ---------------------------------------------------------------------------
  // Habit CRUD
  // ---------------------------------------------------------------------------
  const handleOpenAddForm = (identity?: string) => {
    triggerHaptic('selection');
    setEditingHabit(null);
    setPreselectedIdentity(identity || '');
    setIsHabitFormOpen(true);
  };

  const handleOpenEditForm = (habit: Habit) => {
    triggerHaptic('selection');
    setEditingHabit(habit);
    setIsHabitFormOpen(true);
  };

  const handleSaveHabit = (data: Partial<Habit>) => {
    if (editingHabit) {
      setHabits((prev) =>
        prev.map((h) => {
          if (h.id !== editingHabit.id) return h;
          const withGoal = data.goal ? changeGoal(h, data.goal) : h;
          return {
            ...withGoal,
            name: data.name || h.name,
            category: data.category || h.category,
            identity: data.identity,
            time: data.time ?? h.time,
            location: data.location ?? h.location,
            stackedOnHabitId: data.stackedOnHabitId,
            days: data.days && data.days.length ? data.days : h.days,
            note: data.note ?? h.note
          };
        })
      );
      showToast('Changes saved.');
    } else {
      const newHabit: Habit = {
        id: newId('h'),
        name: data.name || 'New habit',
        category: data.category || 'Personal',
        identity: data.identity,
        days: data.days && data.days.length ? data.days : [0, 1, 2, 3, 4, 5, 6],
        goal: data.goal || { kind: 'check' },
        entries: {},
        priorStreak: 0,
        priorBestStreak: 0,
        note: data.note || '',
        time: data.time ?? '',
        location: data.location ?? '',
        stackedOnHabitId: data.stackedOnHabitId,
        createdAt: new Date().toISOString()
      };
      setHabits((prev) => [newHabit, ...prev]);
      showToast(`Added "${newHabit.name}".`);
    }
    setIsHabitFormOpen(false);
    setPreselectedIdentity('');
  };

  const handleArchiveHabit = (id: string) => {
    const habit = habits.find((h) => h.id === id);
    setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, archivedAt: new Date().toISOString() } : h)));
    setDetailHabitId(null);
    if (habit) showToast(`Archived "${habit.name}". Its history is kept.`);
  };

  const handleRestoreHabit = (id: string) => {
    triggerHaptic('selection');
    setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, archivedAt: undefined } : h)));
    showToast('Habit restored.');
  };

  const handleDeleteForever = (id: string) => {
    triggerHaptic('warning');
    setHabits((prev) => prev.filter((h) => h.id !== id).map((h) => (h.stackedOnHabitId === id ? { ...h, stackedOnHabitId: undefined } : h)));
    showToast('Habit deleted permanently.');
  };

  const handleLoadTemplates = () => {
    triggerHaptic('success');
    setHabits(templateHabits(new Date().toISOString()));
    setFreezes([]);
    showToast('Loaded the starter habits. They start with no check-ins.');
  };

  const handleSaveNotifications = async (cfg: NotificationConfig) => {
    setNotifications(cfg);
    if (!cfg.enabled) {
      await syncReminders([], true);
      showToast('Notifications turned off.');
      return;
    }
    const granted = await requestReminderPermission();
    if (!granted) {
      showToast('Notifications are blocked. Allow them for Habit Tracker in Android settings.');
      return;
    }
    const result = await syncReminders(planReminders({ habits, config: cfg, now: new Date(), freezes }), true);
    showToast(result === 'scheduled' ? 'Reminders scheduled for your habit days.' : 'Reminder settings saved.');
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  const sheetHabit = entrySheet ? habits.find((h) => h.id === entrySheet.habitId) : undefined;
  const sheetDay = entrySheet ? weekDays.find((d) => d.dateStr === entrySheet.dateStr) : undefined;
  const detailHabit = detailHabitId ? enrichedAll.find((h) => h.id === detailHabitId) : undefined;
  const backupData: BackupData = { habits, journals: dailyJournals, freezes, customIdentities, deletedIdentities };

  if (!isHydrated) return null;

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-28 antialiased">
      {toast && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] w-max max-w-[92vw] text-center px-4 py-2.5 rounded-full bg-slate-900 dark:bg-slate-100 text-slate-50 dark:text-slate-900 text-sm font-medium shadow-lg animate-fade-up"
        >
          {toast}
        </div>
      )}

      <Header onOpenAddModal={() => handleOpenAddForm()} onOpenSettings={() => setIsSettingsOpen(true)} />

      <main className="max-w-xl mx-auto px-4 pt-3 space-y-6">
        {activeTab === 'today' && (
          <TodayView
            habits={enrichedActive}
            totalHabitCount={activeHabits.length}
            weekDays={weekDays}
            weekOffset={weekOffset}
            selectedDateStr={selectedDateStr}
            todayKey={todayKey}
            freezes={freezes}
            overallStreak={overallStreak}
            dayDone={selectedMetrics.met}
            dayTotal={selectedMetrics.active}
            dayCompletionRates={weekData.rates}
            celebrateKey={celebrateKey}
            journalText={dailyJournals[selectedDateStr] || ''}
            onSelectDate={setSelectedDateStr}
            onChangeWeekOffset={(offset) => {
              setWeekOffset(offset);
              const days = getWeekDates(offset, todayKey);
              setSelectedDateStr((days.find((d) => d.isToday) ?? days[0]).dateStr);
            }}
            onBackToToday={() => {
              setWeekOffset(0);
              setSelectedDateStr(todayKey);
            }}
            onToggle={(id) => applyChange(id, selectedDateStr, { type: 'toggle' })}
            onIncrement={(id) => {
              const h = habits.find((x) => x.id === id);
              if (h) applyChange(id, selectedDateStr, { type: 'count', value: progressOn(h, selectedDateStr) + 1 });
            }}
            onToggleStep={(id, stepId) => applyChange(id, selectedDateStr, { type: 'step', stepId })}
            onOpenEntry={(id) => setEntrySheet({ habitId: id, dateStr: selectedDateStr })}
            onOpenDetail={(id) => setDetailHabitId(id)}
            onLocked={(reason) => showToast(LOCK_MESSAGES[reason])}
            onChangeJournal={(dateStr, text) => setDailyJournals((prev) => ({ ...prev, [dateStr]: text }))}
            onToggleFreeze={handleToggleFreeze}
            onAddHabit={() => handleOpenAddForm()}
            onLoadTemplates={handleLoadTemplates}
          />
        )}

        {activeTab === 'progress' && (
          <div className="space-y-6">
            <h1 className="font-serif text-[32px] leading-tight font-semibold text-slate-900 dark:text-slate-50">Progress</h1>
            <WeekSummaryCard
              met={weekData.volume.met}
              possible={weekData.volume.possible}
              pct={weekData.volume.pct}
              overallStreak={overallStreak}
              bestHabit={weekData.bestHabit}
              isCurrentWeek={weekOffset === 0}
            />
            <HeatmapTab
              habits={habits}
              freezes={freezes}
              todayKey={todayKey}
              onSelectDate={(dateStr) => {
                setWeekOffset(getWeekOffsetForDate(dateStr, todayKey));
                setSelectedDateStr(dateStr);
                goToTab('today');
              }}
            />
            <WeeklyChart chartData={weekData.dailyChartData} isDarkMode={resolvedTheme === 'dark'} />
            <MilestoneRow badges={badges} />
          </div>
        )}

        {activeTab === 'identity' && (
          <div className="space-y-8">
            <IdentityTab
              identities={identitySummaries}
              onOpenAddModalWithCategory={(_catId, identity) => handleOpenAddForm(identity)}
              onAddCustomIdentity={(identity) => {
                handleAddCustomIdentity(identity);
                showToast('Identity saved.');
              }}
              onDeleteIdentity={handleDeleteIdentity}
              onAskCoachAboutIdentity={handleAskCoachAboutIdentity}
            />
            <StacksTab chains={habitStacksChains} onOpenAddModal={() => handleOpenAddForm()} />
          </div>
        )}

        {activeTab === 'coach' && (
          <CoachChat
            identities={identitySummaries}
            habits={enrichedActive}
            overallStreak={overallStreak}
            chatMessages={chatMessages}
            coachSettings={coachSettings}
            onSendMessage={handleCoachSendMessage}
            onClearHistory={() => {
              triggerHaptic('light');
              setChatMessages([]);
              showToast('Conversation cleared.');
            }}
            onUpdateSettings={(s) => {
              setCoachSettings(s);
              showToast('Coach settings saved.');
            }}
            onGrantConsent={() => {
              triggerHaptic('success');
              setCoachSettings((s) => ({ ...s, consentVersion: COACH_CONSENT_VERSION, consentAt: new Date().toISOString() }));
              showToast(coachSettings.apiKey ? 'Cloud AI on.' : 'Cloud AI allowed. Add your Groq key in coach settings.');
            }}
            onDeclineConsent={() => {
              setCoachSettings((s) => ({ ...s, provider: 'local-only' }));
              showToast('The offline coach will answer. Nothing leaves your phone.');
            }}
            onWithdrawConsent={() => {
              setCoachSettings((s) => ({ ...s, provider: 'local-only', consentVersion: undefined, consentAt: undefined }));
              showToast('Stopped sharing with Groq. The offline coach will answer.');
            }}
            onQuickAddHabit={handleQuickAddSuggestedHabit}
            isLoading={isCoachLoading}
          />
        )}
      </main>

      <BottomNav active={activeTab} onChange={goToTab} />

      {sheetHabit && entrySheet && (
        <DayEntrySheet
          habit={sheetHabit}
          dateStr={entrySheet.dateStr}
          dayLabel={sheetDay ? `${sheetDay.full} ${sheetDay.displayDate}` : entrySheet.dateStr}
          onSetCount={(value) => applyChange(sheetHabit.id, entrySheet.dateStr, { type: 'count', value })}
          onToggleStep={(stepId) => applyChange(sheetHabit.id, entrySheet.dateStr, { type: 'step', stepId })}
          onClose={() => setEntrySheet(null)}
        />
      )}

      {detailHabit && (
        <HabitDetailSheet
          habit={detailHabit}
          todayKey={todayKey}
          freezes={freezes}
          onClose={() => setDetailHabitId(null)}
          onArchive={() => handleArchiveHabit(detailHabit.id)}
          onEdit={() => {
            setDetailHabitId(null);
            handleOpenEditForm(detailHabit);
          }}
        />
      )}

      {isHabitFormOpen && (
        <HabitFormSheet
          onClose={() => {
            setIsHabitFormOpen(false);
            setPreselectedIdentity('');
          }}
          onSaveHabit={handleSaveHabit}
          editingHabit={editingHabit}
          habits={activeHabits}
          categories={CATEGORIES}
          defaultCategory={editingHabit?.category ?? 'Personal'}
          initialIdentity={preselectedIdentity}
          customIdentities={customIdentities}
          deletedIdentities={deletedIdentities}
          onAddCustomIdentity={handleAddCustomIdentity}
        />
      )}

      {isSettingsOpen && (
        <SettingsScreen
          onClose={() => setIsSettingsOpen(false)}
          theme={theme}
          onChangeTheme={(t) => {
            triggerHaptic('selection');
            setTheme(t);
          }}
          soundEnabled={soundEnabled}
          onToggleSound={() => setNotifications((n) => ({ ...n, soundEnabled: !(n.soundEnabled ?? true) }))}
          notifications={notifications}
          onSaveNotifications={(cfg) => void handleSaveNotifications(cfg)}
          habits={habits}
          backupData={backupData}
          onImport={(data) => {
            setHabits(data.habits);
            setDailyJournals(data.journals);
            setFreezes(data.freezes);
            setCustomIdentities(data.customIdentities);
            setDeletedIdentities(data.deletedIdentities);
          }}
          onLoadStarter={handleLoadTemplates}
          onClearAll={() => {
            triggerHaptic('warning');
            setHabits([]);
            setFreezes([]);
            showToast('All habits cleared.');
          }}
          onOpenHabit={(id) => {
            setIsSettingsOpen(false);
            setDetailHabitId(id);
          }}
          onRestoreHabit={handleRestoreHabit}
          onDeleteForever={handleDeleteForever}
          showToast={showToast}
        />
      )}
    </div>
  );
}
