import { describe, it, expect } from 'vitest';
import { CHARACTERS } from './data/characters';
import { CHARACTER_TIERS, UNRANKED, byTier, tierOf, TIER_ORDER } from './character-tiers';

describe('character tiers', () => {
  it('ranks every character except the deliberately unranked ones', () => {
    for (const ch of CHARACTERS) {
      if (UNRANKED.includes(ch.id)) expect(tierOf(ch.id)).toBeNull();
      else expect(tierOf(ch.id), ch.id).not.toBeNull();
    }
  });

  it('names only real characters', () => {
    const ids = new Set(CHARACTERS.map((c) => c.id));
    for (const id of [...Object.keys(CHARACTER_TIERS), ...UNRANKED]) expect(ids.has(id), id).toBe(true);
  });

  it('sorts by tier, stable inside a tier, unranked last', () => {
    const sorted = byTier(CHARACTERS);
    expect(sorted).toHaveLength(CHARACTERS.length);
    const ranks = sorted.map((c) => (tierOf(c.id) ? TIER_ORDER.indexOf(tierOf(c.id)!.tier) : 99));
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
    expect(sorted.at(-1)!.id).toBe('the-false-messiah');
    const s = sorted.filter((c) => tierOf(c.id)?.tier === 'S').map((c) => c.id);
    const orig = CHARACTERS.filter((c) => tierOf(c.id)?.tier === 'S').map((c) => c.id);
    expect(s).toEqual(orig);
  });
});
