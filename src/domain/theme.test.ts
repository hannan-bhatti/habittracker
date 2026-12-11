import { describe, expect, it } from 'vitest';
import { migrateThemeSetting, resolveTheme } from './theme';

describe('resolveTheme', () => {
  it('follows the phone when set to system', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('honours an explicit choice whatever the phone says', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});

describe('migrateThemeSetting', () => {
  it('keeps a stored setting', () => {
    expect(migrateThemeSetting('light', true)).toBe('light');
  });

  it('maps the old dark flag', () => {
    expect(migrateThemeSetting(undefined, true)).toBe('dark');
    expect(migrateThemeSetting(undefined, false)).toBe('system');
    expect(migrateThemeSetting(null, undefined)).toBe('system');
  });

  it('ignores junk', () => {
    expect(migrateThemeSetting('purple', false)).toBe('system');
  });
});
