// Interface language (src/i18n.ts): locale resolution, the three-layer
// translator, and the DOM translator end to end on the real island.
// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { resolveLocale, setLocale, t, translateText, installTranslator } from './i18n';
import { FR, FR_PATTERNS } from './i18n-fr';
import { CHARACTERS } from './data/characters';
import { BALLS } from './data/balls';
import { PASSIVES } from './data/passives';
import { FR_NAMES } from './i18n-fr-names';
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
    expect(translateText("can't pair with The Shade")).toBe('ne peut pas faire équipe avec L\'Ombre');
    expect(translateText('Evolved (75)')).toBe('Évoluées (75)');
    expect(translateText('3 entries removed by edition filter')).toBe('3 entrées retirées par le filtre d’édition');
  });
  it('verdict notes translate inside "The <Character>: note" text, patterns included', () => {
    expect(translateText('▲ red — The Empty Nester: No baby balls')).toBe('▲ rouge — L\'Hédoniste: Pas de béboules');
  });
  it('translates every character quirk whole (never half-translated)', () => {
    for (const c of CHARACTERS) expect(FR[c.quirk], c.name).toBeTruthy();
  });
  it('never half-translates text that is not a verdict note', () => {
    expect(translateText('No baby balls. Something new.')).toBe('No baby balls. Something new.');
  });
  it('names use the game\'s French names, alone and inside composed text', () => {
    expect(translateText('Burn')).toBe('Brûlure');
    expect(translateText('Burn × Poison')).toBe('Brûlure × Poison');
    expect(translateText('Only The Shade or The Tiptoer can use this.')).toMatch(/^Seul\(s\) L'Ombre ou .+ peu\(ven\)t utiliser ceci\.$/);
    expect(translateText('Spawned balls from Brood Mother have the same properties as Burn.')).toBe('Les boules apparues de Mère de couvée ont les mêmes propriétés que Brûlure.');
  });
  it('every catalog ball, passive and character has a French name', () => {
    for (const c of CHARACTERS) expect(FR_NAMES[c.name], c.name).toBeTruthy();
    for (const b of BALLS) if (b.id !== 'baby-ball') expect(FR_NAMES[b.name], b.name).toBeTruthy();
    for (const p of PASSIVES) expect(FR_NAMES[p.name], p.name).toBeTruthy();
  });
  it('French says "béboule" for the baby ball, never "baby ball"', () => {
    expect(translateText('Baby Ball')).toBe('Béboule');
    for (const v of Object.values(FR)) expect(v.toLowerCase(), v).not.toContain('baby ball');
  });
  it('unknown text is returned unchanged', () => {
    expect(translateText('Some effect text about Burn.')).toBe('Some effect text about Burn.');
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
    expect(t('Missing: {name}', { name: 'Sun' })).toBe('Manque : Soleil');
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
    // names take the game's French names
    expect(document.querySelector('#ballsGrid .tile[data-id="burn"] .nm')!.textContent).toBe('Brûlure');
    expect(document.documentElement.lang).toBe('fr');
    stop();
    document.documentElement.lang = 'en';
  });
});

describe('search in French', () => {
  it('finds a ball by its French name', async () => {
    setLocale('fr');
    const { createViewState } = await import('./view-state');
    const vm = createViewState().dispatch({ type: 'search', section: 'balls', query: 'soleil' });
    expect(vm.tiles.get('sun')!.filtered).toBe(false);
    expect(vm.tiles.get('burn')!.filtered).toBe(true);
  });
});
