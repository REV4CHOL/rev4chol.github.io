import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// The owner, 2026-12-18, of THE GARDEN's page on their phone, the top picture ringed: "remove this CRT filter from this
// part in all work pages". The lines were the site's scan layer (base.css `.scan-layer`: a dark line every 4 px); the
// loop itself carries none. Asked whether the grain should go too: "yes the grain too". Both film layers (the scan
// lines and the grain) now carry a hole over the film page's whole top section, on every screen.

const page = readFileSync('src/pages/project.ts', 'utf8');
const base = readFileSync('src/styles/base.css', 'utf8');

describe("no scan lines and no grain over a film page's top section", () => {
  it('the top section is armed as a hole the moment the hero mounts, on every film page', () => {
    expect(page).toMatch(/function mountHero\([^)]*\): void \{[\s\S]{0,600}armEffectHole\('hero', document\.getElementById\('p-hero'\)!\);/);
    expect(page).toContain("function armEffectHole(slot: 'player' | 'wall' | 'hero', target: HTMLElement): void {");
  });

  it('its hole goes to both layers, the grain as well as the scan lines', () => {
    expect(page).toContain("['--hole3', hr && holeRect(hr, z, vw, vh, pad)],");
    expect(page).not.toContain('scanOnly');
    const sync = page.slice(page.indexOf('function syncHoles(): void {'));
    expect(sync.slice(0, sync.indexOf('\n}'))).toMatch(/document\.getElementById\('grain'\),\s*document\.querySelector<HTMLElement>\('\.scan-layer'\)/);
  });

  it("the layers' mask has a third carved place, empty wherever it is not set", () => {
    const rule = base.slice(base.indexOf('#grain.has-hole, .scan-layer.has-hole {'));
    const body = rule.slice(0, rule.indexOf('}'));
    expect(body.match(/linear-gradient\(#000 0 0\)/g)?.length).toBe(4);
    expect(body).toContain('var(--hole3-x, -9999px) var(--hole3-y, -9999px)');
    expect(body).toContain('var(--hole3-w, 0) var(--hole3-h, 0)');
    expect(body).toContain('mask-composite: exclude;');
  });
});
