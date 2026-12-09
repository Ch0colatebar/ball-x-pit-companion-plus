// Run advisor: the mid-run screen's pure derivation. Given what the player
// holds right now (ball and passive ids, either namespace), which evolutions
// can be made in the Fusion Reactor now, and which are one component away?
//
// A candidate is any evolved/tier-3 item (depth > 0) the player does not
// already hold. Each candidate is judged on its best surviving recipe (the
// recipes the caller hands in are already edition-gated): every component
// held → `ready`; exactly one missing → `oneAway` (the missing id is named).
// Recipes never cross namespaces (catalog invariant 1), so one held set can
// serve both graphs without a ball ever completing a passive recipe.
//
// The game requires level-3 (max level) components for an evolution; the
// advisor cannot know levels, so the screen states that caveat instead of
// modelling it. Ordering: deeper results first (tier-3 before evolved), then
// recipes that use more held components, then name — a stable, explainable
// order the renderer paints as is.
import type { Item } from './catalog';

export interface RunOption {
  /** The evolution this recipe makes. */
  item: Item;
  /** The recipe judged (the best one for this item). */
  recipe: readonly string[];
  /** Recipe components not held — empty for `ready`, one id for `oneAway`. */
  missing: readonly string[];
}

export interface RunAdvice {
  ready: RunOption[];
  oneAway: RunOption[];
}

export interface AdviseInput {
  /** Every candidate the screen may suggest (the edition-visible items). */
  items: readonly Item[];
  /** The ids the player holds now. */
  held: ReadonlySet<string>;
  /** The item's surviving recipes (edition-gated by the caller). */
  recipesOf: (item: Item) => readonly (readonly string[])[];
}

const byOrder = (a: RunOption, b: RunOption): number =>
  b.item.depth - a.item.depth ||
  (b.recipe.length - b.missing.length) - (a.recipe.length - a.missing.length) ||
  a.item.name.localeCompare(b.item.name);

/** Judge every candidate against the held set. Pure; no catalog reads. */
export function adviseRun({ items, held, recipesOf }: AdviseInput): RunAdvice {
  const ready: RunOption[] = [];
  const oneAway: RunOption[] = [];
  for (const item of items) {
    if (item.depth === 0 || held.has(item.id)) continue;
    let best: RunOption | null = null;
    for (const recipe of recipesOf(item)) {
      if (!recipe.length) continue;
      const missing = recipe.filter((id) => !held.has(id));
      // a recipe the player has nothing of is not a lead — skip it
      if (missing.length === recipe.length) continue;
      if (!best || missing.length < best.missing.length) best = { item, recipe, missing };
    }
    if (!best) continue;
    if (best.missing.length === 0) ready.push(best);
    else if (best.missing.length === 1) oneAway.push(best);
  }
  return { ready: ready.sort(byOrder), oneAway: oneAway.sort(byOrder) };
}

/** The held set after evolving `option`: its components are consumed and
 *  the result is held instead. Order of the remaining ids is kept. A no-op
 *  (same list) when the option is not ready. */
export function applyEvolution(held: readonly string[], option: Pick<RunOption, 'item' | 'recipe' | 'missing'>): string[] {
  if (option.missing.length) return [...held];
  const consumed = new Set(option.recipe);
  return [...held.filter((id) => !consumed.has(id)), option.item.id];
}
