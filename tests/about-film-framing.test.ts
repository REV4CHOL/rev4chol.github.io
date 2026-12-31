import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { EYES } from '../src/about/film/gaze';
import { CUE, fitAt, fitOn, fitsFor, GLIDE, HALF, handFrame, hangsOn, HOME, KEPT, MOST_WIDE, openFraming, phoneFrame, PLAIN, PRESS, READ, ROW, saysFor, seenAs, swung, tabletFrame, type Fit } from '../src/about/film/framing';
import { advance, BOARD, FACE_EDGE, faceShift, faceWidth, filmFrame, footRests, LAST, setOut, signalSize, still, type Way } from '../src/about/film/plan';
import { handheld, HOLE, inHouse, LAP_SECS, lapAt, leanOf, leapSecs, legSecs, lookOf, shotOn, SIZE, STARTS, STORY, type V3 } from '../src/about/film/story';
import { FACTS_AT, LENS, SMALL } from '../src/about/film/facts-ride';
import { paintedWords, PLATE, SKILL_ROOMS, TALLER, wordsOf } from '../src/about/film/painted';
import { BELT } from '../src/about/film/life/pieces';
import { filmWords } from '../src/about/film/words';
import type { AboutContent } from '../src/lib/content';
import { COLUMN, crawled, CRAWLS, FINEST, LEAST_LONG, LEAST_SIDE, opensAt, OWN, phoneFor, swipeOf, tabletFor, tire, tired, toTheRim } from '../src/about/film/tablet';
import { blocks, fromTrain, head, himAt, house } from './film-solids';

// THE FILM ON A TABLET (owner, 2026-12-31: "start adapting About page + transformation to Contact onto Tablet"; spec:
// docs/superpowers/specs/2026-12-31-about-film-tablet-design.md): who gets it, that what each stop is about stands whole in the window at every shape and
// every moment of the ride, the hand's sway with it, what a turn of the screen does, and what a finger asks for.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const css = read('src/styles/film.css'), page = read('src/about/film/page.ts'), stage = read('src/about/film/stage.ts');

type V = readonly number[];
const RAD = Math.PI / 180, dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V, b: V): number[] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a: V) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
/** THE ENGINE'S OWN LENS (stage.ts, draw), in the train's dots: stop `n` as `fit` has it, `t` s into the ride, held in a hand that shakes `k` */
interface Lens { see(p: V, far?: boolean): [x: number, y: number, ahead: number] }
function lens(n: number, fit: Fit, t: number, k = 1, lap = lapAt(t)): Lens {
  const s = swung(STORY[n], fit.yaw, fit.pitch), h = handheld(t, k, s.sharp), a = -lap * s.hold * RAD, c = Math.cos(a), q = Math.sin(a);
  // (a held camera keeps its heading while the train turns under it: seen from there, it is the train's own things that turn)
  const turned = (p: V): number[] => [p[0] * c - p[2] * q, p[1], p[0] * q + p[2] * c];
  const f = lookOf(s.yaw + h.yaw, s.pitch + h.pitch), r0 = norm(cross(f, [0, 1, 0])), u0 = cross(r0, f), roll = h.roll - s.lean * leanOf(s.yaw + h.yaw, s.pitch + h.pitch, lap * (1 - s.hold)), cr = Math.cos(roll), sr = Math.sin(roll), r = r0.map((v, i) => v * cr + u0[i] * sr), u = u0.map((v, i) => v * cr - r0[i] * sr), eye = s.eye.map((v, i) => v + h.move[i]);
  return { see(p, far = false) { const d = far ? [...p] : turned(p).map((v, i) => v - eye[i]), z = dot(d, f); return [dot(d, r) / z, dot(d, u) / z, z]; } };
}
type Rect = [l: number, r: number, b: number, t: number];
const box = (at: Lens, pts: readonly V[]): Rect => pts.reduce<Rect>((b, p) => { const [x, y, z] = at.see(p); return z < 2 ? b : [Math.min(b[0], x), Math.max(b[1], x), Math.min(b[2], y), Math.max(b[3], y)]; }, [9, -9, 9, -9]);
const cube = (x: V, y: V, z: V): V3[] => x.flatMap((a) => y.flatMap((b) => z.map((c) => inHouse([a, b, c]))));
const inside = (a: V, b: V, by = 0): boolean => a[0] >= b[0] - by && a[1] <= b[1] + by && a[2] >= b[2] - by && a[3] <= b[3] + by;

/** the name on the roof (painted.ts, SIGN), the two boards, the rooms' fronts, all of the building */
const SIGN = cube([91, 100], [-46, 334], [540, 590]), CREATIVE = cube([2, 102], [268], [203, 229]), TECHNICAL = cube([268], [2, 116], [203, 229]);
/** (a corner of every 2 dots of it is enough) */
const ALL: V3[] = [...new Map(Array.from({ length: house.T.length / 3 }, (_, i): [string, V3] => { const p: V3 = [house.T[i * 3], house.T[i * 3 + 1], house.T[i * 3 + 2]]; return [p.map((v) => Math.round(v / 2)).join(), p]; })).values()].filter(([x, y, z]) => x < -18 || x > 15 || z < -10 || z > 10 || y < 6);
const room = (side: boolean, z: V): V3[] => (side ? cube([264], [2, 210], z) : cube([2, 210], [264], z));
/** the photo's foot over the roof (stage.ts, FACE) */
const roof = inHouse([10, 244, 518]), FACE: V3 = [roof[0], roof[1] + 72 * Math.SQRT1_2 * SIZE * 1.42, roof[2]];
/** The photo in the window, px: left, right, foot, top with its corners, as page.ts puts it before it is kept inside the window. (`low`: where the words' room begins) */
function photo(at: Lens, w: number, h: number, focal: number, u: number, shift: V, top = 150, low = 1e9, dots?: number): Rect {
  const [x, y, z] = at.see(FACE), k = focal / z, foot = footRests(h / 2 - y * focal + shift[1] * k, low - FACE_EDGE * u, 40 * u), wide = faceWidth(k, foot - top, u, dots), half = wide / 2 + FACE_EDGE * u, mid = w / 2 + x * focal + shift[0] * k + shift[2] * half;
  return [mid - half, mid + half, foot + FACE_EDGE * u, foot - wide * 1.25 - FACE_EDGE * u];
}

