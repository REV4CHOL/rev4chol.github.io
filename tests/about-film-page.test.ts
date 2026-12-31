import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HAND, HAND_FRAMES, HAND_H, HAND_W, ringDots, ringsAt, TAP } from '../src/about/film/hand';
import { advance, asked, beamEnds, bioLines, BOARD, cueAfter, FACE_EDGE, faceLaid, faceShift, faceWidth, leftAt, signalLaid, filmFrame, HURRY, hurry, LAST, onPicture, resting, secsLeft, setOut, shiftOn, signalSize, SOON, still, stopFor, stopIn, SUB_LINE, turnWheel, VEIL, WHEEL, WHEEL_REST, within, withStop, wordsAt, type Way, type Wheel } from '../src/about/film/plan';
import { legSecs, shotOn, type V3 } from '../src/about/film/story';
import { filmFor } from '../src/about/film/wanted';
import { aToZ, BIO_AT, filmWords } from '../src/about/film/words';
import type { AboutContent } from '../src/lib/content';

// ABOUT AS A FILM, THE PAGE (owner, 2026-12-30; docs/superpowers/specs/2026-12-30-about-film-design.md): who gets it, what
// stands on a picture that is the whole window, how a click, a key or the wheel becomes the camera's travel, and that every
// word is the content files' and said once.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const html = read('about.html'), css = read('src/styles/film.css'), about = read('src/styles/about.css'), entry = read('src/pages/about.ts'), page = read('src/about/film/page.ts'), lights = read('src/about/film/lights.ts'), trail = read('src/about/film/trail.ts');
const film = html.slice(html.indexOf('<section class="film"'), html.indexOf('</section>', html.indexOf('<section class="film"')));
const content = JSON.parse(read('public/content/about/about.json')) as AboutContent;
const words = filmWords('Revachol', content);
const plain = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

describe('who gets the film', () => {
  const card = () => ({ webgl: true, caveat: false, renderer: 'ANGLE (some card)' });
  it('a mouse and WebGL 2 on real graphics', () => {
    expect(filmFor('', true, card)).toBe(true);
    expect(filmFor('', true, () => ({ webgl: false, caveat: false }))).toBe(false);
    expect(filmFor('', true, () => ({ webgl: true, caveat: true }))).toBe(false);
    expect(filmFor('', true, () => ({ webgl: true, caveat: false, renderer: 'Google SwiftShader' }))).toBe(false);
  });
  it('a tablet and a phone have it too (owner, 2026-12-31), if they can draw it; a sliver of a window keeps the page as it was, and no context is made to find out', () => {
    expect(filmFor('', false, card, true)).toBe(true);
    expect(filmFor('', false, () => ({ webgl: true, caveat: true }), true)).toBe(false);
    expect(filmFor('?film=off', false, card, true)).toBe(false);
    expect(filmFor('', false, () => { throw new Error('asked'); })).toBe(false);
    expect(read('src/about/film/wanted.ts')).toContain('!fine && (tabletFor(screen.width, screen.height, w) || phoneFor(screen.width, screen.height, w, h)) && !tired()');
  });
  it('the checks can pin it either way', () => {
    expect(filmFor('?film=on', false, () => { throw new Error('asked'); })).toBe(true);
    expect(filmFor('?boot=quick&film=off', true, card)).toBe(false);
    expect(filmFor('?film=maybe', true, card)).toBe(true);
  });
});

