// Build suggestion tests (src/build-suggest.ts): the ranking rules over the
// editorial verdict model, pinned on the real catalog.
import { describe, it, expect } from 'vitest';
import { suggestBuild } from './build-suggest';
import { BALLS } from './data/balls';
import { PASSIVES } from './data/passives';
import { CHARACTERS } from './data/characters';
import { ballMap } from './catalog';
import { verdictFor } from './synergy';

const char = (name: string) => CHARACTERS.find((c) => c.name === name)!;
const run = (names: string[], passiveUsable: (p: { id: string }) => boolean = () => true) =>
  suggestBuild({ chars: names.map(char), balls: BALLS, passives: PASSIVES, ballGraph: ballMap, passiveUsable });

describe('suggestBuild', () => {
  it('no character selected: empty, not neutral', () => {
    expect(run([])).toEqual({ targets: [], starters: [], passives: [], avoid: [], neutral: false });
  });
  it('a character with no verdict rule is neutral', () => {
    expect(run(['The Warrior']).neutral).toBe(true);
  });
  it('every suggested target is evolved, green-badged, and explained', () => {
    const s = run(['The Itchy Finger']);
    expect(s.targets.length).toBeGreaterThan(0);
    for (const t of s.targets) {
      expect(t.item.depth).toBeGreaterThan(0);
      expect(verdictFor(t.item, [char('The Itchy Finger')])?.verdict).toBe('green');
      expect(t.reasons.length).toBeGreaterThan(0);
    }
  });
  it('starters are basic balls that are not red', () => {
    const s = run(['The Empty Nester']);
    for (const t of s.starters) {
      expect(t.item.depth).toBe(0);
      expect(verdictFor(t.item, [char('The Empty Nester')])?.verdict).not.toBe('red');
    }
  });
  it('avoid lists the clashes (Empty Nester: baby balls)', () => {
    const s = run(['The Empty Nester']);
    expect(s.avoid.length).toBeGreaterThan(0);
    for (const a of s.avoid) expect(verdictFor(a.item, [char('The Empty Nester')])?.verdict).toBe('red');
  });
  it('never suggests a passive the characters cannot use', () => {
    const s = run(['The Shade'], (p) => p.id !== PASSIVES[0].id);
    expect(s.passives.some((p) => p.item.id === PASSIVES[0].id)).toBe(false);
  });
  it('lists are capped and ranked by score', () => {
    const s = run(['The Cohabitants']);
    expect(s.targets.length).toBeLessThanOrEqual(6);
    const scores = s.targets.map((t) => t.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });
});