const SIZES = [[1366, 939], [1024, 1281], [1180, 735], [820, 1096], [1280, 672], [800, 1152], [744, 1040], [678, 939], [1133, 660]] as const, HEAD = 100;
const upright = SIZES.filter(([w, h]) => w < h), wide = SIZES.filter(([w, h]) => w >= h);
/** moments spread over a lap, no two at the same beat of the hand */
const TIMES = Array.from({ length: 24 }, (_, i) => (i * LAP_SECS) / 24 + ((i * 7) % 5) * 0.31);

describe('who gets the film on a touch screen', () => {
  it('a screen whose short side is an iPad mini\'s or more, whichever way it is held', () => {
    for (const [w, h, win] of [[1024, 1366, 1366], [820, 1180, 1180], [820, 1180, 820], [744, 1133, 744], [1280, 800, 1280], [800, 1280, 800], [753, 1205, 1205]]) expect(tabletFor(w, h, win), `${w} x ${h}`).toBe(true);
  });
  // (owner, 2026-12-31: "start adapting About page onto Phone"; until then a phone, a small tablet and an unfolded phone kept the page)
  it('every phone, small tablet and unfolded phone, whichever way it is held and whichever way its browser tells the screen\'s sides', () => {
    for (const [sw, sh, w, h] of [[390, 844, 390, 664], [390, 844, 390, 745], [430, 932, 430, 739], [375, 667, 375, 548], [320, 568, 320, 454], [360, 800, 360, 664], [360, 760, 360, 620], [344, 882, 344, 740], [600, 960, 600, 840], [690, 829, 690, 700]]) {
      expect(phoneFor(sw, sh, w, h), `${w} x ${h}`).toBe(true); expect(tabletFor(sw, sh, w), `${w} x ${h}, as a tablet`).toBe(false);
    }
    // (on its side: Apple tells the sides upright all the same, and the first page there stands between the rounded ends: 59 px each)
    for (const [sw, sh, w, h] of [[390, 844, 750, 342], [844, 390, 844, 342], [430, 932, 814, 380], [375, 667, 667, 325], [800, 360, 780, 320], [640, 360, 640, 280], [960, 600, 960, 500]]) expect(phoneFor(sw, sh, w, h), `${w} x ${h}`).toBe(true);
  });
  it('no sliver of a window beside another app, on any screen, and nothing too small for its words', () => {
    for (const [sw, sh, w, h] of [[1024, 1366, 375, 939], [820, 1180, 320, 1096], [1366, 1024, 507, 939], [690, 829, 345, 760], [412, 915, 412, 400], [915, 412, 450, 360], [320, 568, 568, 232], [280, 653, 280, 540]]) {
      expect(phoneFor(sw, sh, w, h), `${w} x ${h}`).toBe(false); expect(tabletFor(sw, sh, w), `${w} x ${h}, as a tablet`).toBe(false);
    }
    expect([OWN, LEAST_SIDE, LEAST_LONG]).toEqual([0.75, 280, 440]);
  });
  it('it asks for all of the glass, and the page as it was gives it back', () => {
    const entry = read('src/pages/about.ts'), html = read('about.html');
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1" />');
    expect(entry.indexOf('if (film) toTheRim(true);')).toBeLessThan(entry.indexOf('startPage('));
    expect(entry).toMatch(/classList\.remove\('rvl-film'\);\s*toTheRim\(false\);/);
    let said = 'width=device-width, initial-scale=1';
    const classes = new Set<string>(), root = { classList: { toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c)) } }, meta = { getAttribute: () => said, setAttribute: (_: string, v: string) => { said = v; } };
    vi.stubGlobal('document', { querySelector: () => meta, documentElement: root });
    vi.stubGlobal('screen', { width: 390, height: 844 });
    toTheRim(true); toTheRim(true);
    expect([said, classes.has('rvl-rim')]).toEqual(['width=device-width, initial-scale=1, viewport-fit=cover', true]);
    toTheRim(false);
    expect([said, classes.has('rvl-rim')]).toEqual(['width=device-width, initial-scale=1', false]);
    // (a tablet has no rounded ends in the way: as it was)
    vi.stubGlobal('screen', { width: 1024, height: 1366 });
    toTheRim(true);
    expect([said, classes.has('rvl-rim')]).toEqual(['width=device-width, initial-scale=1', false]);
    vi.unstubAllGlobals();
  });
  it('opens at what its graphics can hold: an iPad finer than the rest, 4 GB at the lowest; never finer than 1080 rows', () => {
    const at = (...a: Parameters<typeof opensAt>) => { const { grade, ceiling } = opensAt(...a); return [grade, ceiling]; };
    expect([at(1, false, 'Apple GPU'), at(1, true, 'Apple GPU'), at(0, false, 'Apple GPU')]).toEqual([[2, FINEST], [2, FINEST], [1, FINEST]]);
    expect([at(1, false, 'ANGLE (Qualcomm, Adreno (TM) 740)'), at(1, true, 'Mali-G57'), at(0, false, undefined)]).toEqual([[1, FINEST], [0, 2], [0, FINEST]]);
    const rows = [.../\{ wide: (\d+), ss/g[Symbol.matchAll](stage)].map((m) => (Number(m[1]) * 9) / 16);
    expect(rows[FINEST]).toBe(1080);
  });
  it('one that crawls at the lowest grade has the page as it was, a slow moment or a hidden one does not', () => {
    const ride = (dt: number, n: number, from = 0) => { let c = from; for (let i = 0; i < n; i++) c = crawled(c, dt); return c; };
    expect(ride(110, 36)).toBeLessThan(CRAWLS); expect(ride(110, 38)).toBeGreaterThanOrEqual(CRAWLS);
    expect(ride(33, 60, ride(200, 10))).toBe(0);
    expect(crawled(0, 60000)).toBeLessThan(CRAWLS / 2);
    const kept = new Map<string, string>();
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
    expect([tired(), tire(), tired(), tire()]).toEqual([false, true, true, false]);
    vi.unstubAllGlobals();
    expect(page).toContain('stage.onTired = () => { if (!leaving && !document.hidden && tire()) location.reload(); };');
  });
});