describe('the frame', () => {
  const HEAD = 100;
  const sizes = [[1366, 768], [1440, 900], [1536, 864], [1920, 1080], [2560, 1080], [2560, 1300], [3440, 1440], [1280, 1300], [960, 1040]] as const;
  for (const [w, h] of sizes) {
    it(`${w} x ${h}: the picture is the whole window; what is read stands under the header and over the foot`, () => {
      const f = filmFrame(w, h, HEAD);
      expect(f.h).toBe(h);
      expect(f.sub).toBeGreaterThanOrEqual(19);
      expect(f.sub).toBeLessThanOrEqual(42);
      expect(f.subW).toBeLessThanOrEqual(w * 0.9);
      // (the hand's sign and the row of the stops are under the words, never behind them)
      expect(f.foot).toBeGreaterThanOrEqual(74 - 1);
      expect(f.low).toBeCloseTo(f.foot + 2 * SUB_LINE * f.sub, 6);
      expect(f.top).toBeGreaterThanOrEqual(Math.max(f.head, VEIL));
      expect(h - f.low - f.top).toBeGreaterThan(0.55 * h);
    });
  }
  it("is 1 at 1920 x 1080 and goes with the height, as the stage's picture does; a narrow window's width holds it back", () => {
    expect(filmFrame(1920, 1080, 100)).toMatchObject({ u: 1, sub: 30, foot: 88 });
    expect(filmFrame(2560, 1080, 100).u).toBe(1);
    expect(filmFrame(2560, 1440, 100).u).toBeCloseTo(4 / 3, 9);
    expect(filmFrame(960, 1040, 100).u).toBeLessThan(0.75);
  });
  it("browser zoom changes nothing: half the window's px at half the lock's zoom is the same frame, halved", () => {
    const a = filmFrame(1920, 1080, 100), b = filmFrame(960, 540, 50, 0.5);
    for (const k of ['h', 'head', 'u', 'sub', 'subW', 'foot', 'low'] as const) expect(Math.abs(b[k] * 2 - a[k]), k).toBeLessThanOrEqual(1);
  });
  it('no bars: the canvas has the whole window, and no rule or number of the old shape is left', () => {
    expect(css).toMatch(/\.f-box \{ position: fixed; left: 0; top: 0; width: 100%; height: var\(--f-h, 100svh\);/);
    for (const old of ['--f-by', '--f-bh', '--f-low', '--f-y', '--f-span', 'swipe-cue']) { expect(css, old).not.toContain(old); expect(page, old).not.toContain(old); }
    expect(page).not.toMatch(/scrollTo|scrollY|BARS|clipPath/);
  });
  it('a place of the picture keeps to its middle: a wide window shows more of the sides, a tall one less', () => {
    expect(onPicture(0.5, 0.25, 1920, 1080)).toEqual([960, 270]);
    expect(onPicture(0, 0, 1920, 1080)[0]).toBeCloseTo(0, 9);
    expect(onPicture(0, 0, 2560, 1080)[0]).toBeCloseTo(320, 9);
  });
});

describe('the travel', () => {
  const secs = () => 3;
  /** rides `w` until it rests, `dt` a frame, `each` told of every place */
  const ride = (w: Way, dt = 1 / 60, leg: (a: number, b: number) => number = secs, each: (w: Way) => void = () => {}): number => {
    let t = 0;
    for (; !resting(w) && t < 200; t += dt) { w = advance(w, dt, leg); each(w); }
    return t;
  };
  it('a click is the way to the next stop, evenly, in the time the way takes', () => {
    const places: number[] = [], t = ride(setOut(still(2), 3), 1 / 60, secs, (w) => places.push(w.at));
    expect(t).toBeCloseTo(3, 1);
    expect(places.at(-1)).toBe(3);
    places.reduce((a, b) => { expect(b).toBeGreaterThan(a); expect(b - a).toBeLessThanOrEqual(1 / 180 + 1e-9); return b; }, 2);
  });
  it('the time of the way on is the leg\'s own (story.ts)', () => {
    for (let n = 0; n < LAST; n++) {
      expect(legSecs(n, n + 1)).toBeGreaterThan(1);
      expect(ride(setOut(still(n), n + 1), 1 / 60, legSecs)).toBeCloseTo(legSecs(n, n + 1), 1);
    }
  });
  it('is the same way at any frame rate, and exactly at the stop when it ends', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 24, 1 / 10]) expect(ride(setOut(still(4), 5), dt)).toBeCloseTo(3, 0);
    let w = setOut(still(4), 5);
    for (let i = 0; i < 40; i++) w = advance(w, 0.1, secs);
    expect(w).toEqual(still(5));
    const one = advance(setOut(still(1), 2), 0.5, secs), two = advance(advance(setOut(still(1), 2), 0.25, secs), 0.25, secs);
    expect(two.at).toBeCloseTo(one.at, 9);
  });
  it('a click under way hurries it, about three times as fast, to that same stop and never past its words', () => {
    let w = advance(setOut(still(2), 3), 1, secs);
    w = hurry(hurry(w));
    expect(w.to).toBe(3);
    const t = ride(w);
    expect(t).toBeGreaterThan(2 / HURRY - 0.02);
    expect(t).toBeLessThan(2 / HURRY + 0.3);
    expect(hurry(still(3))).toEqual(still(3));
    expect(setOut(w, 3)).toEqual(w); // (asked for the same stop once more)
    expect(setOut(advance(setOut(still(2), 3), 1, secs), 3).fast).toBe(true);
  });
  it('any other scene is a leap: straight there in its own time, past no other scene (owner, 2026-12-31: "just bring the camera straight to that scene")', () => {
    for (let a = 0; a <= LAST; a++) for (let b = 0; b <= LAST; b++) {
      if (a === b) continue;
      const w = setOut(still(a), b, 2.5), seen = new Set<number>();
      if (b === a + 1) { expect(w.leap).toBeNull(); continue; }
      expect(ride(w, 1 / 60, secs, (x) => seen.add(wordsAt(x))), `${a} to ${b}`).toBeCloseTo(2.5, 1);
      expect([...seen]).toEqual([-1, b]);
      expect(ride(hurry(w))).toBeLessThan(2.5 / HURRY + 0.3);
    }
  });
  it('turned back in mid-way, or sent elsewhere, the way it was on runs on underneath and is left bit by bit: no jolt, no jump', () => {
    const on = advance(setOut(still(2), 3), 1.5, secs), back = setOut(on, stopFor('back', on), 2);
    expect([back.to, back.leap!.from]).toEqual([2, on]);
    expect(advance(back, 0.5, secs).leap!.from.at).toBeCloseTo(advance(on, 0.5, secs).at, 9);
    // (once more on the way, and once more: each on top of the last, all of them gone in the time of a leap)
    let w = setOut(advance(back, 0.4, secs), 8, 2); w = setOut(advance(w, 0.4, secs), 1, 2);
    expect(ride(w)).toBeCloseTo(2, 1);
    // (the camera itself: from picture to picture it never goes farther than it went in the one before by more than a little)
    const line: V3[] = []; let x = setOut(still(8), 3, 2.6);
    for (let k = 0; !resting(x); k++) { if (k === 50) x = setOut(x, 0, 2.6); if (k === 90) x = setOut(x, 7, 2.6); x = advance(x, 1 / 60, legSecs); line.push(shotOn(x).eye); }
    const step = line.slice(1).map((e, k) => Math.hypot(e[0] - line[k][0], e[1] - line[k][1], e[2] - line[k][2]));
    step.reduce((m, n) => { expect(Math.abs(n - m)).toBeLessThan(0.16); return n; });
  });
  it('the photo glides from its one place to the other on a leap between two scenes that have it', () => {
    let w = setOut(still(0), 5, 2), was = shiftOn(still(0));
    expect(was).toEqual(faceShift(0));
    ride(w, 1 / 60, secs, (x) => { const now = shiftOn(x); now.forEach((v, k) => expect(Math.abs(v - was[k])).toBeLessThan(0.45)); was = now; });
    expect(was).toEqual(faceShift(5));
    w = setOut(still(8), 2);
    expect([stopFor('on', w), stopFor('back', w), leftAt(w), leftAt(setOut(still(3), 4))]).toEqual([8, 2, 8, 3]); // (the other way is where it came from)
  });
  it('never leaves the story: past neither end, and no way round from the last stop to the first', () => {
    expect([still(-4).at, still(99).at, setOut(still(0), 40).to]).toEqual([0, LAST, LAST]);
    let w = setOut(advance(setOut(still(1), 0), 2, secs), 1);
    for (let i = 0; i < 600; i++) { w = advance(w, 1 / 60, secs); expect(w.at).toBeGreaterThanOrEqual(0); }
    expect(w).toEqual(still(1));
    expect(stopFor('on', still(LAST))).toBe(LAST);
    expect(stopFor('back', still(0))).toBe(0);
  });
  it('one line is up at a time: as the camera comes to rest at its stop, and gone the moment it is sent on', () => {
    expect(wordsAt(still(3))).toBe(3);
    expect(wordsAt(setOut(still(3), 4))).toBe(-1);
    const up: number[] = [];
    ride(setOut(still(2), 5), 1 / 60, secs, (w) => { const n = wordsAt(w); if (up.at(-1) !== n) up.push(n); });
    expect(up).toEqual([-1, 5]); // (none of those it passes)
    let from = -1;
    ride(setOut(still(2), 3), 1 / 60, secs, (w) => { if (from < 0 && wordsAt(w) === 3) from = w.at; });
    expect(from).toBeGreaterThan(2.9);
  });
});

