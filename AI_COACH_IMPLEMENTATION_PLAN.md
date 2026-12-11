# Identity & Goal AI Coach — Implementation Plan

## Compiler & Linter Constraints (CRITICAL)
- **`verbatimModuleSyntax: true`** (`tsconfig.app.json`): Always use `import type { ... }` for type-only imports.
- **`noUnusedLocals: true` & `noUnusedParameters: true`**: Never leave unused variables, imports, or parameters.
- **`erasableSyntaxOnly: true`**: Do not use `enum` or parameter properties.

---

## 1. Extend Types (`src/types/habit.ts`)
Append at the bottom of `src/types/habit.ts`:
```ts
export interface CoachSuggestedHabit {
  name: string;
  category: string;
  identity?: string;
  targetPerWeek: number;
  time: string;
  location: string;
  stackedOnHabitId?: string;
  note: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'cloud-llm' | 'local-coach';
  suggestedHabit?: CoachSuggestedHabit;
  habitAdded?: boolean;
}

export interface CoachSettings {
  provider: 'auto-free' | 'groq' | 'openrouter' | 'local-only';
  apiKey: string;
  model: string;
}
```

---

## 2. Persistence (`src/utils/storageUtils.ts`)
- Import `ChatMessage` and `CoachSettings` using `import type`.
- Add `STORAGE_KEY_CHAT_HISTORY = 'habit_tracker_chat_history_v1'` and `STORAGE_KEY_COACH_SETTINGS = 'habit_tracker_coach_settings_v1'`.
- Export `INITIAL_COACH_SETTINGS`, `loadChatHistoryFromStorage()`, `saveChatHistoryToStorage()`, `loadCoachSettingsFromStorage()`, and `saveCoachSettingsToStorage()`.
- Include `chatHistory` and `coachSettings` in `hydrateNativeStorage()`.

---

## 3. Hybrid AI + Local Engine (`src/utils/coachEngine.ts`)
Create `src/utils/coachEngine.ts` with:
- **`buildCoachContextSummary(identities, habits, overallStreak, journals)`**: Formats a concise snapshot of active identities (votes, tier, linked habits), unlinked identities, best anchor habit, struggling habits, and recent reflections.
- **`generateLocalCoachResponse(prompt, identities, habits, overallStreak, journals)`**:
  - Smart offline *Atomic Habits* advisor.
  - Detects unlinked identities (0 habits), struggling habits (lowest weekly completion), or stacking opportunities (using the highest-streak habit as anchor).
  - Returns tailored Markdown advice + a `CoachSuggestedHabit` object so the user can add the recommended habit in one click.
- **`askHabitCoach({ prompt, history, identities, habits, overallStreak, journals, settings })`**:
  - **Tier 1 (Custom Key / Env Key):** If `settings.apiKey` or `import.meta.env.VITE_GROQ_API_KEY` is provided and provider is `'groq'` or `'openrouter'`, calls Groq (`https://api.groq.com/openai/v1/chat/completions`) or OpenRouter (`https://openrouter.ai/api/v1/chat/completions`).
  - **Tier 2 (Built-in Keyless Cloud LLM):** When `settings.provider === 'auto-free'` and no custom key is set, calls `https://text.pollinations.ai/openai` (OpenAI-compatible POST body) with an 8-second `AbortController` timeout.
  - **Tier 3 (Automatic Local Fallback):** If offline or any API error occurs, seamlessly returns `generateLocalCoachResponse(...)`.
  - Parses optional `<HABIT_JSON>{...}</HABIT_JSON>` blocks from LLM output into `suggestedHabit`.

---

## 4. Coach Chat Component (`src/components/CoachChat.tsx`)
Create `src/components/CoachChat.tsx` supporting `mode: 'tab' | 'drawer'`:
- Header with active engine badge, collapsible Settings panel (switch between `Auto Free Cloud AI`, `Offline Local Coach`, or custom `Groq / OpenRouter` key), and `Clear Chat` button.
- Dynamic starter prompt chips based on the user's real identities and struggling habits.
- Chat message list with interactive **Suggested Habit Cards** (`+ Add This Habit` button that calls `onQuickAddHabit`).

---

## 5. Identity Hub Hook (`src/components/tabs/IdentityTab.tsx`)
- Add `onAskCoachAboutIdentity?: (identity: string) => void` to `IdentityTabProps`.
- Add an **Ask Coach** button on each identity card so users can get instant habit/goal advice for that specific identity statement.

---

## 6. Main App Integration (`src/App.tsx`)
- Add `'coach'` to `activeTab` union state.
- Add the **AI Coach** navigation tab button in the top tab bar.
- Render `<CoachChat mode="tab" ... />` when `activeTab === 'coach'`.
- Render a floating bottom-right **AI Coach button** and **Slide-Over Drawer** (`<CoachChat mode="drawer" ... />`) when on any other tab.
- Wire `handleQuickAddSuggestedHabit` to add suggested habits with one click, trigger confetti/haptics, and mark the suggestion as added in chat history.

---

## 7. Verification
Run `npm run lint` and `npm run build` to confirm zero TypeScript or Oxlint warnings/errors.

