// The mid-run screen ("Run"): the player marks what they hold right now and
// the screen lists what that unlocks — evolutions ready in the Fusion
// Reactor, and evolutions one component away (src/run-advisor.ts derives
// both; view-state embeds them in vm.run). The two pickers (balls, passives)
// are built once and only repaint classes (invariant 2: icons never blink);
// the held list and the two result lists rebuild through the reconcile seam
// only when their content key changes. Clicks go back through emitAction:
// a picker tile or a held chip toggles the item, a ready entry's Evolve
// button consumes its recipe. Internal to the renderer facade.
import { BALLS } from '../data/balls';
import { PASSIVES } from '../data/passives';
import { itemFor, type Item } from '../catalog';
import { markClearExempt } from '../clear-exempt';
import type { PainterSeam } from './seam';
import type { Reconcile } from './reconcile';
import { icon, verdictBadge } from './dom';
import type { RunOptionView, ViewModel } from '../view-state';
import { t, getLocale } from '../i18n';
import { DEPTH_LABELS } from '../depth-labels';

export interface RunScreen {
  build(): void;
  paint(vm: ViewModel): void;
  destroy(): void;
}

interface RunEls {
  ready: HTMLElement;
  readyEmpty: HTMLElement;
  oneAway: HTMLElement;
  oneAwayEmpty: HTMLElement;
  held: HTMLElement;
  heldEmpty: HTMLElement;
  heldCount: HTMLElement;
}

const img = (item: Item, size: number) =>
  `<img src="${icon(item.icon)}" alt="${item.name}" title="${item.name}" width="${size}" height="${size}" loading="lazy">`;

