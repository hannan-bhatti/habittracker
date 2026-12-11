import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { Habit, NotificationConfig, ChatMessage, CoachSettings } from '../types/habit';
import { formatDateKey } from './dateUtils';
import { normalizeFreezes, normalizeHabits } from '../domain/habits';
import { migrateThemeSetting, type ThemeSetting } from '../domain/theme';

// v8: days-of-week schedules, daily goals, entries, archive. v7/v6 are read once and migrated.
export const STORAGE_KEY_HABITS = 'habit_tracker_v8_habits';
export const STORAGE_KEY_FREEZES = 'habit_tracker_v8_freezes';
const LEGACY_HABIT_KEYS = ['habit_tracker_v7_habits', 'habit_tracker_v6_habits'];

export const STORAGE_KEY_JOURNALS = 'habit_tracker_v7_journals';
export const STORAGE_KEY_NOTIFS = 'habit_tracker_v7_notifs';
/** Legacy boolean dark flag; read once to seed the theme setting, never deleted. */
export const STORAGE_KEY_DARK = 'habit_dark_teal_v2';
export const STORAGE_KEY_THEME = 'habit_tracker_theme_v1';
export const STORAGE_KEY_CUSTOM_IDENTITIES = 'habit_tracker_custom_identities_v1';
export const STORAGE_KEY_DELETED_IDENTITIES = 'habit_tracker_deleted_identities_v1';
export const STORAGE_KEY_INITIALIZED = 'habit_tracker_initialized_v2';
export const STORAGE_KEY_CHAT_HISTORY = 'habit_tracker_chat_history_v1';
export const STORAGE_KEY_COACH_SETTINGS = 'habit_tracker_coach_settings_v1';
/**
 * The Groq key lives only in WebView localStorage (excluded from Android auto-backup),
 * never in Capacitor Preferences and never in exported backups.
 */
const STORAGE_KEY_COACH_API_KEY = 'habit_tracker_coach_api_key_v1';

export const BACKUP_FORMAT_VERSION = '3.0';

export const INITIAL_COACH_SETTINGS: CoachSettings = {
  provider: 'groq',
  apiKey: '',
  model: 'llama-3.3-70b-versatile'
};

export const INITIAL_NOTIFICATIONS: NotificationConfig = {
  enabled: true,
  morningTime: '07:00',
  eveningTime: '21:30',
  soundEnabled: true,
  habitRemindersEnabled: true,
  reminderLeadMinutes: 10,
  remindAtExactTime: true
};

function writeBoth(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Quota exceeded or storage unavailable
  }
  Preferences.set({ key, value }).catch(() => {});
}

function readJson(raw: string | null): unknown {
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function stringList(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

/** Reads habits from the first key that holds a list: v8, then legacy v7/v6. */
function parseHabitsFrom(read: (key: string) => string | null): Habit[] | undefined {
  for (const key of [STORAGE_KEY_HABITS, ...LEGACY_HABIT_KEYS]) {
    const parsed = readJson(read(key));
    if (Array.isArray(parsed)) return normalizeHabits(parsed, new Date().toISOString());
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Coach settings (pure helpers are exported for tests)
// ---------------------------------------------------------------------------

/** Accepts stored settings in any older shape; providers other than Groq/offline become Groq. */
export function normalizeCoachSettings(raw: unknown, apiKey: string): CoachSettings {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const provider: CoachSettings['provider'] = s.provider === 'local-only' ? 'local-only' : 'groq';
  const model =
    typeof s.model === 'string' && s.model.trim() && !s.model.includes('/') ? s.model.trim() : INITIAL_COACH_SETTINGS.model;
  const consentVersion = Number.isInteger(s.consentVersion) ? (s.consentVersion as number) : undefined;
  return {
    provider,
    apiKey,
    model,
    consentVersion,
    consentAt: consentVersion !== undefined && typeof s.consentAt === 'string' ? s.consentAt : undefined
  };
}

function readCoachApiKey(raw: unknown): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_COACH_API_KEY);
    if (stored) return stored;
  } catch {
    // Ignored
  }
  // Migrate a key that older versions kept inside the settings object
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return typeof s.apiKey === 'string' ? s.apiKey.trim() : '';
}

export function loadCoachSettingsFromStorage(): CoachSettings {
  const raw = readJson(localStorage.getItem(STORAGE_KEY_COACH_SETTINGS));
  return normalizeCoachSettings(raw, readCoachApiKey(raw));
}

export function saveCoachSettingsToStorage(settings: CoachSettings): void {
  const { apiKey, ...rest } = settings;
  writeBoth(STORAGE_KEY_COACH_SETTINGS, JSON.stringify(rest));
  try {
    if (apiKey) localStorage.setItem(STORAGE_KEY_COACH_API_KEY, apiKey);
    else localStorage.removeItem(STORAGE_KEY_COACH_API_KEY);
  } catch {
    // Ignored
  }
}

// ---------------------------------------------------------------------------
// Synchronous loads (initial React state)
// ---------------------------------------------------------------------------

export function loadHabitsFromStorage(): Habit[] {
  try {
    const habits = parseHabitsFrom((k) => localStorage.getItem(k));
    if (habits) return habits;
    if (localStorage.getItem(STORAGE_KEY_INITIALIZED) !== 'true') {
      writeBoth(STORAGE_KEY_INITIALIZED, 'true');
    }
    return [];
  } catch {
    return [];
  }
}

export function saveHabitsToStorage(habits: Habit[]): void {
  writeBoth(STORAGE_KEY_HABITS, JSON.stringify(habits));
  writeBoth(STORAGE_KEY_INITIALIZED, 'true');
}

export function loadFreezesFromStorage(): string[] {
  return normalizeFreezes(readJson(localStorage.getItem(STORAGE_KEY_FREEZES)));
}

export function saveFreezesToStorage(freezes: string[]): void {
  writeBoth(STORAGE_KEY_FREEZES, JSON.stringify(freezes));
}

export function loadJournalsFromStorage(): Record<string, string> {
  const parsed = readJson(localStorage.getItem(STORAGE_KEY_JOURNALS));
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, string>) : {};
}

