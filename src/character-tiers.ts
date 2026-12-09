// Community tier list for the characters (hand-maintained, not generated).
// A consensus of three published lists, re-checked 2026-12-09:
//   Dexerto (updated 2026-11-12, includes Risen Ballbylon)
//     https://www.dexerto.com/wikis/ball-x-pit/character-tier-list-2/
//   urgametips (Naturalist Update, 2026-08)
//     https://urgametips.com/ball-x-pit-character-tier-list/
//   TheGamer (2025-10, base game at launch) — tie-break only
//     https://www.thegamer.com/ball-x-pit-best-characters-tier-list/
// Rule: average the two recent lists (S=4 … C=1); a half-tier split is settled
// by TheGamer, else rounds down. DLC rows come from Dexerto alone. No source
// goes below C: the D tier holds the two auto-play characters every source
// ranks last (an editorial call). The False Messiah (Twitch votes) is unranked.
// `disputed` marks a two-tier disagreement between the sources.

export type Tier = 'S' | 'A' | 'B' | 'C' | 'D';

export const TIER_ORDER: readonly Tier[] = ['S', 'A', 'B', 'C', 'D'];

export interface CharacterTier {
  tier: Tier;
  disputed?: boolean;
}

export const CHARACTER_TIERS: Readonly<Record<string, CharacterTier>> = {
  'the-itchy-finger': { tier: 'S' },
  'the-makeshift-sisyphus': { tier: 'S' },
  'the-shieldbearer': { tier: 'S' },
  'the-cohabitants': { tier: 'S' },
  'the-tunneller': { tier: 'S' },
  'the-spendthrift': { tier: 'A' },
  'the-empty-nester': { tier: 'A', disputed: true },
  'the-repentant': { tier: 'A', disputed: true },
  'the-juggler': { tier: 'A' },
  'the-warrior': { tier: 'A' },
  'the-physicist': { tier: 'A' },
  'the-sentinel': { tier: 'A' },
  'the-recollector': { tier: 'A' },
  'the-potager': { tier: 'A' },
  'the-conduit': { tier: 'A' },
  'the-embedded': { tier: 'B', disputed: true },
  'the-carouser': { tier: 'B', disputed: true },
  'the-ballbearer': { tier: 'B' },
  'the-shade': { tier: 'B' },
  'the-flagellant': { tier: 'B' },
  'the-falconer': { tier: 'B' },
  'the-tiptoer': { tier: 'B' },
  'the-hoary-hoarder': { tier: 'B' },
  'the-right-hand-man': { tier: 'B' },
  'the-wallbreaker': { tier: 'B' },
  'the-scandalmonger': { tier: 'B' },
  'the-scrupulous-scoundrel': { tier: 'B' },
  'the-tactician': { tier: 'C' },
  'the-cogitator': { tier: 'D' },
  'the-radical': { tier: 'D' },
};

/** Ids that are deliberately unranked. */
export const UNRANKED: readonly string[] = ['the-false-messiah'];

export function tierOf(id: string): CharacterTier | null {
  return CHARACTER_TIERS[id] ?? null;
}

/** Sort rank: tier order, unranked last. */
export function tierRank(id: string): number {
  const t = tierOf(id);
  return t ? TIER_ORDER.indexOf(t.tier) : TIER_ORDER.length;
}

/** Stable sort by tier, keeping the source order inside a tier. */
export function byTier<T extends { id: string }>(items: readonly T[]): T[] {
  return items
    .map((it, i) => ({ it, i }))
    .sort((a, b) => tierRank(a.it.id) - tierRank(b.it.id) || a.i - b.i)
    .map(({ it }) => it);
}