describe('the sound of a move', () => {
  it('is told when the camera stands, hurried or not', () => {
    const secs = () => 4;
    const ride = (w: Way) => { let t = 0; for (; !resting(w); t += 1 / 60) w = advance(w, 1 / 60, secs); return t; };
    for (const w of [setOut(still(0), 1), hurry(setOut(still(0), 1)), setOut(still(1), 9), setOut(still(5), 4), advance(setOut(still(2), 3), 1.3, secs)])
      expect(Math.abs(secsLeft(w, secs) - ride(w))).toBeLessThan(0.05);
    expect(secsLeft(still(3), secs)).toBe(0);
  });
});

describe("the visitor's hands", () => {
  it('the keys ask for the next stop, the one before, and the two ends', () => {
    for (const k of [' ', 'Enter', 'ArrowDown', 'ArrowRight', 'PageDown']) expect(asked(k, false), k).toBe('on');
    for (const k of ['ArrowUp', 'ArrowLeft', 'PageUp']) expect(asked(k, false), k).toBe('back');
    expect([asked(' ', true), asked('Home', false), asked('End', false)]).toEqual(['back', 'first', 'last']);
    for (const k of ['a', 'Tab', 'Escape', 'F5']) expect(asked(k, false)).toBeNull();
    expect([asked('ArrowDown', true), asked('Enter', true)]).toEqual([null, null]);
  });
  it('from between two stops each way is one of them; the ends are the ends', () => {
    const there: Way = { at: 3.4, to: 4, v: 1, fast: false, leap: null }, home = setOut(there, 3);
    expect([stopFor('on', there), stopFor('back', there), stopFor('on', home), stopFor('back', home)]).toEqual([4, 3, 4, 3]);
    expect([stopFor('first', there), stopFor('last', home), stopFor('on', still(3)), stopFor('back', still(3))]).toEqual([0, LAST, 4, 2]);
  });
  /** a wheel's steps as [ms after the one before, how far]; which stops it asked for */
  const spin = (steps: readonly (readonly [number, number])[], travelling: (t: number) => boolean = () => false): number[] => {
    let w: Wheel = WHEEL, t = 1000;
    const out: number[] = [];
    for (const [ms, by] of steps) { t += ms; const r = turnWheel(w, t, by, travelling(t)); w = r.wheel; if (r.go) out.push(r.go); }
    return out;
  };
  it('one notch of the wheel is one stop, its way', () => {
    expect(spin([[0, 100]])).toEqual([1]);
    expect(spin([[0, -100]])).toEqual([-1]);
    expect(spin([[0, 66]])).toEqual([1]); // (a notch on a screen whose px are larger)
  });
  it('a long turn, and a finger flung over a trackpad, are one stop too; small steps are gathered', () => {
    expect(spin(Array.from({ length: 12 }, () => [60, 100] as const))).toEqual([1]);
    expect(spin(Array.from({ length: 90 }, (_, i) => [16, 40 * Math.exp(-i / 20)] as const))).toEqual([1]);
    expect(spin(Array.from({ length: 8 }, () => [30, 12] as const))).toEqual([1]);
    expect(spin([[0, 6], [16, 9], [16, 4]])).toEqual([]); // (a hand laid on it)
  });
  it('nothing while the camera travels, nor from a turn that began then; the next turn counts again', () => {
    expect(spin([[0, 100], [500, 100], [500, 100]], (t) => t > 1000 && t < 4000)).toEqual([1]);
    expect(spin([[0, 100], [100, 100], [100, 100]], (t) => t < 1150)).toEqual([]);
    expect(spin([[0, 100], [WHEEL_REST + 1, 100]])).toEqual([1, 1]);
  });
  it('a turn the other way is not added to the one before it', () => {
    expect(spin([[0, 30], [16, -30], [16, -30]])).toEqual([-1]);
  });
  it('the cue: in words soon after the start, the sign alone for one who has stood a while, nothing beside the signal', () => {
    expect(cueAfter(0, false)).toEqual({ ms: 1200, words: true });
    expect(cueAfter(0, true)).toEqual({ ms: 5000, words: false });
    for (let n = 1; n < LAST; n++) for (const been of [false, true]) expect(cueAfter(n, been)).toEqual({ ms: 5000, words: false });
    expect(cueAfter(LAST, true)).toBeNull();
  });
  it("a reload finds the stop in the entry's own state, beside what else it holds; anything odd there is the start", () => {
    const s = withStop({ rvlPlace: { y: 12 } }, 6);
    expect(s).toEqual({ rvlPlace: { y: 12 }, rvlStop: 6 });
    expect(stopIn(s)).toBe(6);
    expect(stopIn(withStop(null, 0))).toBe(0);
    for (const odd of [null, undefined, 'x', {}, { rvlStop: '3' }, { rvlStop: 2.5 }, { rvlStop: -1 }, { rvlStop: 10 }, { rvlStop: NaN }]) expect(stopIn(odd)).toBeNull();
  });
  it('a row of clicks that hurries the camera skips no text and presses no signal: the last of it may land after the camera has', () => {
    expect(SOON).toBeGreaterThanOrEqual(300); // (a double click is up to half a second; the words are up after 0.4)
    expect(SOON).toBeLessThanOrEqual(600);
    expect(page).toContain('performance.now() - restedAt < SOON');
    expect(page).toContain('if (e.detail > 0 && under()) { rush(); return; }');
  });
  it('a click counts anywhere but on a link, a button and the header; the row and the signal keep the film\'s tag off the cursor', () => {
    expect(page).toContain("closest('a, button, .f-trail, .f-head')");
    expect(trail).toContain('`Go to ${n + 1} of ${LAST + 1}`');
    expect(trail).toContain("row.dataset.cursor = '';");
    expect(film).toContain('data-cursor=""');
    expect(css).toMatch(/\.f-box canvas \{[^}]*pointer-events: none/); // (over a canvas the cursor leaves the tag to the canvas: src/shell/cursor.ts)
    expect(css).toMatch(/\.f-trail button \{[^}]*min-width: calc\(32px \* var\(--f-k\)\); height: max\(calc\(27 \* var\(--d\)\), var\(--f-press\)\)/); // (27 of its own dots, and never less than a finger's 44 px)
    expect(css).toContain('.f-trail button:focus-visible {');
    expect(trail).toContain("id('f-signal').before(row);"); // (Tab meets the row first: the signal's focus takes the film to its end)
  });
});

