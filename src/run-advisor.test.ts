// Run advisor tests: the mid-run screen's "evolve now / one away" derivation
// (src/run-advisor.ts). A fixture graph pins the rules; one real-data test
// pins that held balls never complete a passive recipe (namespace
// separation, invariant 1).
import { describe, it, expect } from 'vitest';
import { adviseRun, applyEvolution } from './run-advisor';
import { BALLS } from './data/balls';
import { PASSIVES } from './data/passives';
import type { Item } from './catalog';

const item = (id: string, depth: 0 | 1 | 2, recipes: string[][] = []): Item =>
  ({ id, name: id.toUpperCase(), depth, edition: 'base-game', effects: '', recipes, icon: '', tags: [] }) as unknown as Item;

// base a,b,c,d; ab = a+b or a+c; ad = a+d; abd = ab+d; bcd = b+c+d
const ITEMS = [
  item('a', 0), item('b', 0), item('c', 0), item('d', 0),
  item('ab', 1, [['a', 'b'], ['a', 'c']]),
  item('ad', 1, [['a', 'd']]),
  item('abd', 2, [['ab', 'd']]),
  item('bcd', 1, [['b', 'c', 'd']]),
];
const advise = (held: string[]) => adviseRun({ items: ITEMS, held: new Set(held), recipesOf: (i) => i.recipes });
const ids = (opts: { item: Item }[]) => opts.map((o) => o.item.id);

describe('adviseRun', () => {
  it('holding nothing suggests nothing', () => {
    expect(advise([])).toEqual({ ready: [], oneAway: [] });
  });
  it('a complete recipe is ready; a recipe missing one component is one away', () => {
    const r = advise(['a', 'b']);
    expect(ids(r.ready)).toEqual(['ab']);
    expect(ids(r.oneAway)).toEqual(['ad']); // bcd misses two
    expect(r.oneAway[0].missing).toEqual(['d']);
  });
  it('judges the best alternate recipe (a+c completes ab)', () => {
    const r = advise(['a', 'c']);
    expect(ids(r.ready)).toEqual(['ab']);
    expect(r.ready[0].recipe).toEqual(['a', 'c']);
  });
  it('a 3-component recipe with two held is one away', () => {
    const r = advise(['b', 'c']);
    expect(ids(r.oneAway)).toContain('bcd');
    expect(r.oneAway.find((o) => o.item.id === 'bcd')!.missing).toEqual(['d']);
  });
  it('never suggests what is already held, nor basic items', () => {
    const r = advise(['a', 'b', 'ab']);
    expect(ids(r.ready)).not.toContain('ab');
    expect(ids([...r.ready, ...r.oneAway]).every((id) => id.length > 1)).toBe(true);
  });
  it('orders deeper results first', () => {
    const r = advise(['a', 'b', 'd', 'ab']);
    expect(ids(r.ready)).toEqual(['abd', 'ad']);
  });
  it('respects the caller-gated recipes (a hidden recipe never suggests)', () => {
    const r = adviseRun({ items: ITEMS, held: new Set(['a', 'c']), recipesOf: (i) => (i.id === 'ab' ? [['a', 'b']] : i.recipes) });
    expect(ids(r.ready)).toEqual([]);
    expect(ids(r.oneAway)).toContain('ab');
  });
});

describe('applyEvolution', () => {
  it('consumes the recipe components and holds the result', () => {
    const [opt] = advise(['a', 'b', 'd']).ready.filter((o) => o.item.id === 'ab');
    expect(applyEvolution(['d', 'a', 'b'], opt)).toEqual(['d', 'ab']);
  });
  it('is a no-op for an option that is not ready', () => {
    const [opt] = advise(['a']).oneAway;
    expect(applyEvolution(['a'], opt)).toEqual(['a']);
  });
});

describe('adviseRun on the real catalog', () => {
  const all: Item[] = [...BALLS, ...PASSIVES];
  it('every ball evolution is ready when holding its first recipe', () => {
    for (const ball of BALLS.filter((b) => b.depth > 0)) {
      const r = adviseRun({ items: all, held: new Set(ball.recipes[0]), recipesOf: (i) => i.recipes });
      expect(ids(r.ready), ball.id).toContain(ball.id);
    }
  });
  it('held balls never complete or approach a passive recipe (namespace separation)', () => {
    const r = adviseRun({ items: all, held: new Set(BALLS.map((b) => b.id).filter((id) => !PASSIVES.some((p) => p.id === id))), recipesOf: (i) => i.recipes });
    const passiveIds = new Set(PASSIVES.map((p) => p.id));
    expect([...r.ready, ...r.oneAway].some((o) => passiveIds.has(o.item.id))).toBe(false);
  });
});
