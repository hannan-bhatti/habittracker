import { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Trash2,
  SlidersHorizontal,
  Shield,
  Layers,
  Flame,
  CheckCircle2,
  ArrowRight,
  CloudOff,
  Lock
} from 'lucide-react';
import type { IdentitySummary, EnrichedHabit, ChatMessage, CoachSettings, CoachSuggestedHabit } from '../types/habit';
import { triggerHaptic } from '../utils/haptics';
import { COACH_DATA_SHARED, hasCoachConsent, offlineReasonLabel } from '../utils/coachEngine';
import { describeDays, describeGoal } from '../domain/habits';
import { Markdown } from './Markdown';

export interface CoachChatProps {
  identities: IdentitySummary[];
  habits: EnrichedHabit[];
  overallStreak: number;
  chatMessages: ChatMessage[];
  coachSettings: CoachSettings;
  onSendMessage: (text: string) => Promise<void>;
  onClearHistory: () => void;
  onUpdateSettings: (settings: CoachSettings) => void;
  onGrantConsent: () => void;
  onDeclineConsent: () => void;
  onWithdrawConsent: () => void;
  onQuickAddHabit: (suggested: CoachSuggestedHabit, messageId: string) => void;
  isLoading: boolean;
}

export const CoachChat: React.FC<CoachChatProps> = ({
  identities,
  habits,
  overallStreak,
  chatMessages,
  coachSettings,
  onSendMessage,
  onClearHistory,
  onUpdateSettings,
  onGrantConsent,
  onDeclineConsent,
  onWithdrawConsent,
  onQuickAddHabit,
  isLoading
}) => {
  const [inputText, setInputText] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempProvider, setTempProvider] = useState(coachSettings.provider);
  const [tempApiKey, setTempApiKey] = useState(coachSettings.apiKey);
  const [tempModel, setTempModel] = useState(coachSettings.model);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const consented = hasCoachConsent(coachSettings);
  const needsConsent = coachSettings.provider === 'groq' && !consented;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isLoading]);

  const openSettings = () => {
    setTempProvider(coachSettings.provider);
    setTempApiKey(coachSettings.apiKey);
    setTempModel(coachSettings.model);
    setIsSettingsOpen(true);
  };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    triggerHaptic('light');
    setInputText('');
    await onSendMessage(trimmed);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic('success');
    onUpdateSettings({
      ...coachSettings,
      provider: tempProvider,
      apiKey: tempApiKey.trim(),
      model: tempModel.trim() || 'llama-3.3-70b-versatile'
    });
    setIsSettingsOpen(false);
  };

  const dynamicChips: string[] = [];
  const unattachedIdentity = identities.find((i) => i.habits.length === 0);
  if (unattachedIdentity) dynamicChips.push(`Suggest a starter habit for "${unattachedIdentity.identity}"`);
  const strugglingHabit = [...habits]
    .filter((h) => h.stats.scheduledThisWeek > 0 && !h.stats.isTargetMet)
    .sort((a, b) => a.stats.completionRateThisWeek - b.stats.completionRateThisWeek)[0];
  if (strugglingHabit) dynamicChips.push(`How do I stay consistent with "${strugglingHabit.name}"?`);
  const bestAnchor = [...habits].sort((a, b) => b.stats.currentStreak - a.stats.currentStreak)[0];
  if (bestAnchor) dynamicChips.push(`Build a habit stack on "${bestAnchor.name}"`);
  dynamicChips.push('Audit my active identities & goals');
  dynamicChips.push('Give me a 2-Minute Rule tweak');

  const providerLabel =
    coachSettings.provider === 'local-only'
      ? 'Offline coach'
      : !consented
        ? 'Groq: needs your OK'
        : coachSettings.apiKey
          ? 'Groq AI'
          : 'Groq: add a key';

  return (
    <div className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl min-h-[calc(100dvh-11rem)]">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 rounded-t-3xl">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-50 whitespace-nowrap">Coach</h1>
              <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 shrink-0">
                {providerLabel}
              </span>
            </div>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 truncate">Advice grounded in your own data</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              if (isSettingsOpen) setIsSettingsOpen(false);
              else openSettings();
            }}
            className={`w-10 h-10 inline-flex items-center justify-center rounded-full transition-colors cursor-pointer ${
              isSettingsOpen
                ? 'bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Coach settings"
            aria-label="Coach settings"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          {chatMessages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                if (window.confirm('Clear all coach chat messages?')) onClearHistory();
              }}
              className="w-10 h-10 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
              title="Clear chat history"
              aria-label="Clear chat history"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Settings */}
      {isSettingsOpen && (
        <form
          onSubmit={handleSaveSettings}
          className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 space-y-3 animate-fadeIn text-xs"
        >
          <span className="font-bold text-slate-800 dark:text-slate-200">Coach engine</span>
          <div className="grid grid-cols-2 gap-2">
            {(['groq', 'local-only'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setTempProvider(p)}
                className={`px-3 py-2 rounded-xl border text-left cursor-pointer ${
                  tempProvider === p
                    ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 font-bold'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                {p === 'groq' ? 'Groq cloud AI' : 'Offline coach only'}
              </button>
            ))}
          </div>

          {tempProvider === 'groq' && (
            <>
              <div>
                <label className="block text-[13px] font-semibold text-slate-600 dark:text-slate-300 mb-1" htmlFor="coach-key">
                  Groq API key
                </label>
                <input
                  id="coach-key"
                  type="password"
                  autoComplete="off"
                  value={tempApiKey}
                  onChange={(e) => setTempApiKey(e.target.value)}
                  placeholder="gsk_..."
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono text-xs"
                />
                <p className="mt-1 text-xs text-slate-400 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Stored on this phone only. Never included in backups.
                </p>
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-slate-600 dark:text-slate-300 mb-1" htmlFor="coach-model">
                  Model
                </label>
                <input
                  id="coach-model"
                  type="text"
                  value={tempModel}
                  onChange={(e) => setTempModel(e.target.value)}
                  placeholder="llama-3.3-70b-versatile"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>
              {consented && (
                <button
                  type="button"
                  onClick={() => {
                    onWithdrawConsent();
                    setIsSettingsOpen(false);
                  }}
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Stop sharing my data with Groq
                </button>
              )}
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(false)}
              className="px-3 py-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" className="px-3.5 py-1.5 rounded-lg font-bold bg-teal-600 hover:bg-teal-700 text-white cursor-pointer">
              Save
            </button>
          </div>
        </form>
      )}

      {/* Consent */}
      {needsConsent && !isSettingsOpen && (
        <div className="m-4 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-sm">
          <div className="flex items-center gap-2 font-serif text-base font-semibold text-slate-900 dark:text-slate-100">
            <Shield className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            Allow cloud AI replies?
          </div>
          <p className="text-slate-600 dark:text-slate-300">
            To answer with AI, the coach sends this to <strong>Groq</strong> (groq.com) each time you ask a question:
          </p>
          <ul className="list-disc pl-5 space-y-0.5 text-slate-600 dark:text-slate-300">
            {COACH_DATA_SHARED.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="text-slate-500 dark:text-slate-400">
            It uses your own Groq API key. If you say no, the offline coach answers instead and nothing leaves your phone. You can change this later in coach settings.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onGrantConsent}
              className="h-11 px-4 rounded-full font-semibold bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
            >
              Allow cloud AI
            </button>
            <button
              type="button"
              onClick={onDeclineConsent}
              className="h-11 px-4 rounded-full font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Keep offline
            </button>
          </div>
        </div>
      )}

      {/* Context strip */}
      <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/60 flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400 overflow-x-auto scrollbar-none">
        <span className="flex items-center gap-1 shrink-0 text-teal-600 dark:text-teal-400">
          <Shield className="w-3.5 h-3.5" />
          {identities.length} {identities.length === 1 ? 'identity' : 'identities'}
        </span>
        <span className="text-slate-300 dark:text-slate-700">•</span>
        <span className="flex items-center gap-1 shrink-0">
          <Layers className="w-3.5 h-3.5" />
          {habits.length} {habits.length === 1 ? 'habit' : 'habits'}
        </span>
        <span className="text-slate-300 dark:text-slate-700">•</span>
        <span className="flex items-center gap-1 shrink-0">
          <Flame className="w-3.5 h-3.5" />
          {overallStreak}-day streak
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto max-h-[60vh]">
        {chatMessages.length === 0 ? (
          <div className="p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/70 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">Your personal habit coach</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                &ldquo;You do not rise to the level of your goals. You fall to the level of your systems.&rdquo;
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 pt-1">
                Ask about identity alignment, plateaus, habit stacking or friction.
              </p>
            </div>
          </div>
        ) : (
          chatMessages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} space-y-1.5`}>
              <div
                className={`max-w-[88%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-teal-600 text-white rounded-tr-xs whitespace-pre-wrap'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-xs border border-slate-200/60 dark:border-slate-700/60'
                }`}
              >
                {msg.role === 'user' ? msg.content : <Markdown text={msg.content} />}
              </div>

              {msg.suggestedHabit && (
                <div className="w-full max-w-[88%] p-3.5 rounded-2xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-teal-700 dark:text-teal-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-teal-600" />
                      Suggested routine
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md font-bold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {msg.suggestedHabit.category}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h5 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">{msg.suggestedHabit.name}</h5>
                    {msg.suggestedHabit.identity && (
                      <p className="text-xs text-teal-700 dark:text-teal-300 font-medium italic">
                        Casts votes for: &ldquo;{msg.suggestedHabit.identity}&rdquo;
                      </p>
                    )}
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <strong>{describeDays(msg.suggestedHabit.days)}</strong> • {describeGoal(msg.suggestedHabit.goal)} •{' '}
                      {msg.suggestedHabit.time} @ {msg.suggestedHabit.location}
                    </p>
                    {msg.suggestedHabit.note && <p className="text-xs text-slate-400 dark:text-slate-500">Cue: {msg.suggestedHabit.note}</p>}
                  </div>
                  <button
                    type="button"
                    disabled={msg.habitAdded}
                    onClick={() => msg.suggestedHabit && onQuickAddHabit(msg.suggestedHabit, msg.id)}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      msg.habitAdded
                        ? 'bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 cursor-default'
                        : 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs'
                    }`}
                  >
                    {msg.habitAdded ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Added to your habits</span>
                      </>
                    ) : (
                      <>
                        <span>+ Add this habit</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {msg.role === 'assistant' && (
                <span className="text-xs text-slate-400 px-1 flex items-center gap-1">
                  {msg.source === 'cloud-llm' ? (
                    'Groq AI'
                  ) : (
                    <>
                      <CloudOff className="w-3 h-3" />
                      {offlineReasonLabel(msg.offlineReason)}
                    </>
                  )}
                </span>
              )}
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex items-center gap-2 p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 w-fit animate-pulse text-xs">
            <Bot className="w-4 h-4 text-teal-600" />
            <span>Coach is thinking…</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Chips */}
      <div className="p-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        {dynamicChips.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={isLoading}
            onClick={() => {
              triggerHaptic('selection');
              void send(chip);
            }}
            className="text-xs px-3 py-1.5 rounded-full font-medium whitespace-nowrap bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-500 hover:text-teal-600 transition-colors cursor-pointer shrink-0"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(inputText);
        }}
        className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 rounded-b-2xl"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask about goals, identities, habits..."
          disabled={isLoading}
          className="flex-1 h-12 px-4 rounded-full text-[15px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isLoading}
          className={`w-12 h-12 shrink-0 inline-flex items-center justify-center rounded-full text-white font-semibold transition-all cursor-pointer ${
            inputText.trim() && !isLoading
              ? 'bg-teal-600 hover:brightness-105 active:scale-95'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
          }`}
          title="Send"
          aria-label="Send"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
