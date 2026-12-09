// The character screen's build suggestions panel: for the selected
// characters, the evolutions worth aiming for, the basic balls that open the
// most of them, the passives worth taking, and what to avoid — ranked by
// src/build-suggest.ts over the editorial synergy model (vm.suggestions).
// The panel rebuilds through the reconcile seam only when its content
// changes; hovering (or tapping) an entry shows the item's detail toast, and
// the entry's title lists the matched rules. Internal to the renderer facade.
import { markClearExempt } from '../clear-exempt';
import type { PainterSeam } from './seam';
import type { Reconcile } from './reconcile';
import { icon } from './dom';
import type { Suggestion } from '../build-suggest';
import type { ViewModel } from '../view-state';
import { t } from '../i18n';

export interface SuggestionsPanel {
  paint(vm: ViewModel): void;
}

export function createSuggestions({ attachToast, reconcile }: PainterSeam & { reconcile: Reconcile }): SuggestionsPanel {
  const entry = (s: Suggestion, kind: 'good' | 'bad'): HTMLElement => {
    const el = document.createElement('div');
    el.className = `suggestion ${kind}`;
    el.title = s.reasons.join('\n');
    el.innerHTML = `<img src="${icon(s.item.icon)}" alt="${s.item.name}" width="32" height="32" loading="lazy"><span class="nm">${s.item.name}</span>`;
    markClearExempt(el);
    attachToast(el, () => s.item);
    return el;
  };

  const group = (title: string, list: Suggestion[], kind: 'good' | 'bad'): HTMLElement | null => {
    if (!list.length) return null;
    const box = document.createElement('div');
    box.className = 'suggestion-group';
    const h = document.createElement('h3');
    h.textContent = t(title);
    const row = document.createElement('div');
    row.className = 'suggestion-row';
    row.append(...list.map((s) => entry(s, kind)));
    box.append(h, row);
    return box;
  };

  return {
    paint(vm) {
      const root = document.getElementById('charSuggestions');
      if (!root) return;
      const s = vm.suggestions;
      const empty = !s.neutral && !s.targets.length && !s.starters.length && !s.passives.length && !s.avoid.length;
      root.hidden = vm.selectedChars.length === 0 || empty;
      const key = [
        vm.selectedChars.map((c) => c.id).join('+'),
        s.neutral,
        ...[s.targets, s.starters, s.passives, s.avoid].map((l) => l.map((x) => x.item.id).join(',')),
      ].join('|');
      reconcile(root, key, () => {
        const head = document.createElement('h2');
        head.className = 'plan-heading';
        head.textContent = t('Build suggestions');
        const note = document.createElement('p');
        note.className = 'run-note';
        note.textContent = s.neutral
          ? t('This selection has no marked preference: any build works.')
          : t('Ranked from the site\'s synergy tags, not playtested. Hover an entry for why.');
        const groups = [
          group('Evolutions to aim for', s.targets, 'good'),
          group('Starting balls', s.starters, 'good'),
          group('Passives', s.passives, 'good'),
          group('Avoid', s.avoid, 'bad'),
        ].filter((g): g is HTMLElement => g !== null);
        const grid = document.createElement('div');
        grid.className = 'suggestion-groups';
        grid.append(...groups);
        root.replaceChildren(head, note, grid);
      });
    },
  };
}
