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
import { t, getLocale } from '../i18n';
import { CHARACTERS } from '../data/characters';
import { duoOf, duoTitle, partnersFor, type Partner } from '../character-duos';

const charById = new Map(CHARACTERS.map((c) => [c.id, c]));

export interface SuggestionsPanel {
  paint(vm: ViewModel): void;
}

export function createSuggestions({ attachToast, emitAction, reconcile }: PainterSeam & { reconcile: Reconcile }): SuggestionsPanel {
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

  // recommended Matchmaker partners: clicking one selects it
  const partnerEntry = ({ id, duo }: Partner): HTMLElement => {
    const ch = charById.get(id)!;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'suggestion partner';
    el.dataset.id = id;
    el.title = duoTitle(duo);
    el.innerHTML = `<img src="${icon(ch.icon)}" alt="${ch.name}" width="32" height="32" loading="lazy"><span class="nm">${ch.name}</span><span class="duo-count">${duo.sources.length}</span>`;
    markClearExempt(el);
    el.addEventListener('click', () => emitAction({ type: 'toggleChar', id }));
    return el;
  };

  const duoBlock = (ids: string[], partners: Partner[]): HTMLElement | null => {
    const box = document.createElement('div');
    box.className = 'duo-block';
    if (ids.length >= 2) {
      const duo = duoOf(ids[0], ids[1]);
      if (!duo) return null;
      const p = document.createElement('p');
      p.className = 'duo-verdict';
      p.title = duoTitle(duo);
      p.textContent = t('Recommended duo ({n} of 3 sources)', { n: duo.sources.length });
      box.append(p);
      return box;
    }
    if (!partners.length) return null;
    const h = document.createElement('h3');
    h.textContent = t('Recommended partners');
    const row = document.createElement('div');
    row.className = 'suggestion-row';
    row.append(...partners.map(partnerEntry));
    box.append(h, row);
    return box;
  };

  return {
    paint(vm) {
      const root = document.getElementById('charSuggestions');
      if (!root) return;
      const s = vm.suggestions;
      const empty = !s.neutral && !s.targets.length && !s.starters.length && !s.passives.length && !s.avoid.length;
      const ids = vm.selectedChars.map((c) => c.id);
      // partners hidden by the edition filter are absent, like their cards
      const partners = ids.length === 1 ? partnersFor(ids[0]).filter((p) => !vm.charCards.get(p.id)?.hidden) : [];
      const hasDuo = ids.length === 1 ? partners.length > 0 : ids.length >= 2 && duoOf(ids[0], ids[1]) !== null;
      root.hidden = ids.length === 0 || (empty && !hasDuo);
      const key = [
        ids.join('+'),
        partners.map((p) => p.id).join(','),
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
        const duo = ids.length ? duoBlock(ids, partners) : null;
        const duoNote = document.createElement('p');
        duoNote.className = 'run-note';
        // chosen by locale, not t(): t() would translate "Steam" as the ball name
        duoNote.textContent = getLocale() === 'fr'
          ? 'Duos conseillés par la communauté (Dexerto, ScreenRant, forum Steam) ; le chiffre indique combien de sources les citent. Clique sur un partenaire pour l\u2019ajouter.'
          : 'Duos recommended by the community (Dexerto, ScreenRant, Steam forum); the number is how many sources cite them. Click a partner to add it.';
        const parts: HTMLElement[] = [];
        if (duo) parts.push(duo, ...(ids.length === 1 ? [duoNote] : []));
        if (!empty) parts.push(head, note, grid);
        root.replaceChildren(...parts);
      });
    },
  };
}
