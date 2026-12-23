import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { narrowCss } from '../src/lib/narrow-css';

// WHICH BLOCKS A NARROW PC WINDOW READS AS A TABLET (owner, 2026-11-25: "Tablet layout: below a floor width the window
// gets the layout a tablet gets, with readable words. Wide windows keep your poster lock exactly as now."). Every
// pointer-gated block says on the line above it whether it is LAYOUT (a narrow window reads it as a touch screen would)
// or TOUCH (left as it is: a narrow PC is still a mouse: hover, the cursor, no press areas, no veil, the volume slider).
// A new pointer-gated block must say which; this list says what each one is.
const STYLES = 'src/styles/';
const sheets = readdirSync(STYLES).filter((f) => f.endsWith('.css') && f !== 'about-old.css').sort();
const lines = (f: string) => readFileSync(STYLES + f, 'utf8').replace(/\r\n/g, '\n').split('\n');

const marks = sheets.flatMap((f) => {
  const L = lines(f);
  return L.flatMap((l, i) => {
    const m = /^\/\* narrow: (\w+) \*\/$/.exec(l);
    return m ? [`${f} ${m[1]} ${L[i + 1].replace(/\s*\{.*$/, '')}`] : [];
  });
});

const LAYOUT = [
  'about.css layout @media (pointer: coarse) and (min-width: 761px)',
  'about.css layout @media (pointer: coarse) and (min-width: 761px) and (max-width: 999px)',
  'about.css layout @media (pointer: coarse) and (min-width: 1000px)',
  'about.css layout @media (max-width: 760px) and (pointer: coarse)',
  'about.css layout @media (pointer: fine)', // the 1440 pins: a narrow window takes the fluid sizes instead
  'components.css layout @media (max-width: 640px) and (pointer: coarse)', // the nav stacks
  'components.css layout @media (max-width: 640px) and (pointer: coarse)', // the corner readouts
  'components.css layout @media (max-width: 640px) and (pointer: coarse)', // the nav's sizes
  'components.css layout @media (pointer: fine)', // the 1440 pins
  'components.css layout @media (max-width: 640px) and (pointer: coarse)', // the kicker
  'components.css layout @media (max-width: 640px) and (pointer: coarse)', // the phone's poster
  'components.css layout @media (min-width: 641px) and (pointer: coarse)', // the tablet's poster at 60 % (owner)
  'components.css layout @media (pointer: coarse) and (orientation: landscape) and (max-height: 480px)',
  'components.css layout @media (max-width: 640px) and (pointer: coarse)', // the legend on a phone
  'components.css layout @media (pointer: coarse) and (min-width: 641px)', // the legend wraps between its pieces
  'components.css layout @media (max-width: 640px) and (pointer: coarse)', // THE LIST's rows
  'components.css layout @media (min-width: 641px) and (max-width: 999px) and (pointer: coarse)', // THE LIST's gold line on an upright tablet
  'components.css layout @media (min-width: 641px) and (max-width: 1047px) and (pointer: coarse)', // WORK's foot readouts make room for the tabs
  'components.css layout @media (max-width: 640px) and (pointer: coarse)', // the chapter switch
  'components.css layout @media (max-width: 640px) and (pointer: coarse)', // the phone's chrome
  'contact.css layout @media (pointer: fine), (pointer: coarse) and (min-width: 1120px) and (orientation: landscape)', // the radar beside the address
  'contact.css layout @media (pointer: fine)', // the console's height on a computer (2026-12-23)
  'contact.css layout @media (max-width: 760px) and (pointer: coarse)',
  'project.css layout @media (max-width: 760px) and (pointer: coarse)',
  'project.css layout @media (pointer: coarse) and (min-width: 761px) and (orientation: portrait)',
  'project.css layout @media (max-width: 900px) and (pointer: coarse)',
  'project.css layout @media (min-width: 1100px), (pointer: fine)', // the wide film grid: a narrow window from 1100 up
  'project.css layout @media (max-width: 1099px) and (pointer: coarse)',
  'project.css layout @media (max-width: 760px) and (pointer: coarse)',
  'project.css layout @media (max-width: 760px) and (pointer: coarse)',
  'project.css layout @media (min-width: 1100px), (pointer: fine)',
  'project.css layout @media (max-width: 760px) and (pointer: coarse)', // the private film's notice on a phone
  'story.css layout @media (max-width: 720px) and (pointer: coarse)', // STORY's phone block (browser zoom is not a phone)
];

