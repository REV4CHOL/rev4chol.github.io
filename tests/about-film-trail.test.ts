import { rowOf } from '../src/about/film/framing';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAB, CAB_W, CAP, CAP_W, CAR, CAR_H, CARS_Y, CELL_H, CELL_W, CITY, LEGS, LONG_W, PLATE, PLATE_H, PLATE_W, plateOf, SHEET_H, SHEET_W, sheetDots, STATES, TOP } from '../src/about/film/trail-art';
import { LAST } from '../src/about/film/plan';
import { stateOf } from '../src/about/film/trail';

// THE SCENE BUTTONS ARE THE CITY ON ITS RAIL (owner, 2026-12-31: "the button for the scenes need redesign, current one looks too
// generic and simple"): a building a scene, how each stands to the visitor, and that all of it lies in whole dots.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const css = read('src/styles/film.css'), page = read('src/about/film/page.ts'), trail = read('src/about/film/trail.ts');

/** the sheet as colours, [x + y * SHEET_W] */
const sheet = new Map<number, string>();
sheetDots((x, y, colour, a) => { if (a === 1) sheet.set(x + y * SHEET_W, colour); });
const cell = (col: number, state: number): string[] => Array.from({ length: CELL_W * CELL_H }, (_, i) => sheet.get(col * CELL_W + (i % CELL_W) + (state * CELL_H + Math.floor(i / CELL_W)) * SHEET_W) ?? '');

describe('the art', () => {
  it('ten buildings, a scene each, every one a cell wide and as tall as the others', () => {
    expect(CITY).toHaveLength(LAST + 1);
    CITY.forEach((rows, n) => { expect(rows, `${n + 1}`).toHaveLength(CELL_H - TOP - 6); for (const r of rows) expect(r, `${n + 1}: ${r}`).toHaveLength(CELL_W); });
    for (const r of CAR) expect(r).toHaveLength(CELL_W);
    for (const [part, w] of [[CAP, CAP_W], [PLATE, 1], [CAB, CAB_W]] as const) { expect(part).toHaveLength(CELL_H - TOP - 2); for (const r of part) expect(r).toHaveLength(w); }
  });
  it('no two scenes have the same outline: a stop is known by its shape, before any colour', () => {
    const shapes = CITY.map((rows) => rows.map((r) => r.replace(/[^.]/g, 'x')).join('/'));
    expect(new Set(shapes).size).toBe(CITY.length);
  });
  it('every building has one lamp, and hides the legs it stands up on until it does', () => {
    CITY.forEach((rows, n) => {
      expect(rows.join('').match(/l+/g), `${n + 1}`).toHaveLength(1);
      for (const [y, legs] of CAR.slice(0, LEGS).entries()) [...legs].forEach((c, x) => { if (c !== '.') expect(rows[rows.length - LEGS + y][x], `${n + 1}: ${x}`).not.toBe('.'); });
    });
  });
  it('it stands up no higher than its legs are long', () => {
    const ups = [...css.matchAll(/--up: (\d)/g)].map((m) => Number(m[1]));
    expect(ups.length).toBeGreaterThanOrEqual(4);
    expect(Math.max(...ups)).toBeLessThanOrEqual(LEGS);
  });
});

describe('every scene has its number', () => {
  // (owner, 2026-12-31: "This one should indicate numbers for each shot too")
  const figures = Array.from({ length: CITY.length }, (_, n) => plateOf(n + 1));
  it('1 to 10, each other than the rest, in the middle of a plate of one size', () => {
    expect(new Set(figures.map((p) => p.join())).size).toBe(LAST + 1);
    for (const p of figures) {
      expect(p).toHaveLength(PLATE_H);
      for (const r of p) expect(r).toHaveLength(PLATE_W);
      const at = p.flatMap((r) => [...r].flatMap((c, x) => (c === 'd' ? [x] : []))), left = Math.min(...at) - 1, right = PLATE_W - 2 - Math.max(...at);
      expect(left, p.join('/')).toBeGreaterThanOrEqual(0);
      expect(Math.abs(left - right), p.join('/')).toBeLessThanOrEqual(1);
    }
  });
  it('it is drawn whole on every car in every state, and read on its own dark ground: 4.5 to 1 at the least, asleep too', () => {
    const light = (c: string): number => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    STATES.forEach((_, s) => figures.forEach((p, n) => {
      const x0 = n * CELL_W + Math.ceil((CELL_W - PLATE_W) / 2), y0 = CARS_Y + s * CAR_H + CAR_H - PLATE_H, ink = new Map<string, Set<string>>();
      p.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') ink.set(c, (ink.get(c) ?? new Set()).add(sheet.get(x0 + x + (y0 + y) * SHEET_W) ?? '')); }));
      for (const c of ['d', 's', 'q']) expect(ink.get(c)?.size, `${n + 1} ${c}`).toBe(1);
      const [figure, ground] = ['d', 's'].map((c) => light([...ink.get(c)!][0]));
      expect((figure + 0.05) / (ground + 0.05), `${n + 1}`).toBeGreaterThan(4.5);
    }));
  });
});