describe('what is whole at each stop', () => {
  it('one box a stop, in the picture as it was composed', () => {
    expect(KEPT).toHaveLength(STORY.length);
    for (const { box: [l, r, b, t] } of KEPT) { expect(l).toBeLessThan(r); expect(b).toBeLessThan(t); expect(Math.max(-l, r)).toBeLessThan(0.75); }
  });
  it('holds what it says: the sign, the building, the photo, the rooms, the boards, the hole', () => {
    const near = 0.012, at = (n: number) => lens(n, PLAIN, 0, 0), pic = (n: number): Rect => { const [l, r, b, t] = photo(at(n), 0, 0, 1280, 1, faceShift(n), -1e4); return [l / 1280, r / 1280, -b / 1280, -t / 1280]; };
    for (const [n, what, pts] of [[0, 'sign', SIGN], [1, 'sign', SIGN], [5, 'sign', SIGN], [1, 'building', ALL], [3, 'cutting room', room(true, [306, 400])], [4, 'hall', room(true, [204, 298])], [4, 'TECHNICAL', TECHNICAL], [6, 'rooms', room(false, [0, 192])], [6, 'CREATIVE', CREATIVE], [7, 'rooms', room(true, [0, 192])], [7, 'TECHNICAL', TECHNICAL]] as const)
      expect(inside(box(at(n), pts), KEPT[n].box, near), `stop ${n}, ${what}: ${box(at(n), pts).map((v) => v.toFixed(3))}`).toBe(true);
    for (const n of [0, 1, 5]) expect(inside(pic(n), KEPT[n].box, near), `stop ${n}, photo: ${pic(n).map((v) => v.toFixed(3))}`).toBe(true);
    for (const n of [8, 9]) { const [x, y] = at(n).see(HOLE, true), r = 0.165 * 2 * STORY[n].wide * 0.6; expect(inside([x - r, x + r, y - r, y + r], KEPT[n].box, near), `stop ${n}, hole`).toBe(true); }
  });
  for (const [w, h] of wide) it(`${w} x ${h}: on its side the window shows what a PC's does`, () => {
    for (const f of fitsFor(w, h, tabletFrame(w, h, HEAD))) expect(f).toEqual(PLAIN);
  });
  for (const [w, h] of SIZES) it(`${w} x ${h}: the sign, the boards and the photo are whole all the way round the lap, in a hand that shakes`, () => {
    const f = tabletFrame(w, h, HEAD), fits = fitsFor(w, h, f);
    for (const t of TIMES) for (const k of [1, 1.9]) for (const [n, what, pts] of [[0, 'sign', SIGN], [1, 'building', ALL], [1, 'sign', SIGN], [5, 'sign', SIGN], [4, 'TECHNICAL', TECHNICAL], [6, 'CREATIVE', CREATIVE], [7, 'TECHNICAL', TECHNICAL]] as const) {
      if (what === 'building' && w >= h) continue; // (as on a PC: its foot is at the window's)
      const focal = h / 2 / HALF / fits[n].wide, [l, r, b, q] = box(lens(n, fits[n], t, k), pts), at = `stop ${n}, ${what}, ${t.toFixed(1)} s`;
      expect(w / 2 + l * focal, `${at}, left`).toBeGreaterThan(8); expect(w / 2 + r * focal, `${at}, right`).toBeLessThan(w - 8);
      expect(h / 2 - q * focal, `${at}, top`).toBeGreaterThan(w < h ? 60 : 0);
      if (what !== 'building') expect(h / 2 - b * focal, `${at}, foot`).toBeLessThan(h - (w < h ? f.foot : 0)); else expect(h / 2 - b * focal, `${at}, foot`).toBeLessThan(h - f.foot - f.sub * 2);
    }
    for (const n of [0, 1, 5, 9]) for (let i = 0; i < (n === 9 ? 180 : 24); i++) {
      const t = n === 9 ? (i * LAP_SECS) / 180 : TIMES[i], [l, r, b, q] = photo(lens(n, fits[n], t, 1), w, h, h / 2 / HALF / fits[n].wide, f.u, hangsOn(still(n), w < h, undefined, w / h), 150, h - f.low), at = `stop ${n}, photo, ${t.toFixed(1)} s`;
      expect(l, `${at}, left`).toBeGreaterThanOrEqual(24); expect(r, `${at}, right`).toBeLessThanOrEqual(w - 24); expect(q, `${at}, top`).toBeGreaterThan(HEAD);
      if (w < h) expect(b, `${at}, foot`).toBeLessThan(h - f.foot);
    }
  });
  // (as close as on WORK, owner, 2026-12-31: there it is cut by the window's upper edge and the clouds hide its foot. From side to side no more than a seventh of its ring is lost, at the top a quarter)
  for (const [w, h] of upright) it(`${w} x ${h}: the hole fills the window at its two stops, and every room has its floor and ceiling between the header and the words`, () => {
    const f = tabletFrame(w, h, HEAD), fits = fitsFor(w, h, f);
    for (const t of TIMES) {
      for (const n of [8, 9]) { const focal = h / 2 / HALF / fits[n].wide, [x, y] = lens(n, fits[n], t).see(HOLE, true), r = 0.165 * 2 * STORY[n].wide, all = 2 * r * focal; expect(w / 2 + (x + r) * focal, `stop ${n}, right`).toBeLessThan(w + all / 7); expect(w / 2 + (x - r) * focal, `stop ${n}, left`).toBeGreaterThan(-all / 7); expect(h / 2 - (y + r) * focal, `stop ${n}, top`).toBeGreaterThan(-all / 4); }
      for (const [n, side, z] of [[2, false, [410, 506]], [3, true, [310, 398]], [4, true, [204, 298]]] as const) {
        const focal = h / 2 / HALF / fits[n].wide, [l, r, b, q] = box(lens(n, fits[n], t), room(side, z));
        expect(h / 2 - q * focal, `stop ${n}, ceiling`).toBeGreaterThan(HEAD - 40); expect(h / 2 - b * focal, `stop ${n}, floor`).toBeLessThan(h - f.low);
        // (it fills the width: no more than an eighth of the window is anything else, to either side)
        expect(w / 2 + l * focal, `stop ${n}, left`).toBeLessThan(0.125 * w); expect(w / 2 + r * focal, `stop ${n}, right`).toBeGreaterThan(0.9 * w);
      }
    }
  });
  it('his face is whole when he stands before the hole, and nothing hangs before his great eye there in an upright window', () => {
    const names = head.god.names, heads = ['nighthead', 'machinehead'].map((q) => blocks.map((b, i) => ({ b, i })).filter(({ b }) => names[b.bone] === q).reduce((a, b) => (b.b.half > a.b.half ? b : a)).i);
    const bodies = [0, 0.7, 1.5].map((t) => ({ t, him: himAt(t, () => [-0.2, 0.3, 0.3]) }));
    for (const [w, h] of upright) {
      const f = tabletFrame(w, h, HEAD), fits = fitsFor(w, h, f);
      for (const n of [0, 5]) for (const { t, him } of bodies) {
        const lap = lapAt(t), focal = h / 2 / HALF / fits[n].wide, eye = lens(n, fits[n], t);
        const pts = heads.map((b) => Array.from({ length: 108 }, (_, i) => fromTrain([him.T[b * 108 + i * 3], him.T[b * 108 + i * 3 + 1], him.T[b * 108 + i * 3 + 2]].map(Number), lap)).slice(0, 36)), [l] = box(eye, pts.flat()), r = box(eye, pts[1])[1];
        expect(w / 2 + l * focal, `stop ${n}, ${t} s, ${w}: his face, left`).toBeGreaterThan(-2); expect(w / 2 + r * focal, `stop ${n}, ${t} s, ${w}: his face, right`).toBeLessThan(w);
      }
    }
  });
  it('a sliver of a window keeps the lens within reason, and its boxes in its middle', () => {
    const [w, h] = [375, 939], f = tabletFrame(w, h, HEAD);
    fitsFor(w, h, f).forEach((q, n) => {
      expect(q.wide).toBeLessThanOrEqual(MOST_WIDE); expect(q.wide).toBeGreaterThan(1.4); expect(Math.abs(q.yaw)).toBeLessThan(10);
      if (!KEPT[n].ahead) { const [l, r] = seenAs(STORY[n], KEPT[n].box, q.yaw, q.pitch); expect(Math.abs(l + r)).toBeLessThan(0.05); }
    });
  });
  it('the facts\' stop looks where it looked: they are laid out about the middle of its lens', () => {
    for (const [w, h] of SIZES) { const q = fitsFor(w, h, tabletFrame(w, h, HEAD))[FACTS_AT]; expect([q.yaw, q.pitch]).toEqual([0, 0]); }
    // (and for the lens that stop has at rest: laid out once, not at every picture of a way on which the lens widens; on a PC for the window's own)
    expect(openFraming(false).wide(FACTS_AT)).toBe(1);
    expect(stage).toContain('fit ? ((boxW / 2) * framing.wide(FACTS_AT)) / composed : tx');
  });
});