describe('every pointer-gated block says what a narrow PC window does with it', () => {
  it('each @media that names a pointer carries a marker on the line above it', () => {
    for (const f of sheets) {
      const L = lines(f);
      L.forEach((l, i) => {
        if (/@media[^{]*pointer/.test(l)) expect(L[i - 1], `${f}:${i + 1} ${l}`).toMatch(/^\/\* narrow: (layout|touch) \*\/$/);
      });
    }
  });

  it('the layout blocks are these, in this order (30)', () => {
    expect(marks.filter((m) => m.includes(' layout '))).toEqual(LAYOUT);
  });

  it('everything else is touch, left as it is (20)', () => {
    const touch = marks.filter((m) => m.includes(' touch '));
    expect(touch).toHaveLength(20);
    // (two marks of one sheet can read the same, so the sheets that have such twins are counted)
    expect(touch.filter((t) => t.startsWith('project.css '))).toHaveLength(4);
    expect(touch.filter((t) => t.startsWith('about.css '))).toHaveLength(2);
    for (const t of [
      'base.css touch @media (pointer: fine)', // the site's cursor
      'components.css touch @media (pointer: coarse)', // the switch row's veil, the legend leaving while a pane is awake
      'components.css touch @media (pointer: coarse) and (min-width: 641px)', // the 44 px press areas
      'project.css touch @media (pointer: fine)', // the volume slider
      'project.css touch @media (pointer: coarse)', // the bar's finger sizes
    ]) expect(touch).toContain(t);
  });

  it("the film page's two ways on have a finger's press box, on touch only (the review's scan, 2026-12-23)", () => {
    const css = readFileSync(STYLES + 'project.css', 'utf8').replace(/\r\n/g, '\n');
    const block = /\/\* narrow: touch \*\/\n@media \(pointer: coarse\) \{\n  \.p-back, \.p-nextlink \{ position: relative; \}[\s\S]*?\n\}/.exec(css)?.[0] ?? '';
    expect(block).toMatch(/\.p-back::after, \.p-nextlink::after \{[^}]*top: calc\(50% - max\(50%, 22px\)\); height: max\(100%, 44px\)/);
  });

  it("ABOUT's social pills have CONTACT's press box, on touch only, after the pill's own rule (the review's scan, 2026-12-23)", () => {
    const css = readFileSync(STYLES + 'about.css', 'utf8').replace(/\r\n/g, '\n');
    const block = /\/\* narrow: touch \*\/\n@media \(pointer: coarse\) \{\n  \.a-social \{ position: relative; white-space: nowrap; \}[\s\S]*?\n\}/.exec(css);
    expect(block?.[0] ?? '').toMatch(/\.a-social::after \{[^}]*top: calc\(50% - 22px\); height: 44px/);
    expect(block?.index ?? -1).toBeGreaterThan(css.indexOf('\n.a-social {'));
  });

  it('the homepage keeps its clip on a narrow window: the rule stands in a block of its own, left as it is', () => {
    const css = readFileSync(STYLES + 'components.css', 'utf8').replace(/\r\n/g, '\n');
    expect(css).toContain('/* narrow: touch */\n@media (pointer: fine) {\n  /* the home poster never scrolls');
    const at = css.indexOf('html:has(> body.page-home) { overflow-y: clip; }');
    expect(css.lastIndexOf('/* narrow: ', at)).toBe(css.lastIndexOf('/* narrow: touch */', at));
  });

  it('every sheet passes the transform, and each marked sheet gets its mirrors', () => {
    for (const f of sheets) {
      const out = narrowCss(readFileSync(STYLES + f, 'utf8'));
      const want = marks.filter((m) => m.startsWith(f + ' layout') && !m.endsWith('@media (pointer: fine)')).length;
      expect(out.split('/* narrow: mirror */').length - 1, f).toBe(want);
    }
  });
});
