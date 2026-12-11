/**
 * Habit Coach: Groq (with the user's own key, after consent) or the offline coach.
 *
 * Pure parts (routing, request building, response sanitising, offline replies) are
 * exported for tests. `askHabitCoach` is the only function that touches the network.
 */
import type {
  ChatMessage,
  CoachOfflineReason,
  CoachSettings,
  CoachSuggestedHabit,
  EnrichedHabit,
  Habit,
  IdentitySummary,
  Weekday
} from '../types/habit';
import { CATEGORIES } from '../constants/categories';
import { daysFromWeeklyTarget, describeDays, describeGoal, isArchived, sanitizeGoal, WEEKDAYS_MON_FRI } from '../domain/habits';

export const COACH_CONSENT_VERSION = 1;
export const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const REQUEST_TIMEOUT_MS = 15000;
const HISTORY_LIMIT = 6;
const JOURNAL_LIMIT = 3;

/** Exactly what the consent screen says leaves the phone. Keep in sync with buildCoachContextSummary. */
export const COACH_DATA_SHARED = [
  'Habit names, categories, times, locations and schedules',
  'Your identity statements',
  'Streaks and this week’s progress',
  'Your last 3 daily reflections',
  'The last 6 messages of this chat'
];

// ---------------------------------------------------------------------------
// Routing
// ---------------------------------------------------------------------------

export type CoachRoute = { kind: 'cloud'; apiKey: string } | { kind: 'offline'; reason: CoachOfflineReason };

export function hasCoachConsent(settings: CoachSettings): boolean {
  return settings.consentVersion === COACH_CONSENT_VERSION;
}

export function resolveCoachRoute(settings: CoachSettings): CoachRoute {
  if (settings.provider === 'local-only') return { kind: 'offline', reason: 'offline-mode' };
  if (!hasCoachConsent(settings)) return { kind: 'offline', reason: 'no-consent' };
  const key = settings.apiKey.trim();
  if (!key) return { kind: 'offline', reason: 'no-key' };
  return { kind: 'cloud', apiKey: key };
}

export function offlineReasonLabel(reason: CoachOfflineReason | undefined): string {
  switch (reason) {
    case 'no-key':
      return 'Offline coach: add a Groq key in coach settings for AI replies';
    case 'no-consent':
      return 'Offline coach: allow cloud AI to get AI replies';
    case 'error':
      return 'Groq unavailable, offline coach replied';
    default:
      return 'Offline coach';
  }
}

// ---------------------------------------------------------------------------
// Request building
// ---------------------------------------------------------------------------

export function buildCoachContextSummary(
  identities: readonly IdentitySummary[],
  habits: readonly EnrichedHabit[],
  overallStreak: number,
  journals: Record<string, string>
): string {
  const identityLines = identities.map((i) => {
    const habitNames = i.habits.map((h) => `${h.name} (${h.stats.totalVotesCast}v)`).join(', ');
    return `- "${i.identity}" [${i.levelName}, ${i.totalVotes} total votes, ${i.weeklyVotes} this week]: ${
      habitNames ? `Supporting habits: ${habitNames}` : 'NO HABITS ATTACHED YET'
    }`;
  });

  const habitLines = habits.map(
    (h) =>
      `- [id: ${h.id}] ${h.name} (${h.category}) | ${h.time} @ ${h.location} | Days: ${describeDays(h.days)} | Goal: ${describeGoal(
        h.goal
      )} | This week: ${h.stats.completedThisWeek}/${h.stats.scheduledThisWeek} | Streak: ${h.stats.currentStreak}d (Best: ${
        h.stats.longestStreak
      }d)${h.identity ? ` | Identity: "${h.identity}"` : ''}${h.stackedAnchorHabit ? ` | Stacked on: "${h.stackedAnchorHabit.name}"` : ''}`
  );

  const recentJournals = Object.entries(journals)
    .filter(([, text]) => text && text.trim().length > 0)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, JOURNAL_LIMIT)
    .map(([date, text]) => `[${date}]: "${text}"`);

  return `
[CURRENT SYSTEM DATA]
- Overall Daily Streak: ${overallStreak} consecutive days
- Identity Statements (${identities.length}):
${identityLines.length > 0 ? identityLines.join('\n') : 'No identities defined yet.'}

- Active Habits (${habits.length}):
${habitLines.length > 0 ? habitLines.join('\n') : 'No habits created yet.'}

- Recent Reflections:
${recentJournals.length > 0 ? recentJournals.join('\n') : 'None recorded yet.'}
`.trim();
}

