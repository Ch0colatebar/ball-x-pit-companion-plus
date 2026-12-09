// Interface language: English (the source text) or French. Strings are
// keyed by their English text, so untranslated text falls back to itself and
// the English build reads exactly as before.
//
// Two ways in: t(text, params) for text the code builds itself, and the DOM
// translator (installTranslator) for everything else — the static shell and
// every painter's output are translated where they land, so no painter has
// to know about languages. The translator only runs in French; it rewrites
// text nodes and the title / placeholder / aria-label attributes through
// translateText (exact match, then anchored patterns, then editorial
// fragments — src/i18n-fr.ts). Rewritten text is French, so it matches no
// key and the observer settles after one pass.
//
// The locale is chosen once per page load: a stored choice (`ball-x-pit-lang`)
// wins, else the browser language (French for any `fr*`), else English.
// Switching language stores the choice and reloads (src/shell.ts). Game
// content (ball, passive and character names, effect and quirk text) stays
// in English: it is wiki / datamine text, and the game's own French names
// are not in the fact base. The site's own one-line character quirk
// summaries are translated.
import { FR, FR_FRAGMENTS, FR_PATTERNS } from './i18n-fr';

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

const fill = (text: string, params?: Record<string, string | number>): string =>
  params ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m)) : text;

/** French for one English string: exact, then patterns, then fragments.
 *  Leading/trailing whitespace is kept. Returns the input when nothing
 *  matches. Pure (does not read the locale). */
export function translateText(text: string): string {
  const core = text.trim();
  if (!core) return text;
  // source markup wraps lines: look keys up with whitespace collapsed
  let out = FR[core] ?? FR[core.replace(/\s+/g, ' ')];
  if (out === undefined) {
    for (const [re, rep] of FR_PATTERNS) {
      if (re.test(core)) { out = core.replace(re, rep); break; }
    }
  }
  // editorial fragments only inside verdict-note text ("The <Character>:
  // note"), so a character's quirk text (game content) is never half-translated
  const base = out ?? core;
  if (/(^|[·—\n] ?)The [^:\n]+: /.test(base)) {
    let frag = base;
    for (const [en, fr] of FR_FRAGMENTS) if (frag.includes(en)) frag = frag.split(en).join(fr);
    if (frag !== base) out = frag;
  }
  if (out === undefined) return text;
  const lead = text.slice(0, text.indexOf(core));
  const trail = text.slice(text.indexOf(core) + core.length);
  return lead + out + trail;
}

/** Translate an English source string, filling `{name}` placeholders. The
 *  placeholders are filled after translation so the key stays constant. */
export function t(text: string, params?: Record<string, string | number>): string {
  if (getLocale() !== 'fr') return fill(text, params);
  const exact = FR[text];
  return exact !== undefined ? fill(exact, params) : translateText(fill(text, params));
}

const ATTRS = ['title', 'placeholder', 'aria-label'] as const;

function translateAttrs(el: Element): void {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v) {
      const next = translateText(v);
      if (next !== v) el.setAttribute(a, next);
    }
  }
}

function translateNode(node: Node): void {
  if (node.nodeType === 3) {
    // never touch the toast's/tiles' game text: only whole-string matches
    // (and editorial fragments) change, game names/effects match nothing
    const v = node.nodeValue ?? '';
    const next = translateText(v);
    if (next !== v) node.nodeValue = next;
    return;
  }
  if (node.nodeType !== 1) return;
  const el = node as Element;
  if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
  translateAttrs(el);
  for (const child of Array.from(el.childNodes)) translateNode(child);
}

/** Translate `root` now and keep translating whatever is painted into it.
 *  Returns the disposer. A no-op (returns a no-op) outside French. */
export function installTranslator(root: Element): () => void {
  if (getLocale() !== 'fr') return () => {};
  document.documentElement.lang = 'fr';
  translateNode(root);
  if (typeof MutationObserver === 'undefined') return () => {};
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') translateNode(r.target);
      else if (r.type === 'attributes') translateAttrs(r.target as Element);
      else r.addedNodes.forEach(translateNode);
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
  return () => observer.disconnect();
}
