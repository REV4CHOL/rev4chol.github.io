// HOVER STYLES GO INSIDE `@media (hover: hover)` (a law of the rulebook: a touch screen keeps :hover after a tap).
// Found on 2026-12-08 (the overnight round of quality-of-life fixes), on a headless 390 px touch phone: a tap on
// CONTACT's COPY EMAIL left it filled red 2.4 s later, long after its 1.6 s COPIED state, and a tapped frequency chip
// stayed lime. Twenty-odd rules on five sheets were outside the gate; only THE LIST's rows and the view toggle had it.
// This holds every sheet of src/styles but the archived ABOUT's (never touched) to the law.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Each selector that names :hover, with the @media conditions it stands inside. Comments are dropped first. */
function hoverRules(css: string): { sel: string; media: string[] }[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: { sel: string; media: string[] }[] = [];
  const stack: string[] = [];
  let buf = '';
  for (const ch of src) {
    if (ch === '{') {
      const head = buf.trim();
      buf = '';
      stack.push(head);
      if (head.includes(':hover') && !head.startsWith('@')) {
        out.push({ sel: head.replace(/\s+/g, ' '), media: stack.slice(0, -1).filter((h) => h.startsWith('@media')) });
      }
    } else if (ch === '}') {
      stack.pop();
      buf = '';
    } else if (ch === ';' && stack.length > 0) {
      buf = '';
    } else buf += ch;
  }
  return out;
}

// (stats.css is the `?stats=1` readout's own sheet, a check's tool and not the site: tests/floor-video.test.ts holds
// it to the panel's selectors alone, so its COPY button's hover stays as it is)
const SHEETS = readdirSync('src/styles').filter((f) => f.endsWith('.css') && f !== 'about-old.css' && f !== 'stats.css');

describe('every :hover style is gated on a pointer that hovers', () => {
  it('reads the sheets (the reader finds the rules it must)', () => {
    const all = SHEETS.flatMap((f) => hoverRules(readFileSync(`src/styles/${f}`, 'utf8')));
    expect(all.length).toBeGreaterThan(20);
    expect(hoverRules('@media (hover: hover) { a:hover { color: red; } }')).toEqual([{ sel: 'a:hover', media: ['@media (hover: hover)'] }]);
    expect(hoverRules('a:hover { color: red; }')).toEqual([{ sel: 'a:hover', media: [] }]);
  });

  for (const f of SHEETS) {
    it(f, () => {
      const loose = hoverRules(readFileSync(`src/styles/${f}`, 'utf8'))
        .filter((r) => !r.media.some((m) => /\(\s*hover\s*:\s*hover\s*\)/.test(m)))
        .map((r) => r.sel);
      expect(loose, `${f}: hover rules outside @media (hover: hover)`).toEqual([]);
    });
  }
});
