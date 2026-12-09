// The character cards: built once; selection and the edition filter repaint
// attributes/classes in place (hidden content is absent, not dimmed). An
// empty grid shows the one filter hint. Internal to the renderer facade; the
// card registry belongs to the renderer instance (createCharacters).
import { CHARACTERS, type Character } from '../data/characters';
import { ballMap } from '../catalog';
import { byTier, tierOf } from '../character-tiers';
import type { PainterSeam } from './seam';
import { markClearExempt } from '../clear-exempt';
import { emptyFilterHint, icon } from './dom';
import type { ViewModel } from '../view-state';

/** One renderer instance's character-card painters. */
export interface Characters {
  /** Build the cards once (safe to call again: the registry resets). */
  build(): void;
  /** Repaint selection/filter/blocked state in place. */
  paint(vm: ViewModel): void;
  /** Drop the card registry (destroy()). */
  destroy(): void;
}

export function createCharacters({ emitAction, attachToast }: PainterSeam): Characters {
  let charCards: { ch: Character; card: HTMLElement }[] = [];
  let empty: HTMLElement | null = null;

  function build() {
    const wrap = document.getElementById('charactersGrid')!;
    wrap.innerHTML = '';
    charCards = [];
    // built once, toggled by paint — hiding a card never removes its <img>
    empty = emptyFilterHint();
    wrap.appendChild(empty);
    // ordered by community tier (S first), source order inside a tier
    for (const ch of byTier(CHARACTERS)) {
      const card = document.createElement('div');
      card.className = 'char-card';
      card.dataset.id = ch.id;
      markClearExempt(card);
      const base = ch.baseBallId ? ballMap.get(ch.baseBallId) : null;
      const tier = tierOf(ch.id);
      card.innerHTML = `
        ${tier
          ? `<div class="char-tier tier-${tier.tier}" title="${tier.disputed ? 'Community tier (sources disagree)' : 'Community tier'}">${tier.tier}${tier.disputed ? ' ↕' : ''}</div>`
          : ''}
        <img src="${icon(ch.icon)}" alt="${ch.name}" width="96" height="96" loading="lazy">
        <div class="char-name">${ch.name}</div>
        <div class="char-quirk">${ch.quirk}</div>
        ${base
          ? `<div class="char-base" title="Base ball"><img src="${icon(base.icon)}" alt="${base.name}" width="24" height="24"><span>${base.name}</span></div>`
          : '<div class="char-base none">no base ball</div>'}`;
      card.addEventListener('click', () => {
        emitAction({ type: 'toggleChar', id: ch.id });
      });
      // hovering the base-ball chip shows that ball's toast
      const baseChip = card.querySelector('.char-base');
      if (baseChip) {
        baseChip.addEventListener('mouseenter', (e) => e.stopPropagation());
        baseChip.addEventListener('mouseleave', (e) => e.stopPropagation());
        attachToast(baseChip as HTMLElement, () => (base ? base : null));
      }
      charCards.push({ ch, card });
      wrap.appendChild(card);
    }
  }

  function paint(vm: ViewModel) {
    let anyVisible = false;
    for (const { ch, card } of charCards) {
      const c = vm.charCards.get(ch.id);
      if (!c) continue;
      // the edition filter: hidden content is absent, not dimmed
      card.hidden = c.hidden;
      if (!c.hidden) anyVisible = true;
      card.classList.toggle('selected', c.selected);
      card.classList.toggle('filtered', c.filtered);
      // Matchmaker pairing restriction: dimmed, not-allowed cursor, and a
      // tooltip naming the held character. The card stays clickable (the
      // dispatch is a no-op) so the native tooltip keeps working — disabled
      // elements suppress mouse events.
      card.classList.toggle('blocked', c.blocked);
      card.title = c.blockedBy ? `can't pair with ${c.blockedBy}` : '';
    }
    if (empty) empty.hidden = anyVisible;
  }

  return {
    build,
    paint,
    destroy() {
      charCards = [];
      empty = null;
    },
  };
}