describe('what is read, over any picture', () => {
  // (the train never waits: a white cloud or the burning disc may stand under any word, so the shade alone must be enough)
  const lum = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const over = (ink: number, shade: number) => { const back = 255 * (1 - shade) + 6 * shade, word = 237 * ink + back * (1 - ink), [a, b] = [lum(word), lum(back)]; return (a + 0.05) / (b + 0.05); };
  it('no shade lies over a word: the row\'s ends under the subtitle, the header\'s over what stands on the picture', () => {
    expect(/\.f-trail::before \{[^}]*\}/.exec(css)![0]).toContain('height: var(--f-foot, 88px);');
    expect(page).toContain('top = frame.top, low = frame.h - frame.low,');
  });
  it('the shades behind the words are dark enough over plain white', () => {
    const shade = (re: RegExp) => Number(re.exec(css)![1]);
    expect(over(1, shade(/rgba\(var\(--f-ink\), ([\d.]+)\) 3\.4em/)), 'subtitle').toBeGreaterThanOrEqual(4.5);
    expect(over(1, shade(/\.f-cue b::before \{[^}]*background: rgba\(var\(--f-ink\), ([\d.]+)\)/)), 'cue').toBeGreaterThanOrEqual(4.5);
    expect(over(1, shade(/rgba\(var\(--f-ink\), ([\d.]+)\) 62%/)), 'row').toBeGreaterThanOrEqual(4.5);
    expect(over(0.88, shade(/\.f-facts \{[^}]*background: rgba\(6, 6, 12, ([\d.]+)\)/)), 'facts').toBeGreaterThanOrEqual(4.5);
    // (the header's switches end 92 px down; OFF is the dimmest word in it)
    expect(css).toContain(`height: ${VEIL}px; transition: none;`);
    expect((VEIL * 0.62)).toBeGreaterThan(92);
    expect(over(0.82, shade(/rgba\(6, 6, 6, ([\d.]+)\) 62%/)), 'header').toBeGreaterThanOrEqual(4.5);
  });
});

