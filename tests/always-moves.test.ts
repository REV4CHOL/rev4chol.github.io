import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// THE SITE ALWAYS MOVES (owner, 2026-12-31: "remove the motion on-off button entirely from our website", "along with the
// motion on-off function too"). The MOTION switch, the choice it kept and the still page behind it are gone. The archived
// ABOUT (about-old.*) is never edited, so its own files are left out here; the shell clears the choice it would read.

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name).replaceAll('\\', '/')]));
const src = files('src').filter((f) => /\.(ts|css)$/.test(f) && !f.includes('about-old'));
const pages = readdirSync('.').filter((f) => f.endsWith('.html') && f !== 'about-old.html');
const read = (f: string) => readFileSync(f, 'utf8');

describe('the site always moves', () => {
  it('no switch, no still page and nothing that asks for one, in any page or file', () => {
    expect(pages.length).toBe(8);
    expect(src.length).toBeGreaterThan(100);
    for (const f of [...pages, ...src]) expect(read(f), f).not.toMatch(/hud-mtn|rvl-calm|reducedMotion|calmActive|MOTION (ON|OFF)/);
  });

  it('the old choice is named once: where the shell clears it from a visitor\'s browser', () => {
    const named = [...pages, ...src].filter((f) => read(f).includes('rvl-motion'));
    expect(named).toEqual(['src/shell/hud.ts']);
    expect(read('src/shell/hud.ts').match(/rvl-motion/g)).toHaveLength(1);
    expect(read('src/shell/hud.ts')).toContain("localStorage.removeItem('rvl-motion')");
  });

  it('and it never follows the system flag either', () => {
    for (const f of [...pages, ...src]) expect(read(f), f).not.toMatch(/prefers-reduced-motion\s*:|matchMedia\([^)]*prefers-reduced-motion/);
  });
});
