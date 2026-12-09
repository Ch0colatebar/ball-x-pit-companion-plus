// Build suggestions: the character screen's ranked "what to aim for" lists,
// derived from the site's editorial synergy model (character verdict rules
// over item tags — the same rules src/synergy.ts paints as red/green
// badges). Pure: the caller hands in the visible items, the graph to walk,
// and which passives the selected characters can use.
//
// Scoring, per item: +2 for each distinct green tag of a selected character
// it carries, -3 for each red one (red outweighs green, matching synergy's
// red-wins rule). The `*passives` wildcard counts once for every passive.
// Base balls additionally earn +1 for each green-scored evolution they feed
// into (the closure down the visible graph), so a starting ball that opens
// many good evolutions ranks above one that opens few. Ties break on depth
// (tier-3 first) then name, so the lists are stable.
//
// This is the editorial model, not playtested advice; the screen says so.
import type { Item } from './catalog';
import type { Character } from './data/characters';
import { closure, type Graph } from './graph';

export interface Suggestion {
  item: Item;
  score: number;
  /** Why: the matched rules, `Character: note` (or the tag when no note). */
  reasons: string[];
}

export interface BuildSuggestions {
  /** Evolved/tier-3 balls worth aiming for. */
  targets: Suggestion[];
  /** Basic balls that open the most good evolutions. */
  starters: Suggestion[];
  /** Passives worth taking (the selected characters can use them). */
  passives: Suggestion[];
  /** Balls and passives the selected characters clash with. */
  avoid: Suggestion[];
  /** True when the selected characters carry no verdict rule at all — the
   *  screen says "no preference" instead of painting empty lists. */
  neutral: boolean;
}

export interface SuggestInput {
  chars: readonly Character[];
  balls: readonly Item[];
  passives: readonly Item[];
  ballGraph: Graph;
  /** Whether a passive is usable by the selected characters. */
  passiveUsable: (passive: Item) => boolean;
  /** Entries per list (default 6). */
  limit?: number;
}

const GREEN = 2;
const RED = -3;

function scoreItem(item: Item, chars: readonly Character[], passive: boolean): Suggestion {
  let score = 0;
  const reasons: string[] = [];
  const seen = new Set<string>();
  for (const ch of chars) {
    for (const rule of ch.verdicts) {
      const hit = (rule.tag === '*passives' && passive) || item.tags.includes(rule.tag);
      const key = `${rule.verdict}:${rule.tag}`;
      if (!hit || seen.has(key)) continue;
      seen.add(key);
      score += rule.verdict === 'green' ? GREEN : RED;
      reasons.push(`${ch.name}: ${rule.note ?? rule.tag}`);
    }
  }
  return { item, score, reasons };
}

const byRank = (a: Suggestion, b: Suggestion): number =>
  b.score - a.score || b.item.depth - a.item.depth || a.item.name.localeCompare(b.item.name);

export function suggestBuild({ chars, balls, passives, ballGraph, passiveUsable, limit = 6 }: SuggestInput): BuildSuggestions {
  const neutral = chars.every((c) => c.verdicts.length === 0);
  if (!chars.length || neutral) return { targets: [], starters: [], passives: [], avoid: [], neutral: chars.length > 0 };

  const ballScores = new Map(balls.map((b) => [b.id, scoreItem(b, chars, false)]));
  const goodEvolved = new Set([...ballScores.values()].filter((s) => s.item.depth > 0 && s.score > 0).map((s) => s.item.id));

  const targets = [...ballScores.values()].filter((s) => s.item.depth > 0 && s.score > 0).sort(byRank);

  const starters = balls
    .filter((b) => b.depth === 0)
    .map((b) => {
      const own = ballScores.get(b.id)!;
      const opens = [...closure([b.id], ballGraph, true)].filter((id) => id !== b.id && goodEvolved.has(id)).length;
      const reasons = opens ? [...own.reasons, `opens ${opens} good evolution${opens > 1 ? 's' : ''}`] : own.reasons;
      return { item: b, score: own.score + opens, reasons };
    })
    .filter((s) => s.score > 0 && ballScores.get(s.item.id)!.score >= 0)
    .sort(byRank);

  const passiveScores = passives.filter(passiveUsable).map((p) => scoreItem(p, chars, true));
  const goodPassives = passiveScores.filter((s) => s.score > 0).sort(byRank);

  const avoid = [...ballScores.values(), ...passiveScores]
    .filter((s) => s.score < 0)
    .sort((a, b) => a.score - b.score || b.item.depth - a.item.depth || a.item.name.localeCompare(b.item.name));

  return {
    targets: targets.slice(0, limit),
    starters: starters.slice(0, limit),
    passives: goodPassives.slice(0, limit),
    avoid: avoid.slice(0, limit),
    neutral: false,
  };
}