describe('the photo and the signal', () => {
  it('the photo is at least 1.5 times the old board at the opening, the wide shot and the end, about 250 px in the last', () => {
    // the board and the distance (px a dot) as measured in the approved stills, 1920 wide; the room as the shift hangs its foot
    for (const [place, board, k, foot] of [[0, 149, 10.2, 223], [5, 87, 5.77, 480], [9, 125, 8.36, 536]] as const) expect(faceWidth(k, foot + faceShift(place)[1] * k, 1) / board, String(place)).toBeGreaterThanOrEqual(1.5);
    expect(faceWidth(8.36, 536, 1)).toBe(250);
  });
  it('it never reaches into the header', () => {
    for (const foot of [60, 200, 312, 500]) expect(foot - faceWidth(12, foot, 1) * 1.25).toBeGreaterThanOrEqual(Math.min(foot, FACE_EDGE));
    expect(faceWidth(12, 5, 1)).toBe(0);
  });
  it('the words keep the still\'s size within a tenth', () => {
    // (the still's size, 92 px, at 65 % of it since 2026-12-31: "The initiate contact board must be smaller")
    expect(BOARD).toBe(0.65);
    expect(signalSize(10, 1)).toBeCloseTo(92 * BOARD, 6);
    expect(signalSize(1, 1)).toBeCloseTo(84 * BOARD, 6);
    expect(signalSize(99, 1)).toBeCloseTo(100 * BOARD, 6);
    expect(signalSize(10 * 0.5, 0.5)).toBeCloseTo(46 * BOARD, 6);
  });
  it('a hologram stays inside the window, in its middle where it cannot fit', () => {
    expect([within(10, 100, 0, 1000), within(500, 100, 0, 1000), within(990, 100, 0, 1000), within(5, 100, 0, 120)]).toEqual([100, 500, 900, 60]);
  });
  it('a beam opens to the edges of what it shows, from under it and from beside it', () => {
    const q = { l: 100, t: 100, r: 200, b: 200 };
    expect(beamEnds(150, 300, q).sort((a, b) => a - b)).toEqual([100, 200, 200, 200]); // its two lower corners
    const side = beamEnds(300, 150, q);
    expect([side[0], side[2]]).toEqual([200, 200]); // its right edge
  });
  it('nothing lies on the photo: no filter, no blend, no pixels, no lines, and the slip stays off the face', () => {
    const img = /\.f-face img \{([^}]*)\}/.exec(css)![1];
    for (const banned of ['filter', 'blend', 'pixelated', 'opacity', 'mask']) expect(img, banned).not.toContain(banned);
    expect(css).toContain('html.rvl-film :is(#grain, .scan-layer, .hud-bl, .hud-br) { display: none; }');
    const sheen = /\.f-sheen::before \{[^}]*rgba\(\d+, \d+, \d+, ([\d.]+)\)/.exec(css)!;
    expect(Number(sheen[1])).toBeLessThanOrEqual(0.06);
    for (const m of css.matchAll(/\.f-slip[^{]*\{[^}]*\btop: (\d+)%/g)) expect(Number(m[1])).toBeGreaterThan(60);
    expect(lights).toContain('aboutPortrait()');
    expect(lights).not.toMatch(/drawImage|createImageBitmap/);
  });
});

