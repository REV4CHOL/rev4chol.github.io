import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// The owner, 2026-12-19, after the film pages' top section went clean: "remove all the grain and CRT effects from the
// primary work section too". WORK (the film wall, THE LIST, the phone's strip: one page, works.html, and since
// 2026-12-23 the landing page index.html, the same page at the bare address) makes neither the
// grain nor the scan-line layer, and the strip's panes carry no scan lines of their own. Every other page keeps both.

const grain = readFileSync('src/shell/grain.ts', 'utf8');
const works = readFileSync('works.html', 'utf8');
const reel = readFileSync('src/works/reel-view.ts', 'utf8');
const css = readFileSync('src/styles/components.css', 'utf8');

describe('no grain and no scan lines on WORK', () => {
  it('the film layers are not made on the WORK page, before either is created', () => {
    expect(works).toContain('<body class="page-work">');
    expect(readFileSync('index.html', 'utf8')).toContain('<body class="page-work">');
    const mount = grain.slice(grain.indexOf('export function mountAtmosphere(): void {'));
    const skip = mount.indexOf("if (document.body.classList.contains('page-work')) return;");
    expect(skip).toBeGreaterThan(0);
    expect(skip).toBeLessThan(mount.indexOf("document.createElement('div')"));
  });

  it("the phone strip's panes carry no scan lines", () => {
    expect(reel).not.toContain('rl-scan');
    expect(css).not.toContain('.rl-scan {');
  });

  it('the other pages still make them (only WORK is named)', () => {
    expect(grain.match(/page-work/g)?.length).toBe(1);
    for (const page of ['home.html', 'project.html', 'about.html', 'contact.html', 'story.html']) {
      expect(readFileSync(page, 'utf8'), page).not.toContain('class="page-work"');
    }
  });
});
