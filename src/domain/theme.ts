export type ThemeSetting = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_SETTINGS: ThemeSetting[] = ['system', 'light', 'dark'];

export function isThemeSetting(v: unknown): v is ThemeSetting {
  return v === 'system' || v === 'light' || v === 'dark';
}

/** The theme to paint, given the user's setting and the phone's preference. */
export function resolveTheme(setting: ThemeSetting, systemPrefersDark: boolean): ResolvedTheme {
  if (setting === 'system') return systemPrefersDark ? 'dark' : 'light';
  return setting;
}

/**
 * Reads the stored theme setting. Before the redesign the app stored a boolean
 * dark-mode flag: `true` becomes 'dark'; `false` or nothing becomes 'system'.
 */
export function migrateThemeSetting(stored: unknown, legacyDark: unknown): ThemeSetting {
  if (isThemeSetting(stored)) return stored;
  return legacyDark === true ? 'dark' : 'system';
}

/** Light and dark chrome colours, kept in step with the slate tokens in index.css. */
export const THEME_CHROME: Record<ResolvedTheme, { background: string }> = {
  light: { background: '#f7f6f2' },
  dark: { background: '#0f1518' }
};