export function buildSystemPrompt(context: string): string {
  const categories = CATEGORIES.map((c) => `"${c.id}"`).join(' | ');
  return `You are the Habit Coach, an empathetic expert in identity-based habit formation (inspired by James Clear's Atomic Habits).
The user uses this app to build habits that cast votes for their self-identities.

${context}

COACHING DIRECTIVES:
1. Ground your advice in the user's identities, streaks and habit data above.
2. Focus on the 2-Minute Rule, implementation intentions (time + location) and habit stacking.
3. Keep advice concise and structured (under 160 words). Use markdown: headings, **bold** and bullet lists.
4. When suggesting one specific new habit, append this JSON block at the very end inside <HABIT_JSON></HABIT_JSON> tags:
<HABIT_JSON>
{
  "name": "2-Min Habit Name",
  "category": ${categories},
  "identity": "Matching identity statement",
  "days": [1, 2, 3, 4, 5],
  "time": "07:30",
  "location": "Living Room",
  "stackedOnHabitId": "optional id from the habit list above",
  "note": "Short cue note"
}
</HABIT_JSON>
"days" uses 0 = Sunday ... 6 = Saturday.`;
}

export interface ApiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** System prompt + recent history + the new prompt (exactly once). */
export function buildCoachMessages(systemPrompt: string, history: readonly ChatMessage[], prompt: string): ApiMessage[] {
  let prior = history.slice();
  const last = prior[prior.length - 1];
  if (last && last.role === 'user' && last.content === prompt) prior = prior.slice(0, -1);
  return [
    { role: 'system', content: systemPrompt },
    ...prior.slice(-HISTORY_LIMIT).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: prompt }
  ];
}

// ---------------------------------------------------------------------------
// Response sanitising
// ---------------------------------------------------------------------------

const VALID_CATEGORIES = new Set(CATEGORIES.map((c) => c.id));

function sanitizeDaysField(raw: unknown, targetPerWeek: unknown): Weekday[] {
  if (Array.isArray(raw)) {
    const days = Array.from(new Set(raw.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))).sort() as Weekday[];
    if (days.length > 0) return days;
  }
  if (Number.isFinite(Number(targetPerWeek)) && Number(targetPerWeek) > 0) return daysFromWeeklyTarget(Number(targetPerWeek));
  return [...WEEKDAYS_MON_FRI];
}

/**
 * Validates a suggested habit against the user's real data. Returns undefined when
 * the suggestion is unusable (no name, unknown category).
 */
export function sanitizeSuggestedHabit(raw: unknown, habits: readonly Habit[]): CoachSuggestedHabit | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const p = raw as Record<string, unknown>;
  const name = typeof p.name === 'string' ? p.name.trim().slice(0, 60) : '';
  if (!name) return undefined;
  const category = typeof p.category === 'string' ? p.category.trim() : '';
  if (!VALID_CATEGORIES.has(category)) return undefined;

  const time = typeof p.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.time.trim()) ? p.time.trim() : '07:30';
  const anchorId = typeof p.stackedOnHabitId === 'string' ? p.stackedOnHabitId.trim() : '';
  const anchor = habits.find((h) => h.id === anchorId && !isArchived(h));

  return {
    name,
    category,
    identity: typeof p.identity === 'string' && p.identity.trim() ? p.identity.trim().slice(0, 140) : undefined,
    days: sanitizeDaysField(p.days, p.targetPerWeek),
    goal: sanitizeGoal(p.goal) ?? { kind: 'check' },
    time,
    location: typeof p.location === 'string' && p.location.trim() ? p.location.trim().slice(0, 60) : 'Home',
    stackedOnHabitId: anchor ? anchor.id : undefined,
    note: typeof p.note === 'string' && p.note.trim() ? p.note.trim().slice(0, 140) : 'Suggested by Habit Coach'
  };
}

export function extractSuggestedHabit(
  rawText: string,
  habits: readonly Habit[]
): { cleanText: string; suggestedHabit?: CoachSuggestedHabit } {
  const match = rawText.match(/<HABIT_JSON>([\s\S]*?)<\/HABIT_JSON>/i);
  if (!match) return { cleanText: rawText.trim() };
  const cleanText = rawText.replace(match[0], '').trim();
  try {
    return { cleanText, suggestedHabit: sanitizeSuggestedHabit(JSON.parse(match[1].trim()), habits) };
  } catch {
    return { cleanText };
  }
}

// ---------------------------------------------------------------------------
// Offline coach
// ---------------------------------------------------------------------------

/**
 * Matches an identity only by its full statement. "Ask coach" on an identity card
 * quotes the full statement, so it always matches.
 */
export function matchIdentity(prompt: string, identities: readonly IdentitySummary[]): IdentitySummary | undefined {
  const lower = prompt.toLowerCase();
  return identities
    .filter((i) => i.identity.trim().length > 0 && lower.includes(i.identity.toLowerCase()))
    .sort((a, b) => b.identity.length - a.identity.length)[0];
}