describe('how a stop stands to the visitor', () => {
  it('here, been where this visit has really been, and ahead: a scene the camera flew past is still asleep', () => {
    const row = (at: number, ...seen: number[]) => Array.from({ length: 10 }, (_, n) => stateOf(n, at, new Set(seen))).join(' ');
    expect(row(3, 0, 1, 2, 3, 4, 5)).toBe('been been been here been been ahead ahead ahead ahead');
    expect(row(8, 0, 8)).toBe('been ahead ahead ahead ahead ahead ahead ahead here ahead');
    expect(row(0, 0)).toBe('here' + ' ahead'.repeat(9));
    expect(trail).toContain('seen.add(n);');
  });
  it('each looks other, and not by colour alone: the windows of a sleeping building are not there, the one the film is at is raised', () => {
    CITY.forEach((rows, n) => {
      const [ahead, been, here] = STATES.map((_, s) => cell(n, s));
      expect(ahead.join()).not.toBe(been.join());
      expect(been.join()).not.toBe(here.join());
      // (the lamp on its mast is not there while it sleeps: so for all ten; and so are the windows, where it has some)
      const lamp = rows.findIndex((r) => r.includes('l')), mast = (lamp + TOP) * CELL_W + rows[lamp].indexOf('l');
      expect([ahead[mast], been[mast] !== '', here[mast]], `${n + 1}`).toEqual(['', true, '#C8FF00']);
      if (!rows.join('').includes('w')) return;
      const y = rows.findIndex((r) => r.includes('w')), x = rows[y].indexOf('w'), at = (y + TOP) * CELL_W + x, B = rows.join('').indexOf('B'), wall = (Math.floor(B / CELL_W) + TOP) * CELL_W + (B % CELL_W);
      expect(ahead[at], `${n + 1}`).toBe(ahead[wall]);
      expect(been[at], `${n + 1}`).not.toBe(been[wall]);
    });
    expect(css).toContain('.f-mark[aria-current] { --up: 2; }');
  });
  it('the lime of the site\'s lights is only where the visitor is: the lamp and the deck', () => {
    const lime = (s: number) => [...sheet].filter(([i, c]) => c === '#C8FF00' && i % SHEET_W < CELL_W && Math.floor(Math.floor(i / SHEET_W - CARS_Y) / CAR_H) === s && i >= CARS_Y * SHEET_W).length;
    expect([lime(0), lime(1)]).toEqual([0, 0]);
    expect(lime(2)).toBeGreaterThan(CELL_W - 4);
  });
});

