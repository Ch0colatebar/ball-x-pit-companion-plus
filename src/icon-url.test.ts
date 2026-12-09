// Behaviour tests for the icon-URL join rule. These replace the old
// source-regex test that read renderer.ts as text — the contract is now
// exercised through iconUrl's interface (the renderer supplies the
// production base; tests supply any literal base).
import { describe, it, expect } from 'vitest';
import { iconUrl } from './icon-url';

describe('iconUrl: the base-relative icon join (sub-path deploy)', () => {
  // Bug history is narrated in regression.test.ts (icon-path describe block).
  it('joins base and path with exactly one slash', () => {
    expect(iconUrl('/ball-x-pit-companion', 'icons/balls/x.png')).toBe(
      '/ball-x-pit-companion/icons/balls/x.png',
    );
  });

  it('normalizes a trailing slash on the base', () => {
    expect(iconUrl('/ball-x-pit-companion/', 'icons/balls/x.png')).toBe(
      '/ball-x-pit-companion/icons/balls/x.png',
    );
  });

  it('empty base means root deploy — the explicit slash still applies', () => {
    expect(iconUrl('', 'icons/balls/x.png')).toBe('/icons/balls/x.png');
  });

  it('throws on a root-absolute path (would 404 under a sub-path deploy)', () => {
    expect(() => iconUrl('/base', '/icons/balls/x.png')).toThrow();
  });
});

describe('hdIconUrl: the smoothed icon copies', () => {
  it('swaps icons/ for icons-hd/ and keeps the join rule', async () => {
    const { hdIconUrl } = await import('./icon-url');
    expect(hdIconUrl('/base/', 'icons/passives/x.png')).toBe('/base/icons-hd/passives/x.png');
    expect(() => hdIconUrl('/base', '/icons/x.png')).toThrow();
  });
  it('every original icon has a smoothed copy on disk, at least as large', async () => {
    const { readdirSync, readFileSync, existsSync } = await import('node:fs');
    const { join } = await import('node:path');
    const size = (f: string) => { const b = readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.png') ? [join(d, e.name)] : []));
    const originals = walk('public/icons');
    expect(originals.length).toBeGreaterThan(200);
    for (const f of originals) {
      const hd = f.replace('public/icons/', 'public/icons-hd/');
      expect(existsSync(hd), hd).toBe(true);
      expect(size(hd)[0]).toBeGreaterThanOrEqual(size(f)[0]);
    }
  });
});