/* ------------------------------------------------------------------------------------------- a phone's window -- */
/** Upright with its browser's bars out and folded, down to an iPhone SE's and to 320 px, and a small tablet's and an unfolded one's; on its side with the rounded ends' own
 *  strips and without. [w, h, ends] */
const UPRIGHT = [[390, 664, 0], [390, 745, 0], [430, 739, 0], [360, 664, 0], [360, 620, 0], [344, 740, 0], [375, 548, 0], [320, 548, 0], [320, 454, 0], [600, 880, 0], [673, 760, 0]] as const, ON_SIDE = [[844, 342, 59], [932, 380, 59], [812, 325, 44], [780, 320, 0], [667, 325, 0], [640, 280, 0], [960, 520, 0], [841, 590, 0]] as const;
/** where its header ends (film.css: three rows upright, one on its side), px */
const HEAD_UP = 132, HEAD_SIDE = 52;
const about = JSON.parse(read('public/content/about/about.json')) as AboutContent, lines = [...filmWords('X', about).bio.matchAll(/data-at="(\d)">([^<]*)</g)].map((m) => [+m[1], m[2].length] as const);
/** what is read at each stop, px high: the bio in its own letters (0.47 of their size wide), four names in a list */
const saidIn = (f: ReturnType<typeof phoneFrame>): number[] => { const all = Array.from({ length: 10 }, () => 0); if (!f.phone!.side) all[0] = CUE; for (const [n, long] of lines) all[n] = Math.ceil((long * 0.47 * f.sub) / f.subW + 0.15) * 1.4 * f.sub; return all; };

