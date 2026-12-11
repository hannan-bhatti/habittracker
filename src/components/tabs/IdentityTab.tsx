import { useState } from 'react';
import { UserCheck, Plus, CheckCircle2, Trash2, Bot } from 'lucide-react';
import type { IdentitySummary } from '../../types/habit';
import { triggerHaptic } from '../../utils/haptics';

interface IdentityTabProps {
  identities: IdentitySummary[];
  onOpenAddModalWithCategory: (catId: string, preselectedIdentity?: string) => void;
  onAddCustomIdentity?: (identity: string) => void;
  onDeleteIdentity?: (identity: string) => void;
  onAskCoachAboutIdentity?: (identity: string) => void;
}

export const IdentityTab: React.FC<IdentityTabProps> = ({
  identities,
  onOpenAddModalWithCategory,
  onAddCustomIdentity,
  onDeleteIdentity,
  onAskCoachAboutIdentity
}) => {
  const [newIdentityText, setNewIdentityText] = useState('');
  const totalLifetimeVotes = identities.reduce((acc, curr) => acc + curr.totalVotes, 0);
  const embodiedCount = identities.filter((i) => i.levelTier >= 4).length;

  const handleCreateIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newIdentityText.trim();
    if (!trimmed) return;
    triggerHaptic('selection');
    if (onAddCustomIdentity) {
      onAddCustomIdentity(trimmed);
    }
    setNewIdentityText('');
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-[32px] leading-tight font-semibold text-slate-900 dark:text-slate-50">Who you're becoming</h1>
        <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-300">
          <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-50">{totalLifetimeVotes}</span> {totalLifetimeVotes === 1 ? 'vote' : 'votes'} cast ·{' '}
          <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-50">{embodiedCount}</span> embodied
        </p>
      </header>

      {/* Define a New Identity Creator */}
      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
        <div>
          <div>
            <h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">
              Add an identity
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Describe the person you want to become, then attach habits that prove it.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateIdentity} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newIdentityText}
            onChange={(e) => setNewIdentityText(e.target.value)}
            placeholder="I am someone who…"
            className="w-full sm:flex-1 h-12 shrink-0 px-4 rounded-2xl text-[15px] bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
          />
          <button
            type="submit"
            disabled={!newIdentityText.trim()}
            className={`h-12 px-5 rounded-full text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
              newIdentityText.trim()
                ? 'bg-teal-600 text-white hover:brightness-105 active:scale-95'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
            }`}
          >
            Save
          </button>
        </form>
      </div>

      {/* Identity Pillars Grid */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-50">Your identities</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Each goal you meet is a vote for who you want to be.
            </p>
          </div>
        </div>

        {identities.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center">
            <UserCheck className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-[15px] font-semibold text-slate-700 dark:text-slate-200">
              No identities yet
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Add one above, or pick one when you create a habit.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {identities.map((item) => {
              // Level names carry an emoji for the coach; the calm UI shows the words only
              const level = item.levelName.replace(/^[^A-Za-z]+/, '');
              const embodied = item.levelTier >= 4;
              return (
                <article
                  key={item.identity}
                  className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-serif italic text-lg leading-snug text-slate-900 dark:text-slate-50">
                      &ldquo;{item.identity}&rdquo;
                    </h3>
                    {onDeleteIdentity && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          if (window.confirm(`Delete identity "${item.identity}"? Habits linked to it will be unlinked.`)) {
                            onDeleteIdentity(item.identity);
                          }
                        }}
                        className="-mr-2 -mt-1 w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        aria-label={`Delete identity ${item.identity}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-semibold text-teal-700 dark:text-teal-300">{level}</span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {item.totalVotes} {item.totalVotes === 1 ? 'vote' : 'votes'}
                        {item.weeklyVotes > 0 ? ` · ${item.weeklyVotes} this week` : ''}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-500" style={{ width: `${item.levelProgressPct}%` }} />
                    </div>
                    <p className="text-[13px] text-slate-500 dark:text-slate-400">
                      {embodied ? 'Fully embodied. Keep casting votes.' : `${item.nextTierVotes} more ${item.nextTierVotes === 1 ? 'vote' : 'votes'} to the next level`}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {item.habits.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">No habits back this identity yet.</p>
                    ) : (
                      <ul className="flex flex-wrap gap-1.5">
                        {item.habits.map((h) => (
                          <li
                            key={h.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                            {h.name}
                            <span className="text-slate-400 tabular-nums">{h.stats.totalVotesCast}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenAddModalWithCategory(item.category, item.identity)}
                      className="h-10 px-4 inline-flex items-center gap-1.5 rounded-full text-sm font-semibold bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900 cursor-pointer transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Add a habit
                    </button>
                    {onAskCoachAboutIdentity && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          onAskCoachAboutIdentity(item.identity);
                        }}
                        className="h-10 px-4 inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                      >
                        <Bot className="w-4 h-4" />
                        Ask the coach
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
