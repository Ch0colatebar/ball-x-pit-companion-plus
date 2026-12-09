import { describe, it, expect } from 'vitest';
import { CHARACTERS } from './data/characters';
import { DUOS, duoOf, partnersFor } from './character-duos';

const chars = new Map(CHARACTERS.map((c) => [c.id, c]));

describe('character duos', () => {
  it('names real characters and no Matchmaker-forbidden pair', () => {
    for (const { pair: [a, b] } of DUOS) {
      expect(chars.has(a), a).toBe(true);
      expect(chars.has(b), b).toBe(true);
      expect(a).not.toBe(b);
      expect(chars.get(a)!.cannotPair, `${a} x ${b}`).not.toContain(b);
    }
  });

  it('lists each pair once and every duo has a source', () => {
    const keys = DUOS.map((d) => [...d.pair].sort().join('|'));
    expect(new Set(keys).size).toBe(keys.length);
    for (const d of DUOS) expect(d.sources.length).toBeGreaterThan(0);
  });

  it('finds duos in either order and ranks partners by source count', () => {
    expect(duoOf('the-flagellant', 'the-cohabitants')).not.toBeNull();
    expect(duoOf('the-sentinel', 'the-shade')).toBeNull();
    const p = partnersFor('the-makeshift-sisyphus');
    expect(p[0].id).toBe('the-embedded');
    const counts = p.map((x) => x.duo.sources.length);
    expect([...counts].sort((a, b) => b - a)).toEqual(counts);
  });
});