describe('a phone (owner, 2026-12-31: "start adapting About page onto Phone")', () => {
  const windows = [...UPRIGHT.map((q) => [...q, HEAD_UP] as const), ...ON_SIDE.map((q) => [...q, HEAD_SIDE] as const)];
  it('is known by its screen: a tablet and a PC are framed as they were in every window, whatever is read there', () => {
    const talk = Array.from({ length: 10 }, () => 120);
    for (const [w, h] of [...SIZES, [1366, 500], [640, 900], [1024, 520]] as const) { const f = handFrame(w, h, HEAD, false, { ends: 59, bar: 34 }); expect(f).toEqual(tabletFrame(w, h, HEAD)); expect(f.phone).toBeUndefined(); expect(fitsFor(w, h, f, talk)).toEqual(fitsFor(w, h, f)); expect(saysFor(fitsFor(w, h, f), f, FACTS_AT)).toBe(1); }
    for (const [w, h] of UPRIGHT) expect(handFrame(w, h, HEAD_UP, true).phone!.side).toBe(false);
    for (const [w, h] of ON_SIDE) expect(handFrame(w, h, HEAD_SIDE, true).phone!.side).toBe(true);
    // (the sheet goes by the same: tablet.ts sets rvl-rim on a small screen, and every rule of its two blocks asks for it)
    for (const way of ['portrait', 'landscape']) { const from = css.lastIndexOf(`@media (pointer: coarse) and (orientation: ${way}) {`), rules = css.slice(css.indexOf('{', from) + 1, css.indexOf('\n}', from)).split('\n').map((q) => q.trim()).filter(Boolean); expect(rules.length).toBeGreaterThan(1); for (const q of rules) expect(q).toMatch(/^html\.rvl-rim[. ]/); }
  });
  for (const [w, h, ends, top] of windows) it(`${w} x ${h}: every stop's box is whole between the header and what is read over the row, all the way round the lap`, () => {
    const side = w > h, f = handFrame(w, h, top, true, { ends, bar: side && ends ? 21 : 0 }), said = saidIn(f), fits = fitsFor(w, h, f, said), px = (n: number): number => h / 2 / HALF / fits[n].wide, read = (n: number): number => h - f.foot - said[n];
    const sways = Math.max(1, Math.min(w, h) / 430); // (the hand's swaying is an angle: as many px more as the window is larger)
    expect(f.foot).toBe(HOME + ROW + 4);
    for (const [n, what, pts] of [[0, 'sign', SIGN], [1, 'sign', SIGN], [1, 'building', ALL], [5, 'sign', SIGN], [4, 'TECHNICAL', TECHNICAL], [6, 'CREATIVE', CREATIVE], [6, 'rooms', room(false, [0, 192])], [7, 'TECHNICAL', TECHNICAL], [7, 'rooms', room(true, [0, 192])]] as const) for (const t of TIMES) for (const k of [1, 1.9]) {
      const [l, r, b, q] = box(lens(n, fits[n], t, k), pts), at = `stop ${n}, ${what}, ${t.toFixed(1)} s`;
      expect(w / 2 + l * px(n), `${at}, left`).toBeGreaterThan(ends + 2); expect(w / 2 + r * px(n), `${at}, right`).toBeLessThan(w - ends - 2);
      expect(h / 2 - q * px(n), `${at}, top`).toBeGreaterThan(top - 10 * sways); expect(h / 2 - b * px(n), `${at}, foot`).toBeLessThan(read(n) + 5 * sways);
    }
    // (the room the words are of: its floor over them)
    for (const [n, back, z] of [[2, false, [410, 506]], [3, true, [310, 398]], [4, true, [204, 298]]] as const) for (const t of TIMES) { const [, , b, q] = box(lens(n, fits[n], t), room(back, z)); expect(h / 2 - b * px(n), `stop ${n}, floor`).toBeLessThan(read(n)); expect(h / 2 - q * px(n), `stop ${n}, ceiling`).toBeGreaterThan(top - 44); }
    // (the hole's black)
    for (const n of [8, 9]) for (const t of TIMES) { const [x, y] = lens(n, fits[n], t).see(HOLE, true), r = 0.165 * 2 * STORY[n].wide; const all = 2 * r * px(n); expect(w / 2 + (x + r) * px(n), `stop ${n}, the hole, right`).toBeLessThan(w + all / 7); expect(w / 2 + (x - r) * px(n), `stop ${n}, the hole, left`).toBeGreaterThan(-all / 7); expect(h / 2 - (y + r) * px(n), `stop ${n}, the hole, top`).toBeGreaterThan(-all / 4); }
    for (const n of [0, 1, 5, 9]) for (let i = 0; i < (n === 9 ? 90 : 24); i++) {
      const t = n === 9 ? (i * LAP_SECS) / 90 : TIMES[i], [l, r, b, q] = photo(lens(n, fits[n], t, 1), w, h, px(n), f.u, hangsOn(still(n), w < h, f.phone, w / h), f.top, h - f.low, f.phone!.dots), at = `stop ${n}, photo, ${t.toFixed(1)} s`;
      expect(r - l, `${at}, wide`).toBeGreaterThan(h < 300 || (!side && h < 460) ? 43 : 57); /* (the two least windows there are) */ expect(l, `${at}, left`).toBeGreaterThan(ends + 2); expect(r, `${at}, right`).toBeLessThan(w - ends - 2); expect(q, `${at}, top`).toBeGreaterThan(top - 2); expect(b, `${at}, foot`).toBeLessThan(read(n) + 2);
    }
  });
  it('nothing hangs before his great eye as the film opens on it, nor as one comes to the second stop; in a wide window not at any moment of the first quarter of a minute', () => {
    // the great lens (gaze.ts, EYES) is a round in the middle of a face of his metal head's largest block: that face's own two triangles, as he holds it then
    const great = EYES.reduce((a, b) => (b.lens && b.rx > a.rx ? b : a), { ...EYES[0], rx: 0 }), names = head.god.names, metal = blocks.map((b, i) => ({ b, i })).filter(({ b }) => names[b.bone] === 'machinehead').reduce((a, b) => (b.b.half > a.b.half ? b : a)).i;
    for (const [w, h, ends, top] of windows) {
      const f = handFrame(w, h, top, true, { ends, bar: 0 }), fits = fitsFor(w, h, f, saidIn(f));
      for (const n of [0, 1]) for (const t of (w > h ? [0, 1.8, 3.4, 5, 7, 9, 11, 13, 15] : n ? [3.4, 4.4] : [0, 0.8, 1.8]).map((s) => STARTS + s)) {
        const him = himAt(t, () => [-0.2, 0.3, 0.3]), lap = lapAt(t), focal = h / 2 / HALF / fits[n].wide, eye = lens(n, fits[n], t);
        const faces = Array.from({ length: 6 }, (_, q) => [0, 1, 2].map((c) => Array.from({ length: 6 }, (_, i) => him.T[metal * 108 + (q * 6 + i) * 3 + c]).reduce((a, v) => a + v / 6, 0))), at = faces.reduce((a, b) => (Math.hypot(...b.map((v, c) => v - great.at[c])) < Math.hypot(...a.map((v, c) => v - great.at[c])) ? b : a));
        const [x, y, z] = eye.see(fromTrain(at, lap)), mid = [w / 2 + x * focal, h / 2 - y * focal], iris = (great.rx * 0.6 * focal) / z;
        if (z < 4 || mid[0] < -iris) continue;
        const [pl, pr, pb, pt] = photo(eye, w, h, focal, f.u, hangsOn(still(n), w < h, f.phone, w / h), f.top, h - f.low, f.phone!.dots);
        const dx = Math.max(pl - mid[0], mid[0] - pr, 0), dy = Math.max(pt - mid[1], mid[1] - pb, 0);
        expect(Math.hypot(dx, dy), `${w} x ${h}, stop ${n}, ${(t - STARTS).toFixed(1)} s: his eye ${mid.map(Math.round)}, the photo ${[pl, pt, pr, pb].map(Math.round)}`).toBeGreaterThan(iris * 0.2);
      }
    }
  });
  it('every word on it can be read: no capital under 10 px but in the least windows, painted or written, and the skills on the building next to that', () => {
    const cap = (n: number, fit: Fit, h: number, w: ReturnType<typeof wordsOf>[number]): number => { const high = w.plate ? PLATE.caps : w.size * 0.67 * (w.tall ?? 1), at = (z: number): V => inHouse([w.at[0], w.at[1], z]), eye = lens(n, fit, 0, 0), [x0, y0] = eye.see(at(w.at[2])), [x1, y1] = eye.see(at(w.at[2] + high)); return (Math.hypot(x1 - x0, y1 - y0) * h) / 2 / HALF / fit.wide; };
    for (const [w, h, ends, top] of windows) {
      const f = handFrame(w, h, top, true, { ends, bar: 0 }), fits = fitsFor(w, h, f, saidIn(f)), painted = wordsOf(paintedWords('REVACHOL', about, true));
      for (const [n, text] of [[6, 'CREATIVE'], [7, 'TECHNICAL']] as const) expect(cap(n, fits[n], h, painted.find((q) => q.text === text)!), `${w} x ${h}: ${text}`).toBeGreaterThan(h < 300 || h === 454 ? 8.5 : 10.4);
      // (the eight skills on their plates: a phone on its side is hardly higher than its header and its row)
      for (const q of painted.filter((v) => v.plate)) expect(cap(q.side ? 7 : 6, fits[q.side ? 7 : 6], h, q), `${w} x ${h}: ${q.text}`).toBeGreaterThan(w < h ? 8.2 : h < 300 ? 4.8 : 6.3);
      // (BORN, BASE, ACTIVE SINCE)
      expect(((SMALL * saysFor(fits, f, FACTS_AT)) / LENS) * (h / 2 / HALF / fits[FACTS_AT].wide), `${w} x ${h}: BORN`).toBeGreaterThanOrEqual(READ - 1e-9);
      expect(f.sub * 0.67).toBeGreaterThan(10); expect(BOARD * 84 * f.u * 0.67, `${w} x ${h}: INITIATE CONTACT?`).toBeGreaterThan(h < 460 && w < h ? 9 : 10.4);
    }
  });
  it('the eight skills are painted on the building on every screen, on a phone each on a plate of its own (owner, 2026-12-31: "why my creative skills and technical skills are not on the building?")', () => {
    const small = paintedWords('X', about, true), all = paintedWords('X', about);
    expect(small.rooms).toEqual(all.rooms); expect(Object.keys(all.rooms)).toHaveLength(SKILL_ROOMS.length); expect(all).not.toHaveProperty('small');
    expect(wordsOf(all).every((q) => q.tall === undefined && q.plate === undefined)).toBe(true); expect(wordsOf(small).filter((q) => q.plate)).toHaveLength(SKILL_ROOMS.length); expect(wordsOf(small).filter((q) => q.tall === TALLER).map((q) => q.text)).toEqual(['CREATIVE', 'TECHNICAL']);
    expect(page).toContain("words: paintedWords(site.name, about, small)"); expect(page + css).not.toContain('f-list');
    // (a plate as long as its room, ending before the film that hangs down the wall; its capitals on it)
    for (const q of wordsOf(small)) if (q.plate) { const r = SKILL_ROOMS.find((v) => small.rooms[v.id]!.toUpperCase() === q.text)!, mid = q.at[q.side ? 1 : 0]; expect(mid - q.plate / 2).toBeCloseTo(r.u, 6); expect(mid + q.plate / 2).toBeLessThanOrEqual(r.u < BELT.at ? Math.min(r.u + 105, BELT.at) : r.u + 105); expect(q.at[q.side ? 0 : 1]).toBe(PLATE.out); }
    expect(PLATE.high - PLATE.caps).toBeGreaterThan(4);
    // (its letters stay on their board, 26 units high: 203 to 229)
    for (const q of wordsOf(small)) if (q.tall) { const h0 = q.size * 1.4, foot = q.at[2] - h0 * 0.42 * q.tall, line = foot + h0 * 0.24 * q.tall; expect(line).toBeGreaterThan(205); expect(line + q.size * 0.67 * q.tall).toBeLessThan(227); }
  });
  it('INITIATE CONTACT is at least 64 px of press area, its hand with it', () => {
    for (const [w, h, , top] of windows) { const f = handFrame(w, h, top, true), s = signalSize(0, f.u); expect(s * 2 * 0.92 + 44 * BOARD * f.u + 30, `${w} x ${h}`).toBeGreaterThan(64); }
    expect(css.match(/\.f-signal::after \{ height: max\(calc\(var\(--dot, 4px\) \* 34\), 30px\); \}/g)).toHaveLength(2);
  });
  it('a turn of it, upright to its side and back, glides from the one framing to the other', () => {
    const fit = (w: number, h: number, top: number) => { const f = handFrame(w, h, top, true); return fitsFor(w, h, f, saidIn(f)); }, up = fit(390, 664, HEAD_UP), lie = fit(844, 342, HEAD_SIDE), g = openFraming(false);
    for (let n = 0; n <= LAST; n++) {
      g.set(up, 0); g.settle(); const was = g.at(n, 664 / 2 / HALF, -1, 10)!; g.set(lie, 10.01);
      expect(g.at(n, 342 / 2 / HALF, -1, 10.011)!.focal / was.focal).toBeCloseTo(1, 1);
      expect(g.at(n, 342 / 2 / HALF, -1, 10.02 + GLIDE)!.focal).toBeCloseTo(342 / 2 / HALF / lie[n].wide, 9);
    }
  });
});