export function generateLocalCoachResponse(
  prompt: string,
  identities: readonly IdentitySummary[],
  habits: readonly EnrichedHabit[],
  overallStreak: number,
  journals: Record<string, string>
): { content: string; suggestedHabit?: CoachSuggestedHabit } {
  const lower = prompt.toLowerCase();
  const latestJournalEntry = Object.entries(journals)
    .filter(([, text]) => text && text.trim().length > 0)
    .sort(([a], [b]) => b.localeCompare(a))[0];
  const unattachedIdentity = identities.find((i) => i.habits.length === 0);
  const bestAnchor = [...habits].sort((a, b) => b.stats.currentStreak - a.stats.currentStreak)[0];
  const strugglingHabit = [...habits]
    .filter((h) => h.stats.scheduledThisWeek > 0 && !h.stats.isTargetMet)
    .sort((a, b) => a.stats.completionRateThisWeek - b.stats.completionRateThisWeek)[0];

  if (/journal|reflect|mindset|thought/.test(lower) && latestJournalEntry) {
    return {
      content:
        `### Reflection & Identity Alignment\n\n` +
        `Your recent reflection on **${latestJournalEntry[0]}** was:\n` +
        `> ${latestJournalEntry[1]}\n\n` +
        `Daily reflections bridge the gap between intention and action. When you notice friction, simplify your environment or shrink the habit to a 2-minute version.`
    };
  }

  const matchedIdentity = matchIdentity(prompt, identities);
  if (matchedIdentity) {
    if (matchedIdentity.habits.length === 0) {
      return {
        content:
          `### Grounding Your Identity: "${matchedIdentity.identity}"\n\n` +
          `This identity has **0 supporting habits** so far. Every action you take is a vote for the type of person you wish to become.\n\n` +
          `Start with a **2-Minute Starter Habit** rather than a big commitment. Once it becomes ritual, expanding is easy.`,
        suggestedHabit: {
          name: `2-Min ${matchedIdentity.category} Ritual`,
          category: VALID_CATEGORIES.has(matchedIdentity.category) ? matchedIdentity.category : 'Personal',
          identity: matchedIdentity.identity,
          days: [...WEEKDAYS_MON_FRI],
          goal: { kind: 'check' },
          time: '07:30',
          location: 'Home',
          note: `Micro-action to cast votes for: "${matchedIdentity.identity}"`
        }
      };
    }
    const names = matchedIdentity.habits.map((h) => `**${h.name}**`).join(', ');
    return {
      content:
        `### Strengthening: "${matchedIdentity.identity}"\n\n` +
        `You have cast **${matchedIdentity.totalVotes} lifetime votes** for this identity through ${names}.\n\n` +
        `**Next level:**\n` +
        `- Current tier: **${matchedIdentity.levelName}** (${matchedIdentity.levelProgressPct}% to the next tier).\n` +
        `- **Never miss twice**: if life interrupts once, make the next scheduled day non-negotiable.\n` +
        `- Put a visual cue in your main environment to remove friction.`
    };
  }

  if (/stack|chain|anchor/.test(lower)) {
    if (bestAnchor) {
      return {
        content:
          `### Habit Stacking Formula\n\n` +
          `> **After [CURRENT HABIT], I will [NEW HABIT].**\n\n` +
          `Your strongest anchor right now is **${bestAnchor.name}** (streak: **${bestAnchor.stats.currentStreak} days**). ` +
          `Stacking onto it removes the need for extra willpower because the cue is already automatic.`,
        suggestedHabit: {
          name: 'Mindful 2-Min Reflection',
          category: 'Mindfulness',
          identity: bestAnchor.identity || 'A conscious and reflective person',
          days: [...bestAnchor.days],
          goal: { kind: 'check' },
          time: bestAnchor.time || '08:00',
          location: bestAnchor.location || 'Home',
          stackedOnHabitId: bestAnchor.id,
          note: `Immediately after completing "${bestAnchor.name}"`
        }
      };
    }
    return {
      content:
        `### Building Your First Habit Stack\n\n` +
        `Choose an established daily routine (brewing coffee, brushing teeth, Fajr prayer) as your **anchor**, then place a new 2-minute habit immediately after it.`
    };
  }

  if (/struggl|consisten|fail|miss|hard/.test(lower)) {
    if (strugglingHabit) {
      return {
        content:
          `### Friction Audit: "${strugglingHabit.name}"\n\n` +
          `You've completed **${strugglingHabit.stats.completedThisWeek} of ${strugglingHabit.stats.scheduledThisWeek}** scheduled days this week.\n\n` +
          `When consistency drops, **decrease friction instead of adding willpower**:\n\n` +
          `1. **2-Minute Rule:** shrink "${strugglingHabit.name}" until it takes under 2 minutes.\n` +
          `2. **Implementation intention:** it's set for \`${strugglingHabit.time}\` at \`${strugglingHabit.location}\`. Is something else competing for that slot?\n` +
          `3. **Protect the minimum:** on low-energy days, do the micro-version so the streak survives.`
      };
    }
    return {
      content:
        `### Overcoming Plateaus\n\n` +
        `Your overall daily streak is **${overallStreak} days**.\n\n` +
        `- **Redefine success:** a short workout or a rushed prayer still casts a vote.\n` +
        `- **Reduce the scope, keep the schedule:** if 30 minutes feels daunting, do 2.`
    };
  }

  if (/audit|goal|review|advice/.test(lower)) {
    const suggestedHabit: CoachSuggestedHabit | undefined = unattachedIdentity
      ? {
          name: `Daily ${unattachedIdentity.category} Step`,
          category: VALID_CATEGORIES.has(unattachedIdentity.category) ? unattachedIdentity.category : 'Personal',
          identity: unattachedIdentity.identity,
          days: [...WEEKDAYS_MON_FRI],
          goal: { kind: 'check' },
          time: '08:00',
          location: 'Home',
          note: `Micro-habit to cast votes for "${unattachedIdentity.identity}"`
        }
      : undefined;
    return {
      content:
        `### Identity & Habit Audit\n\n` +
        `- **Momentum:** **${overallStreak}-day** overall streak across **${habits.length}** habits.\n` +
        `- **Identity footprint:** **${identities.length}** identity statements.` +
        (unattachedIdentity ? `\n- **Opportunity:** "${unattachedIdentity.identity}" has no habits casting votes for it yet.` : '') +
        (bestAnchor ? `\n- **Anchor:** **${bestAnchor.name}** (${bestAnchor.stats.currentStreak}d streak) is your strongest routine.` : '') +
        `\n\n**Key principle:** focus on identity evidence, not results. Every checkbox is proof of who you are.`,
      suggestedHabit
    };
  }

  return {
    content:
      `### Identity-Based Habit Guidance\n\n` +
      `You have **${identities.length} identity statements** and a **${overallStreak}-day** overall streak.\n\n` +
      `Three questions to sharpen your system today:\n` +
      `1. **Which identity needs reinforcement?** Check which one has the fewest votes this week.\n` +
      `2. **Can you stack a new habit?** Connect a micro-habit to ${bestAnchor ? `**${bestAnchor.name}**` : 'an established routine'}.\n` +
      `3. **Is the friction low enough?** If a habit feels daunting, cut it to a 2-minute version.\n\n` +
      `*Ask for a habit stack idea, an identity audit, or advice on any routine.*`
  };
}

