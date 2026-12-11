import type React from 'react';
import { useMemo, useRef, useState } from 'react';
import {
  Archive,
  Bell,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  ListChecks,
  RotateCcw,
  Search,
  Trash2,
  Upload
} from 'lucide-react';
import type { Habit, NotificationConfig } from '../../types/habit';
import type { ThemeSetting } from '../../domain/theme';
import { describeDays, isArchived, totalVotes } from '../../domain/habits';
import { categoryOf } from '../../constants/categories';
import { calculateAdvanceTime } from '../../utils/notificationUtils';
import { exportUserData, parseImportData, serializeBackupData, type BackupData } from '../../utils/storageUtils';
import { triggerHaptic } from '../../utils/haptics';
import { Sheet } from '../ui/Sheet';

type Page = 'root' | 'reminders' | 'data' | 'habits' | 'archived';

interface SettingsScreenProps {
  onClose: () => void;
  theme: ThemeSetting;
  onChangeTheme: (t: ThemeSetting) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  notifications: NotificationConfig;
  onSaveNotifications: (cfg: NotificationConfig) => void;
  habits: Habit[]; // all, including archived
  backupData: BackupData;
  onImport: (data: BackupData) => void;
  onLoadStarter: () => void;
  onClearAll: () => void;
  onOpenHabit: (id: string) => void;
  onRestoreHabit: (id: string) => void;
  onDeleteForever: (id: string) => void;
  showToast: (msg: string) => void;
}

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

const Group: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mb-5">
    {title && <h3 className="px-1 mb-2 text-sm font-semibold text-slate-500 dark:text-slate-400">{title}</h3>}
    <div className="rounded-3xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
      {children}
    </div>
  </section>
);

const NavRow: React.FC<{ icon: React.ElementType; label: string; detail?: string; onClick: () => void }> = ({ icon: Icon, label, detail, onClick }) => (
  <button type="button" onClick={onClick} className="w-full flex items-center gap-3 px-4 min-h-14 text-left cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900">
    <Icon className="w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
    <span className="flex-1 text-[15px] font-medium text-slate-900 dark:text-slate-100">{label}</span>
    {detail && <span className="text-sm text-slate-500 dark:text-slate-400">{detail}</span>}
    <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
  </button>
);

const Toggle: React.FC<{ label: string; hint?: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }> = ({
  label,
  hint,
  checked,
  disabled,
  onChange
}) => (
  <label className={`flex items-center gap-3 px-4 min-h-14 py-2 cursor-pointer ${disabled ? 'opacity-50' : ''}`}>
    <span className="flex-1 min-w-0">
      <span className="block text-[15px] font-medium text-slate-900 dark:text-slate-100">{label}</span>
      {hint && <span className="block text-[13px] text-slate-500 dark:text-slate-400">{hint}</span>}
    </span>
    <input type="checkbox" role="switch" className="sr-only peer" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    <span
      aria-hidden="true"
      className="relative w-11 h-6 rounded-full bg-slate-300 dark:bg-slate-700 peer-checked:bg-teal-600 dark:peer-checked:bg-teal-500 transition-colors after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-500"
    />
  </label>
);

const TimeRow: React.FC<{ label: string; value: string; disabled?: boolean; onChange: (v: string) => void }> = ({ label, value, disabled, onChange }) => (
  <label className={`flex items-center gap-3 px-4 min-h-14 ${disabled ? 'opacity-50' : ''}`}>
    <span className="flex-1 text-[15px] font-medium text-slate-900 dark:text-slate-100">{label}</span>
    <input
      type="time"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 px-3 rounded-xl text-[15px] bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-teal-500"
    />
  </label>
);

