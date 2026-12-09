// The mid-run screen through view-state's one interface (dispatch → vm.run):
// holding, evolving, clearing, the edition filter's drop rule, and the
// character verdict on each result. Pure logic lives in run-advisor.test.ts.
import { describe, it, expect } from 'vitest';
import { createViewState } from './view-state';
import { BALLS } from './data/balls';
import { CHARACTERS } from './data/characters';

const evolved = BALLS.find((b) => b.depth === 1 && b.edition === 'base-game' && b.recipes.length === 1)!;
const [compA, compB] = evolved.recipes[0];
const dlcBall = BALLS.find((b) => b.edition === 'dlc-risen-ballbylon')!;

describe('mid-run screen (view-state)', () => {
  it('holding both components makes the evolution ready', () => {
    const view = createViewState();
    view.dispatch({ type: 'toggleRunItem', id: compA });
    let vm = view.dispatch({ type: 'toggleRunItem', id: compB });
    expect(vm.run.ready.map((o) => o.item.id)).toContain(evolved.id);
    expect(vm.run.heldBalls.map((b) => b.id)).toEqual([compA, compB]);
    expect(vm.run.picks.get(compA)!.held).toBe(true);
    vm = view.dispatch({ type: 'toggleRunItem', id: compB });
    expect(vm.run.ready.map((o) => o.item.id)).not.toContain(evolved.id);
    expect(vm.run.oneAway.map((o) => o.item.id)).toContain(evolved.id);
  });

  it('evolve consumes the components and holds the result', () => {
    const view = createViewState();
    view.dispatch({ type: 'toggleRunItem', id: compA });
    view.dispatch({ type: 'toggleRunItem', id: compB });
    const vm = view.dispatch({ type: 'runEvolve', id: evolved.id });
    expect(view.runSnapshot()).toEqual([evolved.id]);
    expect(vm.run.ready.map((o) => o.item.id)).not.toContain(evolved.id);
  });

  it('evolve is a no-op for something not ready', () => {
    const view = createViewState();
    view.dispatch({ type: 'toggleRunItem', id: compA });
    view.dispatch({ type: 'runEvolve', id: evolved.id });
    expect(view.runSnapshot()).toEqual([compA]);
  });

  it('clearRun empties the held list; the section clear does not', () => {
    const view = createViewState();
    view.dispatch({ type: 'toggleRunItem', id: compA });
    view.dispatch({ type: 'clear', section: 'run' });
    expect(view.runSnapshot()).toEqual([compA]);
    view.dispatch({ type: 'clearRun' });
    expect(view.runSnapshot()).toEqual([]);
  });

  it('hydrateRun ignores unknown ids and drops edition-hidden ones', () => {
    const view = createViewState();
    view.dispatch({ type: 'hydrateRun', ids: [compA, 'not-a-ball', dlcBall.id] });
    expect(view.runSnapshot()).toEqual([compA]);
  });

  it('turning an edition off drops held items of that edition', () => {
    const view = createViewState({ editions: ['base-game', 'dlc-risen-ballbylon'] });
    view.dispatch({ type: 'toggleRunItem', id: dlcBall.id });
    const vm = view.dispatch({ type: 'toggleEdition', edition: 'dlc-risen-ballbylon' });
    expect(view.runSnapshot()).toEqual([]);
    expect(vm.editionDroppedCount).toBe(1);
  });

  it('search filters the pickers by name', () => {
    const view = createViewState();
    const vm = view.dispatch({ type: 'search', section: 'run', query: evolved.name });
    expect(vm.run.picks.get(evolved.id)!.filtered).toBe(false);
    expect([...vm.run.picks.values()].some((p) => p.filtered)).toBe(true);
  });

  it('results carry the selected characters\' verdict', () => {
    const view = createViewState();
    const ch = CHARACTERS.find((c) => c.verdicts.some((v) => v.verdict === 'red' && evolved.tags.includes(v.tag)))
      ?? CHARACTERS.find((c) => c.verdicts.some((v) => evolved.tags.includes(v.tag)));
    view.dispatch({ type: 'toggleRunItem', id: compA });
    let vm = view.dispatch({ type: 'toggleRunItem', id: compB });
    expect(vm.run.ready.find((o) => o.item.id === evolved.id)!.verdict).toBeNull();
    if (!ch) return; // no rule touches this ball: nothing further to pin
    vm = view.dispatch({ type: 'toggleChar', id: ch.id });
    expect(vm.run.ready.find((o) => o.item.id === evolved.id)!.verdict).not.toBeNull();
  });
});

describe('build suggestions (view-state)', () => {
  it('appear for a selected character with rules, and clear with it', () => {
    const view = createViewState();
    const ch = CHARACTERS.find((c) => c.name === 'The Itchy Finger')!;
    let vm = view.dispatch({ type: 'toggleChar', id: ch.id });
    expect(vm.suggestions.targets.length).toBeGreaterThan(0);
    vm = view.dispatch({ type: 'toggleChar', id: ch.id });
    expect(vm.suggestions.targets).toEqual([]);
  });
});
