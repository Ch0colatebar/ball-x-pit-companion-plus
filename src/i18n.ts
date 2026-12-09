// Interface language: English (the source text) or French. Strings are
// keyed by their English text, so untranslated text falls back to itself and
// the English build reads exactly as before. `{name}` placeholders are
// filled from the params object.
//
// The locale is chosen once per page load: a stored choice (`ball-x-pit-lang`)
// wins, else the browser language (French for any `fr*`), else English.
// Switching language stores the choice and reloads (src/shell.ts), so no
// painter needs to repaint text it built once. Game content (ball, passive,
// and character names and effect text) stays in English: it is wiki /
// datamine text, and the game's own French names are not in the fact base.
import { FR } from './i18n-fr';

export type Locale = 'en' | 'fr';
export const LOCALES: readonly Locale[] = ['en', 'fr'];
export const LANG_KEY = 'ball-x-pit-lang';

let current: Locale | null = null;

/** The locale a stored value and browser language resolve to. Pure. */
export function resolveLocale(stored: string | null, browser: string | undefined): Locale {
  if (stored === 'en' || stored === 'fr') return stored;
  return browser?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export function getLocale(): Locale {
  if (current === null) {
    let stored: string | null = null;
    try { stored = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null; } catch { /* blocked storage */ }
    current = resolveLocale(stored, typeof navigator !== 'undefined' ? navigator.language : undefined);
  }
  return current;
}

/** Force the locale (startup and tests). */
export function setLocale(locale: Locale): void {
  current = locale;
}

/** Translate an English source string, filling `{name}` placeholders. */
export function t(text: string, params?: Record<string, string | number>): string {
  const out = getLocale() === 'fr' ? FR[text] ?? text : text;
  return params ? out.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m)) : out;
}