describe('the row on the page', () => {
  it('the sheet is read by the measures it is drawn with', () => {
    expect(css).toContain(`calc(${SHEET_W} * var(--d)) calc(${SHEET_H} * var(--d)) no-repeat;`);
    expect(css).toContain(`.f-trail .f-mark::before { --col: calc(${CELL_W} * var(--n, 0)); bottom: calc(-${CAR_H - CELL_H} * var(--d)); height: calc(${CAR_H} * var(--d)); background-position-y: calc((-${CARS_Y} - ${CAR_H} * var(--is, 0)) * var(--d)); }`);
    expect(css).toContain(`.f-trail .f-back::before { --col: ${CITY.length * CELL_W}; width: calc(100% - ${CAB_W} * var(--d)); }`);
    expect(css).toContain(`.f-trail .f-back::after { --col: ${CITY.length * CELL_W + LONG_W}; left: auto; right: 0; width: calc(${CAB_W} * var(--d)); }`);
    expect(css).toContain(`width: calc(${CELL_W} * var(--d)); height: calc(${CELL_H} * var(--d)); image-rendering: pixelated;`);
  });
  it('a dot is whole px of the screen, and so is everything the dots lie on', () => {
    expect(css).toContain('--d: var(--dot-s, 2px);');
    expect(css).toContain('left: round(down, (var(--f-car) - 22 * var(--d)) / 2 + 0.1px, var(--d));'); // (a car in a wider button)
    // (a browser that knows no round() takes a rule with a var() in it for good and then drops it: so every one stands behind @supports)
    const at = css.indexOf('@supports (width: round(up, 1px, 1px)) {'), block = css.slice(at, css.indexOf('\n}\n', at));
    expect(css.slice(0, at) + css.slice(at + block.length)).not.toContain('round(');
    for (const what of ['--f-car: round(up, ', '--f-house: round(up, ', 'left: round(down, var(--l)', 'bottom: round(down, var(--b)']) expect(block).toContain(what);
  });
  it('a finger has 44 px a button, and the row never lies on the hand: where it reaches the middle, the hand stands beside its end', () => {
    expect(css).toMatch(/\/\* narrow: touch \*\/\n@media \(pointer: coarse\) \{\n {2}\.film \{ --f-press: 44px; \}\n\}/);
    expect(css).toContain('.f-cue { left: max(50%, calc(var(--f-row) + 20 * var(--dot-s, 2px))); }');
    expect(css.indexOf('.f-cue { left: max(')).toBeGreaterThan(css.indexOf('.f-cue {\n')); // (it has the last word)
  });
  it('it stays under the words: 27 dots, the 2 more it stands up and a pointer\'s one end below the subtitle\'s foot', () => {
    // (the dot's size as page.ts makes it, over the windows it is seen in)
    expect(page).toContain("'--dot-s': `${Math.max(1, Math.round(2.2 * Math.max(u, 0.8 * k) * d)) / d}px`");
    for (const [w, h, k, d] of [[1920, 1080, 1, 1], [2560, 1440, 1, 1], [1366, 768, 1366 / 1440, 1], [1280, 720, 1280 / 1440, 1], [1536, 864, 1, 1.25], [1440, 900, 1, 2], [700, 900, 1, 1], [744, 1133, 1, 2], [1024, 1281, 1, 2], [1400, 700, 1400 / 1920, 1], [1280, 800, 1, 2.5], [800, 1200, 1, 3]]) {
      const u = Math.min(h / 1080, w / 1350), dot = Math.max(1, Math.round(2.2 * Math.max(u, 0.8 * k) * d)) / d, foot = Math.round(Math.max(88 * u, 74 * k));
      expect(Math.min(12 * k, foot - 29 * dot) + (CELL_H - TOP + 3) * dot, `${w} x ${h}`).toBeLessThanOrEqual(foot);
      expect(Math.min(12 * k, foot - 29 * dot), `${w} x ${h}`).toBeGreaterThanOrEqual((CAR_H - CELL_H) * dot); // (the numbers' plates hang so far under it)
    }
  });
  it('on an upright phone all ten stand in one row from edge to edge, in whole px of the screen, each wide enough for a finger beside the next (owner, 2026-12-31: "A: All ten in one row")', () => {
    for (const [w, dpr] of [[320, 2], [360, 3], [360, 4], [375, 2], [390, 3], [393, 2.75], [402, 3], [412, 2.625], [430, 3], [480, 1.5], [600, 2], [639, 1], [673, 2.5]] as const) {
      const { dot, press, left } = rowOf(w, dpr), row = 10 * press;
      for (const v of [dot, press, left]) expect(Math.abs(v * dpr - Math.round(v * dpr)), `${w} at ${dpr}: whole px`).toBeLessThan(1e-3);
      expect(press / dot, `${w}: a car whole in its button`).toBeGreaterThanOrEqual(CELL_W - 1e-6);
      expect(left, `${w}`).toBeGreaterThanOrEqual(8 - 1 / dpr); expect(left + row, `${w}`).toBeLessThanOrEqual(w - 7.5);
      expect(press, `${w}: as wide as there is room for`).toBeGreaterThanOrEqual(w >= 360 ? 33 : 29);
    }
    expect(rowOf(390, 3)).toEqual({ dot: 5 / 3, press: expect.closeTo(36.667, 2), left: expect.closeTo(11.667, 2) });
    expect(css).toContain('html.rvl-rim .f-trail { --d: var(--f-row-dot, 1.5px); left: var(--f-row-left, 8px); }');
    expect(css).toContain('html.rvl-rim .f-trail .f-back { display: none; }'); // (it stays in its shed: the stop before is on the row itself)
  });
  it('with motion off nothing of it moves', () => {
    expect(css).toContain('.rvl-calm .f-trail .f-mark::after { transition: none; }');
    expect(css).toContain('.rvl-calm .film .f-ties::before, .rvl-lite .film .f-ties::before { animation: none; }');
  });
});
