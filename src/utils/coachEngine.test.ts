import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage, CoachSettings, Habit, IdentitySummary } from '../types/habit';
import {
  askHabitCoach,
  buildCoachMessages,
  COACH_CONSENT_VERSION,
  extractSuggestedHabit,
  matchIdentity,
  resolveCoachRoute,
  sanitizeSuggestedHabit
} from './coachEngine';
import { parseInline, parseMarkdown } from './markdown';

const BASE: CoachSettings = { provider: 'groq', apiKey: 'gsk_test', model: 'llama-3.3-70b-versatile', consentVersion: COACH_CONSENT_VERSION };

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Run',
    category: 'Fitness',
    days: [1, 2, 3, 4, 5],
    goal: { kind: 'check' },
    entries: {},
    priorStreak: 0,
    priorBestStreak: 0,
    note: '',
    time: '07:00',
    location: 'Park',
    createdAt: '2026-12-01T00:00:00.000Z',
    ...overrides
  };
}

function identity(text: string): IdentitySummary {
  return { identity: text, category: 'Fitness', totalVotes: 0, weeklyVotes: 0, levelName: '', levelTier: 1, levelProgressPct: 0, nextTierVotes: 10, habits: [] };
}

describe('routing', () => {
  it('goes to Groq only with consent and a key', () => {
    expect(resolveCoachRoute(BASE)).toEqual({ kind: 'cloud', apiKey: 'gsk_test' });
    expect(resolveCoachRoute({ ...BASE, consentVersion: undefined })).toEqual({ kind: 'offline', reason: 'no-consent' });
    expect(resolveCoachRoute({ ...BASE, apiKey: '  ' })).toEqual({ kind: 'offline', reason: 'no-key' });
    expect(resolveCoachRoute({ ...BASE, provider: 'local-only' })).toEqual({ kind: 'offline', reason: 'offline-mode' });
  });

  it('asks again when the consent notice changes', () => {
    expect(resolveCoachRoute({ ...BASE, consentVersion: COACH_CONSENT_VERSION - 1 })).toEqual({ kind: 'offline', reason: 'no-consent' });
  });
});

describe('request building', () => {
  const history: ChatMessage[] = [
    { id: '1', role: 'user', content: 'hi', timestamp: '' },
    { id: '2', role: 'assistant', content: 'hello', timestamp: '' }
  ];

  it('includes the prompt exactly once', () => {
    const msgs = buildCoachMessages('SYS', history, 'How do I stack?');
    expect(msgs.filter((m) => m.content === 'How do I stack?')).toHaveLength(1);
    expect(msgs[0]).toEqual({ role: 'system', content: 'SYS' });
  });

  it('does not duplicate a prompt that is already the last history message', () => {
    const withPrompt = [...history, { id: '3', role: 'user' as const, content: 'again', timestamp: '' }];
    expect(buildCoachMessages('SYS', withPrompt, 'again').filter((m) => m.content === 'again')).toHaveLength(1);
  });
});

describe('suggested habits', () => {
  const habits = [habit(), habit({ id: 'old', archivedAt: '2026-12-05T00:00:00.000Z' })];

  it('keeps a valid suggestion and maps weekly targets to days', () => {
    const s = sanitizeSuggestedHabit({ name: 'Stretch', category: 'Fitness', targetPerWeek: 3, time: '06:30', stackedOnHabitId: 'h1' }, habits);
    expect(s).toMatchObject({ name: 'Stretch', days: [1, 3, 5], time: '06:30', stackedOnHabitId: 'h1', goal: { kind: 'check' } });
  });

  it('rejects unknown categories and missing names', () => {
    expect(sanitizeSuggestedHabit({ name: 'X', category: 'Cooking' }, habits)).toBeUndefined();
    expect(sanitizeSuggestedHabit({ category: 'Fitness' }, habits)).toBeUndefined();
  });

  it('drops anchors that are missing or archived, and fixes bad times', () => {
    const s = sanitizeSuggestedHabit({ name: 'X', category: 'Health', stackedOnHabitId: 'old', time: '25:99' }, habits);
    expect(s?.stackedOnHabitId).toBeUndefined();
    expect(s?.time).toBe('07:30');
    expect(sanitizeSuggestedHabit({ name: 'X', category: 'Health', stackedOnHabitId: 'nope' }, habits)?.stackedOnHabitId).toBeUndefined();
  });

  it('strips the JSON block out of the reply text', () => {
    const out = extractSuggestedHabit('Advice\n<HABIT_JSON>{"name":"Walk","category":"Health","days":[0,6]}</HABIT_JSON>', habits);
    expect(out.cleanText).toBe('Advice');
    expect(out.suggestedHabit?.days).toEqual([0, 6]);
  });
});

describe('offline identity matching', () => {
  const ids = [identity('Someone who moves every day'), identity('A focused builder')];

  it('matches only the full statement', () => {
    expect(matchIdentity('How can I reinforce "A focused builder"?', ids)?.identity).toBe('A focused builder');
    expect(matchIdentity('Is someone like me able to move more?', ids)).toBeUndefined();
  });
});

describe('askHabitCoach', () => {
  const params = { prompt: 'help', history: [], identities: [], habits: [], overallStreak: 0, journals: {} };

  it('never calls the network without consent or key', async () => {
    const fetchMock = vi.fn();
    const r = await askHabitCoach({ ...params, settings: { ...BASE, apiKey: '' } }, fetchMock);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(r).toMatchObject({ source: 'local-coach', offlineReason: 'no-key' });
  });

  it('labels a failed cloud call as an error fallback', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('down'));
    const r = await askHabitCoach({ ...params, settings: BASE }, fetchMock);
    expect(r).toMatchObject({ source: 'local-coach', offlineReason: 'error' });
  });

  it('returns a cloud reply and sends the key as a bearer token', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: '### Hi' } }] })
    });
    const r = await askHabitCoach({ ...params, settings: BASE }, fetchMock);
    expect(r).toEqual({ content: '### Hi', source: 'cloud-llm', suggestedHabit: undefined });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer gsk_test');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).messages.at(-1)).toEqual({ role: 'user', content: 'help' });
  });
});

describe('markdown', () => {
  it('parses headings, lists, quotes and inline styles', () => {
    const blocks = parseMarkdown('### Title\n\n- **one**\n- two\n\n1. first\n> quoted *text*\nplain `code`');
    expect(blocks.map((b) => b.type)).toEqual(['heading', 'list', 'list', 'quote', 'paragraph']);
    expect(parseInline('a **b** c')).toEqual([
      { type: 'text', text: 'a ' },
      { type: 'bold', children: [{ type: 'text', text: 'b' }] },
      { type: 'text', text: ' c' }
    ]);
  });

  it('treats HTML as plain text', () => {
    expect(parseMarkdown('<img src=x onerror=alert(1)>')).toEqual([
      { type: 'paragraph', children: [{ type: 'text', text: '<img src=x onerror=alert(1)>' }] }
    ]);
  });
});
