// Regression: the fusion panel toggles visibility via the hidden attribute,
// but author display rules (.fusion-head { display: flex }) override the UA's
// [hidden] rule — the panel then shows torn states (hint + stale head). The
// global [hidden] { display: none !important } base rule is the fix; this
// test pins it to the stylesheet actually shipped.
//
// Assertions read the stylesheet and the page shell through the structured
// seam in src/test-support/styles.ts (parsed rules, DOM-parsed shell) — not
// regex slices of the source text.
import { describe, it, expect } from 'vitest';
import { globalCss, rulesFor, shellDoc } from './test-support/styles';
import {
  expectHiddenBeatsAuthorDisplay,
  expectFusionListScrollbarPermanentAndSeparated,
  expectSlotHighlightsIdentical,
} from './test-support/pins';

describe('global stylesheet', () => {
  it('forces the hidden attribute to beat author display rules', () => {
    expectHiddenBeatsAuthorDisplay();
  });

  it('fusion list keeps the scrollbar visible and separated from the rows', () => {
    expectFusionListScrollbarPermanentAndSeparated();
  });

  it('GitHub repo link matches the theme toggle button sizing', () => {
    const css = globalCss();
    // the sizing props live in one shared rule for both controls; padding is
    // square (4px) — both buttons hold a single 16px glyph, no side text
    const shared = rulesFor(css, '#themeToggle').filter((r) => r.selectors.includes('.repo-link'));
    expect(shared, '#themeToggle and .repo-link share one rule').toHaveLength(1);
    expect(shared[0].decls.get('border-radius')).toBe('4px');
    expect(shared[0].decls.get('padding')).toBe('4px');
    // bug: the toggle's emoji glyph is not square, so the button tracked the
    // glyph and drifted away from .repo-link's 26×26 box — the box is pinned
    const toggle = rulesFor(css, '#themeToggle').find((r) => r.decls.has('width'))!;
    expect(toggle, 'a #themeToggle rule pins the box').toBeTruthy();
    expect(toggle.decls.get('width')).toBe('26px');
    expect(toggle.decls.get('height')).toBe('26px');
    // bug: .repo-link had a hover border effect the toggle lacked — the two
    // buttons are a visual pair, one glowing on hover read as inconsistent
    const hover = css.filter((r) => r.selectors.some((s) => s.startsWith('.repo-link') && s.includes(':hover')));
    expect(hover, '.repo-link has no hover rule').toHaveLength(0);
  });

  it('repo link sits in the header-right cluster, right of the theme toggle', () => {
    // placement is a DOM fact — pin it against the parsed page shell
    const cluster = shellDoc().querySelector('.header-right')!;
    expect(cluster).toBeTruthy();
    const toggle = cluster.querySelector('#themeToggle');
    const repo = cluster.querySelector('.repo-link');
    expect(toggle).toBeTruthy();
    expect(repo).toBeTruthy();
    // repo link follows the toggle in the cluster (DOCUMENT_POSITION_PRECEDING = 2 —
    // the node environment has no Node global)
    expect(repo!.compareDocumentPosition(toggle!) & 2).toBeTruthy();
  });

  it('app version sits in the header-right cluster, left of the theme toggle', () => {
    const cluster = shellDoc().querySelector('.header-right')!;
    const version = cluster.querySelector('.app-version');
    const toggle = cluster.querySelector('#themeToggle');
    expect(version, '.app-version exists in header-right').toBeTruthy();
    expect(toggle, '#themeToggle exists in header-right').toBeTruthy();
    // the toggle follows the version label (DOCUMENT_POSITION_FOLLOWING = 4 —
    // the node environment has no Node global)
    expect(version!.compareDocumentPosition(toggle!) & 4).toBeTruthy();
    expect(rulesFor(globalCss(), '.app-version').length, '.app-version has a rule').toBeGreaterThan(0);
  });

  it('top menu: title, separator, then Balls/Fusions/Passives/Characters/Plan/Run with group separators', () => {
    // pins the requested menu order and the title↔button vertical alignment
    // (the h1's default heading line-height made it taller than .tab-btn)
    const doc = shellDoc();
    const nav = doc.querySelector('nav.tabs')!;
    expect(nav).toBeTruthy();
    const order = [...nav.querySelectorAll<HTMLElement>('[data-section]')].map((el) => el.dataset.section);
    expect(order).toEqual(['balls', 'fusions', 'passives', 'characters', 'plan', 'run']);
    // separators inside the nav split the five groups (Plan and Run each sit
    // in their own group behind a separator)…
    expect(nav.querySelectorAll('.tab-sep')).toHaveLength(4);
    // …and one more sits between the title and the nav
    expect(nav.previousElementSibling!.classList.contains('tab-sep')).toBe(true);
    expect(doc.querySelector('header h1')).toBeTruthy();
    const h1 = rulesFor(globalCss(), 'header h1');
    expect(h1.some((r) => r.decls.get('line-height') === '1.45'), 'header h1 pins line-height 1.45').toBe(true);
  });

  it('every section-view carries its own search box with a matching data-section', () => {
    // per-screen search is a shell contract: one .screen-search per
    // section-view, data-section naming that section (the island reads it —
    // a typo'd value silently kills that screen's search)
    const doc = shellDoc();
    const sections = ['balls', 'passives', 'characters', 'fusions', 'run'];
    for (const s of sections) {
      const view = doc.querySelector(`.section-view[data-section="${s}"]`);
      expect(view, `${s} view exists`).toBeTruthy();
      const input = view!.querySelectorAll<HTMLInputElement>('.screen-search');
      expect(input.length, `${s} view has a .screen-search`).toBe(1);
      expect(input[0].dataset.section, `${s} search box names its section`).toBe(s);
    }
  });

  it('the edition filter controls are styled and sit right of the search box', () => {
    const css = globalCss();
    for (const selector of ['.edition-filter', '.edition-loss', '.empty-filter-hint']) {
      expect(rulesFor(css, selector).length, `${selector} has a rule`).toBeGreaterThan(0);
    }
    // the search moved left to match the fusion screen; the filter takes the
    // right edge on every screen that has a search box
    for (const section of ['balls', 'passives', 'characters']) {
      const view = shellDoc().querySelector(`.section-view[data-section="${section}"]`)!;
      const search = view.querySelector('.screen-search')!;
      const filter = view.querySelector('.edition-filter')!;
      expect(search.compareDocumentPosition(filter) & 4, `${section}: search precedes filter`).toBeTruthy();
    }
  });

  it('the plan toolbar keeps Clear/Share left and the edition filter rightmost', () => {
    const toolbar = shellDoc().querySelector('.section-view[data-section="plan"] .plan-toolbar')!;
    const order = [...toolbar.children].map((el) => el.id || el.className);
    expect(order).toEqual(['planClear', 'planShare', 'plan-upgrades', 'edition-filter']);
    // the upgrades toggle keeps the auto margin that pushes it and the filter right
    const upgrades = rulesFor(globalCss(), '.plan-upgrades').find((r) => r.decls.has('margin'))!;
    expect(upgrades.decls.get('margin')).toBe('0 0 0 auto');
    const filter = rulesFor(globalCss(), '.plan-toolbar .edition-filter');
    expect(filter.map((r) => r.decls.get('margin-left')), 'plan filter has no auto margin').toContain('0');
  });

  it('the fusions screen carries a filter toolbar above the layout (panel moves down)', () => {
    const view = shellDoc().querySelector('.section-view[data-section="fusions"]')!;
    const toolbar = view.querySelector('.screen-toolbar')!;
    const layout = view.querySelector('.fusion-layout')!;
    expect(toolbar.querySelector('.edition-filter')).toBeTruthy();
    expect(toolbar.compareDocumentPosition(layout) & 4, 'toolbar precedes the layout').toBeTruthy();
  });

  it('the loss notice is a polite status line in the header', () => {
    const notice = shellDoc().querySelector('header #editionLoss')!;
    expect(notice.getAttribute('role')).toBe('status');
    expect(notice.getAttribute('aria-live')).toBe('polite');
    expect(notice.hasAttribute('hidden')).toBe(true);
  });

  it('both picked slots highlight identically (slot-2 was visually subtle)', () => {
    expectSlotHighlightsIdentical();
  });

  it('the plan invalid marks are styled', () => {
    const css = globalCss();
    for (const selector of ['.plan-entry.invalid-pair', '.plan-entry.fusion-invalid']) {
      expect(rulesFor(css, selector).length, `${selector} has a rule`).toBeGreaterThan(0);
    }
  });

  it('the fusion order presentation classes are styled', () => {
    // the result rows, exceptions section, warning line, and swap button are
    // built by the renderer — each class the skeleton/paint uses has a rule
    const css = globalCss();
    for (const selector of [
      '.fusion-result', '.fusion-result-row',
      '.fusion-exceptions', '.fusion-exception', '.fusion-exception-detail',
      '.fusion-order-notice', '.fusion-swap-btn',
    ]) {
      expect(rulesFor(css, selector).length, `${selector} has a rule`).toBeGreaterThan(0);
    }
    // the swap button shares the plan button's box styling (one action row)
    const shared = css.filter((r) => r.selectors.includes('.fusion-plan-btn') && r.selectors.includes('.fusion-swap-btn'));
    expect(shared.length, 'swap and plan buttons share a rule').toBeGreaterThan(0);
  });
});

describe('passive availability styles', () => {
  it('styles the dimmed tile, the character-specific badge, the toast reason, and the plan mark', () => {
    const css = globalCss();
    for (const selector of ['.tile.unavailable', '.tile .char-lock', '.toast .restriction', '.plan-entry.passive-invalid']) {
      expect(rulesFor(css, selector).length, `${selector} has a rule`).toBeGreaterThan(0);
    }
  });
});