describe('the lens on its way', () => {
  const fits = fitsFor(1024, 1281, tabletFrame(1024, 1281, HEAD)), on = fitsFor(1366, 939, tabletFrame(1366, 939, HEAD)), tall = 1281 / 2 / HALF, flat = 939 / 2 / HALF;
  it('is as composed on a PC: nothing is ever said to it there', () => {
    expect(openFraming(false).at(3, 1280, -1, 5)).toBeNull();
    expect(stage).toContain('focal = fit?.focal ?? composed;');
    expect(page.match(/stage\.frame\(/g)).toHaveLength(1);
    expect(page).toContain('if (tablet) stage.frame('); expect(page).toContain('hangsOn(way, W < TALL * frame.h, frame.phone, W / frame.h)');
  });
  it('goes from stop to stop without a jump, and stands exactly at each', () => {
    for (let n = 0; n <= LAST; n++) expect(fitAt(fits, n).wide).toBeCloseTo(fits[n].wide, 12);
    let was = fitAt(fits, 0);
    for (let p = 0.01; p <= LAST; p += 0.01) { const f = fitAt(fits, p); expect(Math.abs(Math.log(f.wide / was.wide))).toBeLessThan(0.01); expect(Math.abs(f.yaw - was.yaw) + Math.abs(f.pitch - was.pitch)).toBeLessThan(0.2); was = f; }
  });
  // (owner, 2026-12-31: "just bring the camera straight to that scene": a way of its own, on which `at` is only beside the stop it goes to)
  it('on a leap between any two stops, and on one changed in mid-way, neither the lens nor the photo jumps from one picture to the next', () => {
    const dt = 1 / 60, most = { wide: 0, turn: 0, photo: 0 };
    const at = (w: Way) => { const s = shotOn(w), f = fitOn(fits, w); return { wide: Math.log(f.wide), yaw: s.yaw + f.yaw, pitch: s.pitch + f.pitch, own: [f.yaw, f.pitch], hang: hangsOn(w, true) }; };
    const ride = (w0: Way, n: number, secs: number): Way => {
      let w = setOut(w0, n, leapSecs(shotOn(w0), STORY[n], 0)), was = at(w0), first = true;
      for (let t = 0; t < secs && (first || w.v); t += dt) {
        const now = at(w);
        // (as it sets out nothing at all has moved; after that no more in a picture than an eased way of 2 s has in its middle)
        const by = first ? 1e-9 : 1;
        expect(Math.abs(now.wide - was.wide)).toBeLessThanOrEqual(0.012 * by); expect(Math.hypot(now.own[0] - was.own[0], now.own[1] - was.own[1])).toBeLessThanOrEqual(0.25 * by);
        expect(Math.hypot(now.hang[0] - was.hang[0], now.hang[1] - was.hang[1])).toBeLessThanOrEqual(0.8 * by);
        most.wide = Math.max(most.wide, Math.abs(now.wide - was.wide)); most.turn = Math.max(most.turn, Math.hypot(now.own[0] - was.own[0], now.own[1] - was.own[1])); most.photo = Math.max(most.photo, Math.hypot(now.hang[0] - was.hang[0], now.hang[1] - was.hang[1]));
        was = now; first = false; w = advance(w, dt, legSecs);
      }
      return w;
    };
    for (let a = 0; a <= LAST; a++) for (let b = 0; b <= LAST; b++) {
      if (a === b) continue;
      const there = ride(still(a), b, 99);
      expect(there.at).toBe(b); expect(fitOn(fits, there)).toEqual(fits[b]);
      // (changed in mid-way, twice)
      const c = (b + 3) % 10, d = (a + 5) % 10, mid = ride(still(a), b, 0.9), again = c === mid.to ? mid : ride(mid, c, 0.7);
      expect((d === again.to ? again : ride(again, d, 99)).to).toBe(d);
    }
    expect(most.photo).toBeGreaterThan(0.1);
    // (the stage is told the leap's lens with its shot, and has none left at rest)
    expect(page).toContain('way.leap ? shotOn(way) : undefined, tablet && way.leap ? fitOn(fits, way) : undefined);');
    expect(stage).toContain('leaping = shot ?? null; leapt = lens ?? null;');
  });
  it('a turn of the screen keeps the place and glides to the other framing in about 0.6 s; with MOTION OFF at once', () => {
    const lensOf = (calm: boolean) => { const g = openFraming(calm); g.set(fits, 0); g.at(5, tall, -1, 40); g.set(on, 40.01); return g; };
    const g = lensOf(false), before = tall / fits[5].wide;
    expect(g.at(5, flat, -1, 40.011)!.focal / before).toBeCloseTo(1, 2);
    let last = g.at(5, flat, -1, 40.02)!;
    for (let t = 40.03; t < 40 + GLIDE; t += 0.016) { const q = g.at(5, flat, -1, t)!; expect(q.focal).toBeLessThanOrEqual(last.focal); expect(q.yaw).toBeLessThanOrEqual(last.yaw); last = q; }
    expect(g.at(5, flat, -1, 40.02 + GLIDE)).toEqual({ focal: flat, yaw: 0, pitch: 0 });
    expect(lensOf(true).at(5, flat, -1, 40.011)).toEqual({ focal: flat, yaw: 0, pitch: 0 });
  });
  it('flies into the hole as composed: neither wider nor to its side by then', () => {
    const g = openFraming(false);
    g.set(fits, 0);
    expect(g.at(LAST, tall, 0, 5)!.focal).toBeCloseTo(tall / fits[LAST].wide, 9);
    for (const u of [0.5, 0.8, 1]) { const q = g.at(LAST, tall, u, 5)!; expect(q.focal).toBeCloseTo(tall, 9); expect(q.yaw).toBeCloseTo(0, 12); }
  });
  it('is sharp on the same thing after it has swung', () => {
    const s = STORY[5], q = swung(s, 6, 0), d = s.aim.map((v, i) => v - s.eye[i]);
    expect(q.sharp).toBeCloseTo(dot(lookOf(q.yaw, q.pitch), d), 6); expect(q.eye).toBe(s.eye); expect(swung(s, 0, 0)).toBe(s);
  });
  it('the photo hangs beside the building, under his great eye, at the first stop of an upright window, goes up on the way to the second; in a wide one it hangs on the other side of the sign at both; and it is nowhere else moved', () => {
    const hangs = (at: number, upright: boolean) => hangsOn({ ...still(at), at }, upright);
    for (let p = 0; p <= LAST; p += 0.1) { const [right, down, end] = hangs(p, false); if (p < 3) { expect(end).toBe(1); expect(right).toBeGreaterThan(30); expect(down).toBe(-2); } else expect([right, down, end]).toEqual(faceShift(p)); }
    for (const p of [1, 2, 3, 5, 9]) expect(hangs(p, true)).toEqual(faceShift(p));
    let was = hangs(0, true)[1];
    expect(was - faceShift(0)[1]).toBeGreaterThan(12);
    for (let p = 0.02; p <= 1; p += 0.02) { const v = hangs(p, true)[1]; expect(v).toBeLessThanOrEqual(was); expect(was - v).toBeLessThan(0.6); was = v; }
  });
});

describe('a finger', () => {
  it('a swipe to the left goes on, to the right goes back; a tap, a slow drag and a swipe up or down are none', () => {
    expect([swipeOf(-120, 10, 200), swipeOf(120, -30, 300), swipeOf(-60, 0, 120)]).toEqual([1, -1, 1]);
    for (const [dx, dy, ms] of [[0, 0, 60], [-20, 3, 90], [-200, 0, 1500], [10, -300, 200], [-90, 120, 200], [60, 60, 200]]) expect(swipeOf(dx, dy, ms), `${dx} ${dy}`).toBe(0);
  });
  it('has press areas of 44 px (about-film-trail.test.ts: their look), over the home bar and under the words', () => {
    expect([PRESS, HOME]).toEqual([44, 22]);
    expect(css).toContain('@media (pointer: coarse) {\n  .film { --f-press: 44px; }\n}');
    const at = css.indexOf("A TABLET'S HANDS"), block = css.slice(at, css.indexOf('\n}\n', at));
    expect(at).toBeGreaterThan(css.indexOf('.f-cue { left: max(')); // (it has the last word)
    expect(block).toContain('.f-trail { --l: max(22px, env(safe-area-inset-left)); --b: max(22px, env(safe-area-inset-bottom)); }');
    expect(block).toContain('.f-cue.is-said { left: 50%; bottom: var(--f-foot); }');
    expect(css).toContain('.f-cue.is-said { left: max(50%, calc(var(--f-row) + 120px)); bottom: max(14px, env(safe-area-inset-bottom)); }'); // (on its side: beside the row, off the photo)
    expect(block).toContain('html.rvl-film { touch-action: none; overscroll-behavior: none; }');
    // (ten cars and the house on the row, and the sign alone beside its end, in the narrowest window that has the film)
    expect(HOME + 10 * PRESS + 92 + 8 + 38 + 22).toBeLessThan(COLUMN);
    for (const [w, h] of SIZES) {
      const f = tabletFrame(w, h, HEAD), pc = filmFrame(w, h, HEAD);
      for (const d of [1, 1.5, 2, 3]) expect((Math.round(2.2 * Math.max(f.u, 0.8) * d) / d) * 29, `${w} x ${h} at ${d}`).toBeLessThanOrEqual(ROW + 0.01);
      expect(f.foot).toBeGreaterThanOrEqual(HOME + ROW); expect(f.low - f.foot).toBeCloseTo(2.8 * f.sub, 9); expect(f.sub).toBeGreaterThanOrEqual(pc.sub); expect(f.subW).toBeLessThanOrEqual(0.9 * w); expect(f.u).toBe(pc.u);
    }
  });
  it('INITIATE CONTACT is at least 64 px of press area, its hand with it', () => {
    // (film.css, .f-signal: two lines of words, the sheet round them, and under it 34 of the hand's dots)
    expect(css).toMatch(/\.f-signal::after \{[^}]*top: 100%; height: calc\(var\(--dot, 4px\) \* 34\);/);
    for (const [w, h] of SIZES) {
      const f = tabletFrame(w, h, HEAD), k = (h / 2 / HALF / fitsFor(w, h, f)[LAST].wide) / 190, sheet = signalSize(k, f.u) * 2 * 0.86 + 44 * BOARD * f.u, hand = (Math.max(2, Math.round(4 * BOARD * f.u * 2)) / 2) * 34;
      expect(sheet + hand, `${w} x ${h}`).toBeGreaterThan(64);
    }
  });
});