const ConfirmButton: React.FC<{ label: string; confirm: string; icon: React.ElementType; danger?: boolean; onConfirm: () => void }> = ({
  label,
  confirm,
  icon: Icon,
  danger,
  onConfirm
}) => {
  const [asking, setAsking] = useState(false);
  if (asking) {
    return (
      <div className="px-4 py-3 space-y-2">
        <p className="text-sm text-slate-700 dark:text-slate-200">{confirm}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setAsking(false);
              onConfirm();
            }}
            className={`h-10 px-4 rounded-full text-sm font-semibold text-white cursor-pointer ${danger ? 'bg-rose-600' : 'bg-teal-600'}`}
          >
            Yes, {label.toLowerCase()}
          </button>
          <button type="button" onClick={() => setAsking(false)} className="h-10 px-4 rounded-full text-sm font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
            Cancel
          </button>
        </div>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setAsking(true)}
      className={`w-full flex items-center gap-3 px-4 min-h-14 text-left text-[15px] font-medium cursor-pointer ${
        danger ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
      }`}
    >
      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
      {label}
    </button>
  );
};

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

const RemindersPage: React.FC<{ config: NotificationConfig; habits: Habit[]; onSave: (cfg: NotificationConfig) => void }> = ({ config, habits, onSave }) => {
  const [draft, setDraft] = useState<NotificationConfig>(config);
  const lead = draft.reminderLeadMinutes ?? 10;
  const exact = draft.remindAtExactTime ?? true;
  const perHabit = draft.enabled && draft.habitRemindersEnabled !== false;
  const timed = habits.filter((h) => !isArchived(h) && h.time);

  return (
    <>
      <Group>
        <Toggle label="Notifications" hint="Only on a habit's days, skipped once it's done" checked={draft.enabled} onChange={(v) => setDraft({ ...draft, enabled: v })} />
      </Group>
      <Group title="Daily nudges">
        <TimeRow label="Morning" value={draft.morningTime} disabled={!draft.enabled} onChange={(v) => setDraft({ ...draft, morningTime: v })} />
        <TimeRow label="Evening reflection" value={draft.eveningTime} disabled={!draft.enabled} onChange={(v) => setDraft({ ...draft, eveningTime: v })} />
      </Group>
      <Group title="Habit reminders">
        <Toggle
          label="Remind me before each habit"
          checked={draft.habitRemindersEnabled !== false}
          disabled={!draft.enabled}
          onChange={(v) => setDraft({ ...draft, habitRemindersEnabled: v })}
        />
        {perHabit && (
          <label className="flex items-center gap-3 px-4 min-h-14">
            <span className="flex-1 text-[15px] font-medium text-slate-900 dark:text-slate-100">How early</span>
            <select
              value={lead}
              onChange={(e) => setDraft({ ...draft, reminderLeadMinutes: Number(e.target.value) })}
              className="h-10 px-3 rounded-xl text-[15px] bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none cursor-pointer"
            >
              <option value={0}>At the time</option>
              <option value={5}>5 min before</option>
              <option value={10}>10 min before</option>
              <option value={15}>15 min before</option>
              <option value={30}>30 min before</option>
            </select>
          </label>
        )}
        {perHabit && lead > 0 && <Toggle label="Also at the exact time" checked={exact} onChange={(v) => setDraft({ ...draft, remindAtExactTime: v })} />}
      </Group>
      {perHabit && timed.length > 0 && (
        <Group title="Upcoming alerts">
          {timed.map((h) => (
            <div key={h.id} className="flex items-center justify-between gap-3 px-4 min-h-12 text-sm">
              <span className="truncate text-slate-800 dark:text-slate-200">{h.name}</span>
              <span className="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">
                {lead > 0 ? calculateAdvanceTime(h.time, lead).timeString : h.time}
                {lead > 0 && exact && ` · ${h.time}`}
              </span>
            </div>
          ))}
        </Group>
      )}
      <p className="px-1 -mt-2 mb-5 text-[13px] text-slate-500 dark:text-slate-400">Habits without a time don't get their own reminder.</p>
      <button
        type="button"
        onClick={() => onSave(draft)}
        className="w-full h-12 rounded-full bg-teal-600 dark:bg-teal-500 text-white font-semibold cursor-pointer"
      >
        Save reminders
      </button>
    </>
  );
};