// ---------------------------------------------------------------------------
// Orchestrator
// ---------------------------------------------------------------------------

export interface AskHabitCoachParams {
  prompt: string;
  /** Messages before this prompt. */
  history: readonly ChatMessage[];
  identities: readonly IdentitySummary[];
  habits: readonly EnrichedHabit[];
  overallStreak: number;
  journals: Record<string, string>;
  settings: CoachSettings;
}

export interface CoachReply {
  content: string;
  source: 'cloud-llm' | 'local-coach';
  offlineReason?: CoachOfflineReason;
  suggestedHabit?: CoachSuggestedHabit;
}

export async function askHabitCoach(params: AskHabitCoachParams, fetchImpl: typeof fetch = fetch): Promise<CoachReply> {
  const { prompt, history, identities, habits, overallStreak, journals, settings } = params;
  const offline = (reason: CoachOfflineReason): CoachReply => {
    const local = generateLocalCoachResponse(prompt, identities, habits, overallStreak, journals);
    return { content: local.content, source: 'local-coach', offlineReason: reason, suggestedHabit: local.suggestedHabit };
  };

  const route = resolveCoachRoute(settings);
  if (route.kind === 'offline') return offline(route.reason);

  const systemPrompt = buildSystemPrompt(buildCoachContextSummary(identities, habits, overallStreak, journals));
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetchImpl(GROQ_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${route.apiKey}` },
      body: JSON.stringify({
        model: settings.model || 'llama-3.3-70b-versatile',
        messages: buildCoachMessages(systemPrompt, history, prompt),
        temperature: 0.65,
        max_tokens: 450
      }),
      signal: controller.signal
    });
    if (response.ok) {
      const data = await response.json();
      const text = data?.choices?.[0]?.message?.content;
      if (typeof text === 'string' && text.trim()) {
        const parsed = extractSuggestedHabit(text, habits);
        return { content: parsed.cleanText, source: 'cloud-llm', suggestedHabit: parsed.suggestedHabit };
      }
    }
  } catch {
    // Network error, offline or timeout
  } finally {
    clearTimeout(timeoutId);
  }
  return offline('error');
}