export function createRun({ emitAction, attachToast, reconcile }: PainterSeam & { reconcile: Reconcile }): RunScreen {
  let els: RunEls | null = null;
  const pickTiles = new Map<string, HTMLElement>();
  /** One picker group per structural depth: its heading counts the tiles
   *  still shown and hides when none are (like the catalog grids). */
  let groups: { heading: HTMLElement; tiles: HTMLElement[] }[] = [];

  const buildPicker = (title: 'Balls' | 'Passives'): string =>
    `<section class="run-section run-picker" data-picker="${title}">
      <h2 class="plan-heading">${t(title)}</h2>
      <p class="run-note run-needed-note">${t('A green dot marks what would complete an evolution with what you hold.')}</p>
      <div class="run-pick-grid"></div>
    </section>`;

  function build() {
    const root = document.getElementById('runView');
    if (!root) return;
    pickTiles.clear();
    root.innerHTML = `
      <p class="run-note">${t('Mark what you hold right now. Evolutions need every component at level 3 (max level).')}</p>
      <section class="run-section">
        <h2 class="plan-heading">${t('You hold')} <span class="plan-count run-held-count"></span></h2>
        <p class="plan-empty run-held-empty">${t('Click balls and passives below to add them.')}</p>
        <div class="run-held"></div>
      </section>
      <div class="run-results">
        <section class="run-section">
          <h2 class="plan-heading">${t('Ready to evolve')}</h2>
          <p class="plan-empty run-ready-empty">${t('Nothing to evolve yet with what you hold.')}</p>
          <div class="run-list run-ready"></div>
        </section>
        <section class="run-section">
          <h2 class="plan-heading">${t('One component away')}</h2>
          <p class="plan-empty run-away-empty">${t('Hold a ball or passive to see what it leads to.')}</p>
          <div class="run-list run-away"></div>
        </section>
      </div>
      ${buildPicker('Balls')}
      ${buildPicker('Passives')}`;
    const q = (s: string) => root.querySelector(s) as HTMLElement;
    els = {
      ready: q('.run-ready'),
      readyEmpty: q('.run-ready-empty'),
      oneAway: q('.run-away'),
      oneAwayEmpty: q('.run-away-empty'),
      held: q('.run-held'),
      heldEmpty: q('.run-held-empty'),
      heldCount: q('.run-held-count'),
    };
    groups = [];
    const locale = getLocale();
    const shown = (i: Item) => t(i.name);
    for (const [title, items] of [['Balls', BALLS], ['Passives', PASSIVES]] as const) {
      const picker = q(`.run-picker[data-picker="${title}"]`);
      picker.querySelector('.run-pick-grid')!.remove();
      // grouped by structural depth (basic, evolved, tier-3), alphabetical
      // inside a group in the interface language (the language switch
      // reloads, so sorting once at build is enough)
      for (const depth of [0, 1, 2] as const) {
        const list = items
          .filter((i) => i.depth === depth)
          .sort((a, b) => shown(a).localeCompare(shown(b), locale, { sensitivity: 'base' }));
        if (!list.length) continue;
        const heading = document.createElement('h3');
        heading.className = 'tier-heading run-depth-heading';
        heading.dataset.depth = String(depth);
        heading.textContent = `${DEPTH_LABELS[depth]} (${list.length})`;
        const grid = document.createElement('div');
        grid.className = 'run-pick-grid';
        grid.dataset.depth = String(depth);
        const tiles: HTMLElement[] = [];
        for (const item of list) {
          const tile = document.createElement('button');
          tile.className = 'run-pick';
          tile.dataset.id = item.id;
          tile.innerHTML = `${img(item, 36)}<span class="nm">${item.name}</span>`;
          markClearExempt(tile);
          tile.addEventListener('click', (e) => {
            e.stopPropagation();
            emitAction({ type: 'toggleRunItem', id: item.id });
          });
          attachToast(tile, () => item);
          pickTiles.set(item.id, tile);
          tiles.push(tile);
          grid.appendChild(tile);
        }
        groups.push({ heading, tiles });
        picker.append(heading, grid);
      }
    }
  }

  /** One result row: result icon + name, the recipe as icons (held ones
   *  plain, the missing one marked), and for ready rows an Evolve button. */
  function optionRow(o: RunOptionView, ready: boolean): HTMLElement {
    const row = document.createElement('div');
    row.className = `run-option${ready ? ' ready' : ''}`;
    markClearExempt(row);
    const comps = o.recipe
      .map((id) => {
        const c = itemFor(id);
        if (!c) return '';
        return `<span class="run-comp${o.missing.includes(id) ? ' missing' : ''}">${img(c, 24)}</span>`;
      })
      .join('<span class="run-plus">+</span>');
    const missingName = o.missing.length ? itemFor(o.missing[0])?.name ?? o.missing[0] : '';
    row.innerHTML =
      `<span class="run-result">${img(o.item, 40)}</span>` +
      `<span class="run-body"><span class="plan-name">${o.item.name}</span>` +
      `<span class="run-recipe">${comps}</span>` +
      (ready ? '' : `<span class="run-missing">${t('Missing: {name}', { name: missingName })}</span>`) +
      `</span>`;
    attachToast(row.querySelector('.run-result') as HTMLElement, () => o.item);
    if (o.verdict) row.appendChild(verdictBadge(o.verdict));
    if (ready) {
      const btn = document.createElement('button');
      btn.className = 'plan-btn run-evolve';
      btn.textContent = t('Evolve');
      btn.title = t('Replace the components with {name}', { name: o.item.name });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        emitAction({ type: 'runEvolve', id: o.item.id });
      });
      row.appendChild(btn);
    }
    return row;
  }

  function paint(vm: ViewModel) {
    if (!els) return;
    const run = vm.run;
    // the one component an evolution still misses: flagged on its tile
    const needed = new Set(run.oneAway.flatMap((o) => o.missing));
    for (const [id, tile] of pickTiles) {
      const s = run.picks.get(id);
      if (!s) continue;
      tile.hidden = s.hidden || s.filtered;
      tile.classList.toggle('held', s.held);
      tile.classList.toggle('needed', !s.held && needed.has(id));
      tile.setAttribute('aria-pressed', String(s.held));
    }
    for (const g of groups) {
      const count = g.tiles.filter((tile) => !tile.hidden).length;
      const depth = Number(g.heading.dataset.depth) as 0 | 1 | 2;
      const text = t(`${DEPTH_LABELS[depth]} ({n})`.replace('{n}', String(count)));
      if (g.heading.textContent !== text) g.heading.textContent = text;
      g.heading.hidden = count === 0;
      (g.heading.nextElementSibling as HTMLElement).hidden = count === 0;
    }

    const held = [...run.heldBalls, ...run.heldPassives];
    els.heldCount.textContent = t('{balls} balls · {passives} passives', { balls: run.heldBalls.length, passives: run.heldPassives.length });
    els.heldEmpty.hidden = held.length > 0;
    reconcile(els.held, held.map((i) => i.id).join(','), () => {
      els!.held.replaceChildren(
        ...held.map((item) => {
          const chip = document.createElement('button');
          chip.className = 'run-held-chip';
          chip.title = t('Remove {name}', { name: item.name });
          chip.innerHTML = `${img(item, 28)}<span>${item.name}</span><span class="plan-x" aria-hidden="true">×</span>`;
          markClearExempt(chip);
          chip.addEventListener('click', (e) => {
            e.stopPropagation();
            emitAction({ type: 'toggleRunItem', id: item.id });
          });
          return chip;
        }),
      );
    });

    // the verdict rides the content key so a character change repaints badges
    const key = (list: RunOptionView[]) =>
      list.map((o) => `${o.item.id}:${o.recipe.join('+')}:${o.verdict?.verdict ?? ''}`).join(',');
    els.readyEmpty.hidden = run.ready.length > 0;
    reconcile(els.ready, key(run.ready), () => els!.ready.replaceChildren(...run.ready.map((o) => optionRow(o, true))));
    els.oneAwayEmpty.hidden = run.oneAway.length > 0;
    reconcile(els.oneAway, key(run.oneAway), () => els!.oneAway.replaceChildren(...run.oneAway.map((o) => optionRow(o, false))));
  }

  return {
    build,
    paint,
    destroy() {
      els = null;
      pickTiles.clear();
      groups = [];
    },
  };
}