const DataPage: React.FC<{
  data: BackupData;
  onImport: (d: BackupData) => void;
  onLoadStarter: () => void;
  onClearAll: () => void;
  showToast: (m: string) => void;
}> = ({ data, onImport, onLoadStarter, onClearAll, showToast }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const exportBackup = async () => {
    triggerHaptic('success');
    const result = await exportUserData(data);
    showToast(result === 'shared' ? 'Backup ready to save or share.' : result === 'copied' ? 'Backup copied to the clipboard.' : 'Backup downloaded.');
  };
  const copyBackup = async () => {
    try {
      await navigator.clipboard.writeText(serializeBackupData(data));
      showToast('Backup copied to the clipboard.');
    } catch {
      showToast('Could not copy to the clipboard.');
    }
  };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = parseImportData(String(ev.target?.result ?? ''));
        onImport(imported);
        showToast(`Imported ${imported.habits.length} habits.`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'That file is not a valid backup.');
      }
    };
    reader.readAsText(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <>
      <Group title="Backup">
        <NavRow icon={Download} label="Export backup" onClick={exportBackup} />
        <NavRow icon={Copy} label="Copy backup as text" onClick={copyBackup} />
        <NavRow icon={Upload} label="Import a backup" onClick={() => fileRef.current?.click()} />
      </Group>
      <input ref={fileRef} type="file" accept=".json,application/json" onChange={onFile} className="hidden" />
      {error && <p className="px-1 -mt-3 mb-4 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      <p className="px-1 -mt-3 mb-5 text-[13px] text-slate-500 dark:text-slate-400">
        Backups include habits, reflections and sick days. Your Groq key is never included.
      </p>
      <Group title="Start over">
        <ConfirmButton
          label="Load starter habits"
          confirm="Replace all habits with the 6 starter habits? They start with no check-ins."
          icon={RotateCcw}
          onConfirm={onLoadStarter}
        />
        <ConfirmButton label="Clear all habits" confirm="Delete every habit and its history? Settings stay." icon={Trash2} danger onConfirm={onClearAll} />
      </Group>
    </>
  );
};

const AllHabitsPage: React.FC<{ habits: Habit[]; onOpen: (id: string) => void }> = ({ habits, onOpen }) => {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return habits
      .filter((h) => !isArchived(h))
      .filter((h) => !query || [h.name, h.category, h.location, h.identity ?? '', h.note].some((s) => s.toLowerCase().includes(query)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [habits, q]);

  return (
    <>
      <label className="flex items-center gap-2 h-12 px-4 mb-4 rounded-full bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
        <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search habits, places, identities"
          aria-label="Search habits"
          className="flex-1 bg-transparent outline-none text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
        />
      </label>
      {list.length === 0 ? (
        <p className="text-center py-8 text-slate-500">No habits match.</p>
      ) : (
        <Group>
          {list.map((h) => (
            <button key={h.id} type="button" onClick={() => onOpen(h.id)} className="w-full flex items-center gap-3 px-4 min-h-14 py-2 text-left cursor-pointer">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: categoryOf(h.category).dot }} aria-hidden="true" />
              <span className="flex-1 min-w-0">
                <span className="block truncate text-[15px] font-medium text-slate-900 dark:text-slate-100">{h.name}</span>
                <span className="block text-[13px] text-slate-500 dark:text-slate-400">
                  {describeDays(h.days)}
                  {h.time && ` · ${h.time}`}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
            </button>
          ))}
        </Group>
      )}
    </>
  );
};