export function saveJournalsToStorage(journals: Record<string, string>): void {
  writeBoth(STORAGE_KEY_JOURNALS, JSON.stringify(journals));
}

function normalizeNotifications(raw: unknown): NotificationConfig {
  const parsed = (raw && typeof raw === 'object' ? raw : {}) as Partial<NotificationConfig>;
  return {
    ...INITIAL_NOTIFICATIONS,
    ...parsed,
    reminderLeadMinutes: parsed.reminderLeadMinutes ?? 10,
    remindAtExactTime: parsed.remindAtExactTime ?? true
  };
}

export function loadNotificationsFromStorage(): NotificationConfig {
  return normalizeNotifications(readJson(localStorage.getItem(STORAGE_KEY_NOTIFS)));
}

export function saveNotificationsToStorage(cfg: NotificationConfig): void {
  writeBoth(STORAGE_KEY_NOTIFS, JSON.stringify(cfg));
}

export function loadThemeFromStorage(): ThemeSetting {
  return migrateThemeSetting(readJson(localStorage.getItem(STORAGE_KEY_THEME)), readJson(localStorage.getItem(STORAGE_KEY_DARK)));
}

export function saveThemeToStorage(theme: ThemeSetting): void {
  writeBoth(STORAGE_KEY_THEME, JSON.stringify(theme));
}

export function loadCustomIdentitiesFromStorage(): string[] {
  return stringList(readJson(localStorage.getItem(STORAGE_KEY_CUSTOM_IDENTITIES))) ?? [];
}

export function saveCustomIdentitiesToStorage(identities: string[]): void {
  const clean = Array.from(new Set(identities.map((s) => s.trim()).filter(Boolean)));
  writeBoth(STORAGE_KEY_CUSTOM_IDENTITIES, JSON.stringify(clean));
}

export function loadDeletedIdentitiesFromStorage(): string[] {
  return stringList(readJson(localStorage.getItem(STORAGE_KEY_DELETED_IDENTITIES))) ?? [];
}

export function saveDeletedIdentitiesToStorage(identities: string[]): void {
  const clean = Array.from(new Set(identities.map((s) => s.trim()).filter(Boolean)));
  writeBoth(STORAGE_KEY_DELETED_IDENTITIES, JSON.stringify(clean));
}

export function loadChatHistoryFromStorage(): ChatMessage[] {
  const parsed = readJson(localStorage.getItem(STORAGE_KEY_CHAT_HISTORY));
  return Array.isArray(parsed) ? (parsed as ChatMessage[]) : [];
}

export function saveChatHistoryToStorage(messages: ChatMessage[]): void {
  writeBoth(STORAGE_KEY_CHAT_HISTORY, JSON.stringify(messages.slice(-60)));
}

// ---------------------------------------------------------------------------
// Native hydration (Android SharedPreferences is the durable copy)
// ---------------------------------------------------------------------------

export interface HydratedData {
  habits?: Habit[];
  freezes?: string[];
  journals?: Record<string, string>;
  notifications?: NotificationConfig;
  theme?: ThemeSetting;
  customIdentities?: string[];
  deletedIdentities?: string[];
  chatHistory?: ChatMessage[];
  coachSettings?: CoachSettings;
}

/**
 * Reads every stored value from native Preferences, migrates it if needed and
 * mirrors it into localStorage. Old (v7/v6) keys are read but never deleted.
 */
