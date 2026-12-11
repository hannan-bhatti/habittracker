import { describe, expect, it } from 'vitest';
import { normalizeCoachSettings, parseImportData, serializeBackupData } from './storageUtils';
import { templateHabits } from '../domain/habits';

const NOW = '2026-12-09T08:00:00.000Z';

describe('backups', () => {
  it('imports a v2.0 backup and migrates its habits', () => {
    const v2 = JSON.stringify({
      appName: 'HabitTracker',
      version: '2.0',
      habits: [
        {
          id: 'h1',
          name: 'Run',
          category: 'Fitness',
          targetPerWeek: 3,
          priorStreak: 2,
          bestStreakRecord: 99,
          completedDates: { '2026-12-07': true },
          createdAt: NOW
        }
      ],
      journals: { '2026-12-07': 'Good day', bad: 5 },
      customIdentities: ['A runner', '', 3]
    });
    const data = parseImportData(v2, NOW);
    expect(data.habits[0].days).toEqual([1, 3, 5]);
    expect(data.habits[0].entries).toEqual({ '2026-12-07': { count: 1 } });
    expect(data.habits[0].priorBestStreak).toBe(2);
    expect(data.journals).toEqual({ '2026-12-07': 'Good day' });
    expect(data.customIdentities).toEqual(['A runner']);
    expect(data.freezes).toEqual([]);
  });

  it('round-trips a v3.0 backup including freezes and archived habits', () => {
    const habits = templateHabits(NOW).map((h, i) => (i === 0 ? { ...h, archivedAt: NOW } : h));
    const json = serializeBackupData(
      { habits, journals: {}, freezes: ['2026-12-08'], customIdentities: [], deletedIdentities: [] },
      NOW
    );
    const back = parseImportData(json, NOW);
    expect(back.habits).toEqual(habits);
    expect(back.freezes).toEqual(['2026-12-08']);
    expect(JSON.parse(json).version).toBe('3.0');
  });

  it('never contains coach settings, chat or keys', () => {
    const json = serializeBackupData({ habits: [], journals: {}, freezes: [], customIdentities: [], deletedIdentities: [] }, NOW);
    expect(json).not.toMatch(/apiKey|coach|chat/i);
  });

  it('rejects a file without a habits list', () => {
    expect(() => parseImportData('{"foo":1}', NOW)).toThrow(/missing habits/);
  });
});

describe('coach settings migration', () => {
  it('moves keyless free providers to Groq', () => {
    expect(normalizeCoachSettings({ provider: 'auto-free', model: 'mistral' }, '').provider).toBe('groq');
    expect(normalizeCoachSettings({ provider: 'openrouter', model: 'meta-llama/x:free' }, '').model).toBe(
      'llama-3.3-70b-versatile'
    );
  });

  it('keeps offline mode and accepted consent', () => {
    const s = normalizeCoachSettings({ provider: 'local-only', consentVersion: 1, consentAt: NOW }, 'k');
    expect(s).toEqual({ provider: 'local-only', apiKey: 'k', model: 'llama-3.3-70b-versatile', consentVersion: 1, consentAt: NOW });
  });
});