const ArchivedPage: React.FC<{ habits: Habit[]; onRestore: (id: string) => void; onDelete: (id: string) => void }> = ({ habits, onRestore, onDelete }) => {
  const archived = habits.filter(isArchived);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  if (archived.length === 0) return <p className="text-center py-10 text-slate-500">No archived habits.</p>;
  return (
    <>
      <p className="px-1 mb-3 text-[13px] text-slate-500 dark:text-slate-400">Archived habits keep their history and identity votes.</p>
      <Group>
        {archived.map((h) => (
          <div key={h.id} className="px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="flex-1 min-w-0">
                <span className="block truncate text-[15px] font-medium text-slate-900 dark:text-slate-100">{h.name}</span>
                <span className="block text-[13px] text-slate-500 dark:text-slate-400">{totalVotes(h)} votes kept</span>
              </span>
              <button
                type="button"
                onClick={() => onRestore(h.id)}
                className="h-10 px-4 rounded-full text-sm font-semibold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 cursor-pointer"
              >
                Restore
              </button>
              <button
                type="button"
                onClick={() => setConfirmId(h.id)}
                className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 cursor-pointer"
                aria-label={`Delete ${h.name} forever`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            {confirmId === h.id && (
              <div className="mt-2 flex items-center gap-2 text-sm">
                <span className="flex-1 text-slate-700 dark:text-slate-200">Delete forever? This can't be undone.</span>
                <button type="button" onClick={() => onDelete(h.id)} className="h-9 px-3 rounded-full bg-rose-600 text-white font-semibold cursor-pointer">
                  Delete
                </button>
                <button type="button" onClick={() => setConfirmId(null)} className="h-9 px-3 rounded-full text-slate-600 dark:text-slate-300 cursor-pointer">
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))}
      </Group>
    </>
  );
};

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

const TITLES: Record<Page, string> = {
  root: 'Settings',
  reminders: 'Reminders',
  data: 'Your data',
  habits: 'All habits',
  archived: 'Archived habits'
};

export const SettingsScreen: React.FC<SettingsScreenProps> = (p) => {
  const [page, setPage] = useState<Page>('root');
  const activeCount = p.habits.filter((h) => !isArchived(h)).length;
  const archivedCount = p.habits.length - activeCount;

  return (
    <Sheet
      size="full"
      title={TITLES[page]}
      onClose={page === 'root' ? p.onClose : () => setPage('root')}
      actions={
        page !== 'root' && (
          <button
            type="button"
            onClick={() => setPage('root')}
            className="h-11 px-2 rounded-full inline-flex items-center text-sm font-semibold text-teal-700 dark:text-teal-400 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Settings
          </button>
        )
      }
    >
      {page === 'root' && (
        <>
          <Group title="Appearance">
            <div className="px-4 py-3">
              <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-1 p-1 rounded-full bg-slate-100 dark:bg-slate-800">
                {(['system', 'light', 'dark'] as ThemeSetting[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={p.theme === t}
                    onClick={() => p.onChangeTheme(t)}
                    className={`h-10 rounded-full text-sm font-semibold cursor-pointer transition-colors ${
                      p.theme === t ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {t === 'system' ? 'Match phone' : t === 'light' ? 'Light' : 'Dark'}
                  </button>
                ))}
              </div>
            </div>
          </Group>
          <Group title="Feedback">
            <Toggle label="Soft chime" hint="When you finish a habit" checked={p.soundEnabled} onChange={p.onToggleSound} />
          </Group>
          <Group title="Habits">
            <NavRow icon={ListChecks} label="All habits" detail={String(activeCount)} onClick={() => setPage('habits')} />
            <NavRow icon={Archive} label="Archived" detail={String(archivedCount)} onClick={() => setPage('archived')} />
            <NavRow icon={Bell} label="Reminders" detail={p.notifications.enabled ? 'On' : 'Off'} onClick={() => setPage('reminders')} />
          </Group>
          <Group title="Data">
            <NavRow icon={Database} label="Backup and restore" onClick={() => setPage('data')} />
          </Group>
          <p className="text-center text-[13px] text-slate-400">Habit Tracker 1.1.0</p>
        </>
      )}
      {page === 'reminders' && (
        <RemindersPage
          config={p.notifications}
          habits={p.habits}
          onSave={(cfg) => {
            p.onSaveNotifications(cfg);
            setPage('root');
          }}
        />
      )}
      {page === 'data' && (
        <DataPage
          data={p.backupData}
          onImport={(d) => {
            p.onImport(d);
            p.onClose();
          }}
          onLoadStarter={() => {
            p.onLoadStarter();
            p.onClose();
          }}
          onClearAll={() => {
            p.onClearAll();
            p.onClose();
          }}
          showToast={p.showToast}
        />
      )}
      {page === 'habits' && <AllHabitsPage habits={p.habits} onOpen={p.onOpenHabit} />}
      {page === 'archived' && <ArchivedPage habits={p.habits} onRestore={p.onRestoreHabit} onDelete={p.onDeleteForever} />}
    </Sheet>
  );
};
