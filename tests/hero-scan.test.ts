import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// The owner, 2026-12-18, of THE GARDEN's page on their phone, the top picture ringed: "remove this CRT filter from this
// part in all work pages". The lines were the site's scan layer (base.css `.scan-layer`: a dark line every 4 px); the
// loop itself carries none. The scan layer now carries a hole over the film page's whole top section, on every
// screen; the grain is not part of it and stays.

const page = readFileSync('src/pages/project.ts', 'utf8');
const base = readFileSync('src/styles/base.css', 'utf8');

describe("no scan lines over a film page's top section", () => {
  it('the top section is armed as a hole the moment the hero mounts, on every film page', () => {
    expect(page).toMatch(/function mountHero\([^)]*\): void \{[\s\S]{0,600}armEffectHole\('hero', document\.getElementById\('p-hero'\)!\);/);
    expect(page).toContain("function armEffectHole(slot: 'player' | 'wall' | 'hero', target: HTMLElement): void {");
  });

  it('its hole goes to the scan layer only: the grain keeps the top section', () => {
    expect(page).toContain("const scanOnly = holeProps([['--hole3', hr && holeRect(hr, z, vw, vh, pad)]]);");
    expect(page).toContain("const own = el.classList.contains('scan-layer') ? [...props, ...scanOnly] : props;");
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