describe('the hand', () => {
  it('is one shape of lime with a dark edge, inside its frame in every step', () => {
    expect(new Set(HAND.map((r) => r.length))).toEqual(new Set([14]));
    expect(HAND.join('')).toMatch(/^[.#o]+$/);
    expect(TAP).toHaveLength(HAND_FRAMES);
    for (let f = 0; f < HAND_FRAMES; f++) {
      expect(15 + TAP[f] + HAND.length).toBeLessThanOrEqual(HAND_H);
      for (const [r, a] of ringsAt(f)) {
        expect(a).toBeGreaterThan(0);
        for (const [x, y] of ringDots(r)) { expect(18 + x).toBeGreaterThanOrEqual(0); expect(18 + x).toBeLessThan(HAND_W); expect(16 + y).toBeGreaterThanOrEqual(0); }
      }
    }
    expect(css.match(/f-tap 1\.56s steps\(12, jump-none\)/g)).toHaveLength(2);
  });
});

describe('the words', () => {
  it("the bio's three paragraphs are four lines, one to a stop, no word lost or added", () => {
    const lines = bioLines(content.bio);
    expect(lines).toHaveLength(4);
    expect(lines.join(' ')).toBe(content.bio.join(' '));
    expect(lines[1]).toBe('Trained as an editor, converted by color, extended by machines.');
    expect([...words.bio.matchAll(/data-at="(\d)"/g)].map((m) => Number(m[1]))).toEqual([0, 1, 2, 3].map((i) => BIO_AT + i));
  });
  it('a longer or a shorter bio still makes lines', () => {
    expect(bioLines([])).toEqual([]);
    expect(bioLines(['One line without an end'])).toEqual(['One line without an end']);
    expect(bioLines(['A. B. C. D.'])).toEqual(['A.', 'B.', 'C.', 'D.']);
    expect(bioLines(['a', 'b', 'c', 'd', 'e', 'f'])).toEqual(['a', 'b', 'c', 'd e f']);
  });
  it('all of them come from the content files, the skills A to Z', () => {
    expect(words.name).toBe('REVACHOL');
    expect(words.statement).toBe(content.statement);
    expect(plain(words.creative)).toBe(aToZ(content.skills.creative).join(' '));
    expect(plain(words.technical)).toBe(aToZ(content.skills.technical).join(' '));
    expect(aToZ(['Claude', 'adobe', 'AI', 'DaVinci'])).toEqual(['adobe', 'AI', 'Claude', 'DaVinci']);
    expect(plain(words.facts)).toBe(content.facts.map((f) => `${f.k} ${f.v}`).join(' '));
    expect(words.facts).toContain('class="rvl-x"');
  });
  it('the markup itself says nothing: every word is in the content files', () => {
    expect(plain(film.replace(/<!--[\s\S]*?-->/g, ''))).toBe('');
  });
  it('nothing is said twice', () => {
    const all = [words.name, words.statement, words.bio, words.banks.creative, words.creative, words.banks.technical, words.technical, words.facts, ...words.signal, film].map(plain).join(' ');
    for (const s of [content.statement, ...bioLines(content.bio), ...content.skills.creative, ...content.skills.technical, ...content.facts.map((f) => f.k), ...Object.values(words.banks), ...words.signal]) expect(all.split(new RegExp(`(?<![\\w-])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`)).length - 1, s).toBe(1);
  });
  it('what stands on the building is hidden from the eye, not from a reader', () => {
    for (const at of ['f-name', 'f-statement', 'f-creative-name', 'f-creative', 'f-technical-name', 'f-technical']) expect(film).toMatch(new RegExp(`class="visually-hidden f-at">(?:(?!</div>).)*id="${at}"`));
    expect(film).toMatch(/id="f-box" aria-hidden="true"/);
  });
  it('the way on is one real link', () => {
    expect(film.match(/<a /g)).toHaveLength(1);
    expect(film).toContain('id="f-signal" href="/contact.html"');
    expect(film).not.toContain('data-internal'); // (the site's wipe is not its way: page.ts takes the press)
    expect(page).toContain('if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;');
  });
});

describe('one ABOUT is shown', () => {
  it('the choice is made before anything is painted, and the film is code of its own', () => {
    expect(entry.indexOf('filmWanted()')).toBeLessThan(entry.indexOf('startPage('));
    expect(entry).toContain("root.classList.toggle('rvl-film', film);");
    expect(entry).toContain("import('../about/film/page')");
    expect(entry).not.toMatch(/^import [^;]*about\/film\/(?!wanted)/m);
    expect(page).toContain("import '../../styles/film.css';");
  });
  it('the page as it was knows nothing of the film but how to stand down for it', () => {
    expect(about).toContain('#film { display: none; }');
    expect(about).toContain('html.rvl-film .about-main > :not(#film) { display: none; }');
    expect(css).toContain('html.rvl-film #film { display: block; }');
    // every rule of the film's sheet is on the film's own names, or on a page that is the film
    for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').matchAll(/([^{};]+)\{[^{}]*\}/g))
      for (const sel of m[1].trim().split(/,(?![^(]*\))/)) expect(sel.trim()).toMatch(/^(html\.rvl-film( |$)|html\.rvl-rim:not\(\.rvl-film\) |\.film\b|\.f-|\.rvl-(calm|lite) )/); // (rvl-rim: CONTACT, come to out of the film on a phone; tablet.ts, toTheRim)
  });
  it('a film that does not open gives way to it', () => {
    const at = entry.indexOf('if (film) {'), block = entry.slice(at, entry.indexOf('armPosterLock(', at));
    expect(block).toMatch(/try \{[\s\S]*mountFilm\(site, about\);\s*return;\s*\} catch \(e\) \{[\s\S]*classList\.remove\('rvl-film'\)/);
  });
  it("five pointer-gated blocks: a tablet's three (the finger's width of the row's buttons, its hands, where the invitation stands on its side) and a phone's two, upright and on its side (about-film-framing.test.ts)", () => expect(css.match(/\(pointer:[^{]*/g)!.map((s) => s.trim())).toEqual(['(pointer: coarse)', '(pointer: coarse)', '(pointer: coarse) and (orientation: landscape)', '(pointer: coarse) and (orientation: portrait) and (max-width: 639px)', '(pointer: coarse) and (orientation: landscape) and (max-height: 499px)']));
});

describe('the two holograms are laid out seldom', () => {
  it('the signal keeps its letters while the sway flips the wanted size about a whole px', () => {
    let laid = signalLaid(0, 91.4);
    expect(laid).toBe(91);
    for (const s of [91.6, 91.4, 92.4, 89.6]) expect((laid = signalLaid(laid, s))).toBe(91);
    expect(signalLaid(laid, 92.6)).toBe(93);
  });
  it('the photo is laid out larger than wanted, and a lap of the train lays it out a few times once, then never', () => {
    expect(faceLaid(0, 210)).toBe(Math.ceil(210 * 1.1));
    for (const start of [210, 230, 250]) {
      let laid = faceLaid(0, start), times = 0, settled = 0;
      for (let i = 0; i <= 3000; i++) {
        const w = 230 + 20 * Math.sin(Math.asin((start - 230) / 20) - i / 160), next = faceLaid(laid, w);
        if (next !== laid) { times++; if (i > 1000) settled++; }
        laid = next;
        expect(w / laid).toBeLessThan(1.13);
        expect(w / laid).toBeGreaterThan(0.87);
      }
      expect(times).toBeLessThanOrEqual(5);
      expect(settled).toBe(0);
    }
  });
  it('the way into CONTACT that is stopped does not leave the film held', () => {
    expect(page).toMatch(/if \(!gone\) leaveTo\(CONTACT\);[\s\S]{0,360}setTimeout\(\(\) => location\.reload\(\), 45000\)/);
  });

  it('a film that is late says so: no black window after the loading screen, and no word where it comes at once', () => {
    const rule = /\.film:not\(\.is-live\)::after \{([^}]*)\}/.exec(css)![1];
    expect(rule).toContain("content: 'LOADING'");
    expect(rule).toMatch(/animation: f-late 0\.4s 1\.6s both/);
  });
  it('opens where a browser can draw into half floats only (an iPad was reported so: WebKit bug 247240)', () => {
    const stage = read('src/about/film/stage.ts');
    expect(stage).toContain("if (!slim && !gl.getExtension('EXT_color_buffer_half_float')) throw");
    expect(stage).toContain('LIGHT: Format = slim ? [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT] : HALF');
  });
});