export async function hydrateNativeStorage(): Promise<HydratedData> {
  try {
    const keys = [
      STORAGE_KEY_HABITS,
      ...LEGACY_HABIT_KEYS,
      STORAGE_KEY_FREEZES,
      STORAGE_KEY_JOURNALS,
      STORAGE_KEY_NOTIFS,
      STORAGE_KEY_DARK,
      STORAGE_KEY_THEME,
      STORAGE_KEY_CUSTOM_IDENTITIES,
      STORAGE_KEY_DELETED_IDENTITIES,
      STORAGE_KEY_CHAT_HISTORY,
      STORAGE_KEY_COACH_SETTINGS
    ];
    const values = await Promise.all(keys.map((key) => Preferences.get({ key })));
    const pref = new Map(keys.map((key, i) => [key, values[i].value]));
    const read = (key: string) => pref.get(key) ?? null;
    const out: HydratedData = {};

    const habits = parseHabitsFrom(read);
    if (habits) {
      out.habits = habits;
      saveHabitsToStorage(habits); // writes the v8 copy (migration) to both stores
    }

    const freezes = readJson(read(STORAGE_KEY_FREEZES));
    if (freezes !== undefined) out.freezes = normalizeFreezes(freezes);

    const journals = readJson(read(STORAGE_KEY_JOURNALS));
    if (journals && typeof journals === 'object' && !Array.isArray(journals)) {
      out.journals = journals as Record<string, string>;
    }

    const notifs = readJson(read(STORAGE_KEY_NOTIFS));
    if (notifs !== undefined) out.notifications = normalizeNotifications(notifs);

    const themeRaw = read(STORAGE_KEY_THEME);
    const darkRaw = read(STORAGE_KEY_DARK);
    if (themeRaw !== null || darkRaw !== null) out.theme = migrateThemeSetting(readJson(themeRaw), readJson(darkRaw));

    out.customIdentities = stringList(readJson(read(STORAGE_KEY_CUSTOM_IDENTITIES)));
    out.deletedIdentities = stringList(readJson(read(STORAGE_KEY_DELETED_IDENTITIES)));

    const chat = readJson(read(STORAGE_KEY_CHAT_HISTORY));
    if (Array.isArray(chat)) out.chatHistory = chat as ChatMessage[];

    const coachRaw = readJson(read(STORAGE_KEY_COACH_SETTINGS));
    if (coachRaw !== undefined) {
      out.coachSettings = normalizeCoachSettings(coachRaw, readCoachApiKey(coachRaw));
      saveCoachSettingsToStorage(out.coachSettings); // strips any key out of Preferences
    }

    // Mirror non-habit values into localStorage
    for (const key of keys) {
      const value = read(key);
      if (value !== null && key !== STORAGE_KEY_COACH_SETTINGS && !LEGACY_HABIT_KEYS.includes(key) && key !== STORAGE_KEY_HABITS) {
        try {
          localStorage.setItem(key, value);
        } catch {
          // Ignored
        }
      }
    }
    return out;
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------------------
// Backups
// ---------------------------------------------------------------------------

export interface BackupData {
  habits: Habit[];
  journals: Record<string, string>;
  freezes: string[];
  customIdentities: string[];
  deletedIdentities: string[];
}

/** Builds the backup JSON. Never includes the coach key, coach settings or chat. */
export function serializeBackupData(data: BackupData, nowIso: string = new Date().toISOString()): string {
  return JSON.stringify(
    {
      appName: 'HabitTracker',
      version: BACKUP_FORMAT_VERSION,
      exportedAt: nowIso,
      habits: data.habits,
      journals: data.journals,
      freezes: data.freezes,
      customIdentities: data.customIdentities,
      deletedIdentities: data.deletedIdentities
    },
    null,
    2
  );
}

/** Parses a backup from any version (2.0 or 3.0) and migrates it to the current model. */
export function parseImportData(rawJson: string, nowIso: string = new Date().toISOString()): BackupData {
  const parsed = JSON.parse(rawJson) as Record<string, unknown> | null;
  if (!parsed || !Array.isArray(parsed.habits)) {
    throw new Error('Invalid backup file: missing habits list.');
  }
  const journals =
    parsed.journals && typeof parsed.journals === 'object' && !Array.isArray(parsed.journals)
      ? Object.fromEntries(
          Object.entries(parsed.journals as Record<string, unknown>).filter(
            (e): e is [string, string] => typeof e[1] === 'string'
          )
        )
      : {};
  return {
    habits: normalizeHabits(parsed.habits, nowIso),
    journals,
    freezes: normalizeFreezes(parsed.freezes),
    customIdentities: stringList(parsed.customIdentities) ?? [],
    deletedIdentities: stringList(parsed.deletedIdentities) ?? []
  };
}

/** Exports all user data as a JSON download file (or native share sheet / clipboard on Android). */
export async function exportUserData(data: BackupData): Promise<'shared' | 'downloaded' | 'copied'> {
  const jsonStr = serializeBackupData(data);
  const fileName = `habit-tracker-backup-${formatDateKey(new Date())}.json`;

  // On Android WebView, <a download> with blob URLs is often ignored: prefer the share sheet.
  if (Capacitor.isNativePlatform() && typeof navigator !== 'undefined') {
    try {
      const file = new File([jsonStr], fileName, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: 'Habit Tracker Backup', text: 'Habit Tracker JSON data backup', files: [file] });
        return 'shared';
      }
      if (navigator.share) {
        await navigator.share({ title: fileName, text: jsonStr });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return 'shared';
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(jsonStr);
        return 'copied';
      } catch {
        // Continue to anchor fallback
      }
    }
  }

  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'downloaded';
}
