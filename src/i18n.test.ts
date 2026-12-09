// Interface language (src/i18n.ts): locale resolution, the three-layer
// translator, and the DOM translator end to end on the real island.
// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { resolveLocale, setLocale, t, translateText, installTranslator } from './i18n';
import { FR, FR_PATTERNS } from './i18n-fr';
import { CHARACTERS } from './data/characters';
import { startIsland } from './companion';
import { mountShell, stubPorts } from './test-support/mount-island';

afterEach(() => setLocale('en'));

describe('resolveLocale', () => {
  it('a stored choice wins, else the browser language', () => {
    expect(resolveLocale('fr', 'en-US')).toBe('fr');
    expect(resolveLocale('en', 'fr-FR')).toBe('en');
    expect(resolveLocale(null, 'fr-CA')).toBe('fr');
    expect(resolveLocale('garbage', 'de-DE')).toBe('en');
    expect(resolveLocale(null, undefined)).toBe('en');
  });
});

describe('translateText', () => {
  it('exact keys, keeping surrounding whitespace', () => {
    expect(translateText('  Add to plan ')).toBe('  Ajouter au plan ');
  });
  it('patterns fill names and numbers', () => {
    expect(translateText("can't pair with The Shade")).toBe('ne peut pas faire équipe avec The Shade');
    expect(translateText('Evolved (75)')).toBe('Évoluées (75)');
    expect(translateText('3 entries removed by edition filter')).toBe('3 entrées retirées par le filtre d’édition');
  });
  it('verdict notes translate inside "The <Character>: note" text, patterns included', () => {
    expect(translateText('▲ red — The Empty Nester: No baby balls')).toBe('▲ rouge — The Empty Nester: Pas de béboules');
  });
  it('translates every character quirk whole (never half-translated)', () => {
    for (const c of CHARACTERS) expect(FR[c.quirk], c.name).toBeTruthy();
  });
  it('never half-translates text that is not a verdict note', () => {
    expect(translateText('No baby balls. Something new.')).toBe('No baby balls. Something new.');
  });
  it('French says "béboule" for the baby ball, never "baby ball"', () => {
    expect(translateText('Baby Ball')).toBe('Béboule');
    for (const v of Object.values(FR)) expect(v.toLowerCase(), v).not.toContain('baby ball');
  });
  it('unknown text is returned unchanged', () => {
    expect(translateText('Burn')).toBe('Burn');
  });
  it('every pattern is anchored (no partial matches inside game text)', () => {
    for (const [re] of FR_PATTERNS) {
      expect(re.source.startsWith('^') && re.source.endsWith('$'), re.source).toBe(true);
    }
  });
  it('no French value is itself a key (the observer settles after one pass)', () => {
    for (const v of Object.values(FR)) if (FR[v] !== undefined) expect(FR[v], v).toBe(v);
  });
});

describe('t', () => {
  it('English fills placeholders and nothing else', () => {
    expect(t('Missing: {name}', { name: 'Sun' })).toBe('Missing: Sun');
  });
  it('French translates then fills', () => {
    setLocale('fr');
    expect(t('Missing: {name}', { name: 'Sun' })).toBe('Manque : Sun');
    expect(t('Evolve')).toBe('Faire évoluer');
  });
});

describe('DOM translator', () => {
  it('is a no-op in English', () => {
    document.body.innerHTML = '<button>Clear plan</button>';
    installTranslator(document.body)();
    expect(document.body.textContent).toBe('Clear plan');
  });
  it('translates the real island in French, static shell and painted text', async () => {
    setLocale('fr');
    mountShell();
    const stop = startIsland(stubPorts({}).ports);
    await new Promise((r) => setTimeout(r, 0)); // let the observer flush
    expect(document.querySelector('#planClear')!.textContent).toBe('Vider le plan');
    expect(document.querySelector<HTMLInputElement>('#search-balls')!.placeholder).toBe('Chercher un nom ou un effet…');
    expect(document.querySelector('.tab-btn[data-section="run"]')!.textContent).toBe('En partie');
    expect(document.querySelector('#ballsGrid .tier-heading')!.textContent).toMatch(/^De base \(\d+\)$/);
    // game names are untouched
    expect(document.querySelector('#ballsGrid .tile[data-id="burn"] .nm')!.textContent).toBe('Burn');
    expect(document.documentElement.lang).toBe('fr');
    stop();
    document.documentElement.lang = 'en';
  });
});
