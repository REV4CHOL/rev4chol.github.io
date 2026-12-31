import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { openGaze } from '../src/about/film/gaze';
import { openRig, swell } from '../src/about/film/rig';
import { LAP_SECS, STARTS, lapAt } from '../src/about/film/story';
import { HUGS, eachShape, openBear, pushOf } from '../src/about/film/teddy';
import { FROM, HELD, MAST, PACE, PLACES, PLAIN, POST, RATE, REACHES, ROOF, SITS, SIX, STANDS, STEADY, TALL, calmAt, clear, heldAt, may, openLaps, sceneAt, toyAt, turnOf, type At, type Clip, type Scene, type Timed } from '../src/about/film/teddy-plan';
import sheet from '../src/about/film/teddy-sheet.json';
import { blocks, data, head, mids } from './film-solids';

/** THE BEAR ON THE GOD'S METAL HEAD (owner, 2026-12-31: "the bear is moving and playing at the BASE of the antenna, and GOD's metal head. Bear never play on
 *  the other head"; of three sizes: "A: Small"). */
const { names } = head.god, CROWN = names.indexOf('crown'), UP = [0, 0.86603, 0.5], AHEAD = [-0.70711, -0.35355, 0.61237], ALONG = [0.70711, -0.35355, 0.61237], corners = new Float32Array(data, head.meshes.god.P, head.meshes.god.vertices * 3);
const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
interface Shape { card: number; x: number; y: number; w: number; h: number; ox: number; oy: number; thing: boolean }
const shapesOf = (name: string, frame: number): Shape[] => { const all: Shape[] = []; eachShape(name, frame, (card, x, y, w, h, ox, oy, thing) => all.push({ card, x, y, w, h, ox, oy, thing })); return all; };
/** all there is of him in a scene, what he plays with too (walking, both of his turns) */
const allOf = (s: Scene): Shape[] => (s.heads ? [s.clip, `${s.clip}.b`] : [s.clip]).flatMap((n) => shapesOf(n, s.frame));
/** his laps are dealt (owner, 2026-12-31: "Randomise the bear's animation"): a good many of one visit's, and the first ones of many visits */
const BEATS: (readonly Timed[])[] = Array.from({ length: 60 }, (_, i) => STEADY(i)), VISITS: (readonly Timed[])[] = Array.from({ length: 300 }, (_, v) => openLaps(v * 7919 + 5)).flatMap((l) => [0, 1, 2, 3].map(l));
const acts = (r: readonly Timed[]): Timed[] => r.filter((b) => !b.way && b.clip !== 'down' && b.clip !== 'up');
const laps = 5 * LAP_SECS, every = function* (step = 1 / 48): Generator<number> { for (let t = FROM; t < FROM + laps + 1; t += step) yield t; };

describe('his place', () => {
  it('is the slab on the metal head and the mast on it, as they are baked', () => {
    const crown = blocks.flatMap((b, i) => (b.bone === CROWN ? [i] : []));
    expect(crown).toHaveLength(3);
    const top = [31.6, 357.2, 267.8], on = (i: number, w: number[]): number[] => Array.from({ length: 24 }, (_, v) => dot([0, 1, 2].map((r) => corners[(i * 24 + v) * 3 + r] - top[r]), w));
    expect(Math.max(...on(crown[0], UP))).toBeCloseTo(0, 0);
    expect(Math.max(...on(crown[0], AHEAD))).toBeCloseTo(ROOF[0], 0); expect(Math.max(...on(crown[0], ALONG))).toBeCloseTo(ROOF[1], 0);
    const mid = (w: number[]): number => on(crown[1], w).reduce((s, v) => s + v / 24, 0);
    expect(mid(AHEAD)).toBeCloseTo(MAST[0], 0); expect(mid(ALONG)).toBeCloseTo(MAST[1], 0);
    for (const [w, m] of [[AHEAD, MAST[0]], [ALONG, MAST[1]]] as const) for (const v of on(crown[1], w)) expect(Math.abs(v - m)).toBeLessThanOrEqual(POST);
    // (the mast with its lamp is about three of him)
    expect(Math.max(...on(crown[2], UP)) / TALL).toBeCloseTo(2.45, 0);
  });

  it('never leaves the roof, or comes near the black head beside it', () => {
    for (const t of every()) {
      const [a, l] = sceneAt(t).at;
      expect(Math.abs(a), `${t}`).toBeLessThan(ROOF[0] - 4); expect(l, `${t}`).toBeLessThan(ROOF[1] - 8); expect(l, `${t}`).toBeGreaterThan(-ROOF[1] + 30);
    }
  });

  // (owner, 2026-12-31: "bruh I see in the picture my bear is clipping thru the damn antenna. FIX / please dont let my bear no-clip pls")
  it('NOTHING OF HIM IS EVER IN THE MAST, from wherever one looks: his whole picture has room all round him, in every act and on every way', () => {
    /** half his width in this picture, from his feet to the farthest dot of it, the kite and the sparks and all */
    const half = (s: Scene): number => (TALL / SITS) * Math.max(...allOf(s).flatMap((q) => [Math.abs(q.ox), Math.abs(q.ox + q.w)]));
    let least = 1e9;
    for (const t of every()) { const s = sceneAt(t), free = clear(s.at) - half(s); least = Math.min(least, free); expect(free, `${t} ${s.clip} ${s.frame} ${s.at}`).toBeGreaterThan(0.3); }
    expect(least).toBeLessThan(3); // (and he does play at the mast)
    for (let t = -80; t < 80; t += 1) { const s = calmAt(t); expect(clear(s.at) - half(s), `calm ${t}`).toBeGreaterThan(0.3); }
  });

  it('and so it is with every act the die may deal him, in every place: none is done where it reaches farther than the mast is', () => {
    const half = (clip: Clip): number => (TALL / SITS) * Math.max(...sheet.clips[clip as 'hug'].flatMap((_, n) => shapesOf(clip, n)).flatMap((q) => [Math.abs(q.ox), Math.abs(q.ox + q.w)]));
    for (const c of [...SIX, ...PLAIN]) { expect(REACHES[c], c).toBeGreaterThanOrEqual(half(c)); expect(REACHES[c]! - half(c), c).toBeLessThan(0.2); }
    for (const r of VISITS) for (const b of r) if (acts([b]).length) { expect(PLACES.some((p) => p[0] === b.to[0] && p[1] === b.to[1])).toBe(true); expect(may(b.clip, b.to), `${b.clip} ${b.to}`).toBe(true); }
    // (and there is something for him to do in each, the wide ones not at the mast's foot)
    for (const p of PLACES) expect([...SIX, ...PLAIN].filter((c) => may(c, p)).length).toBeGreaterThan(4);
    for (const p of PLACES.filter((q) => clear(q) < 15)) for (const c of ['catch', 'kite', 'toast'] as const) expect(may(c, p)).toBe(false);
    // the ways between: what he may walk in any of them
    const walk = Math.max(...['waddle', 'waddle.b', 'run', 'run.b'].flatMap((n) => sheet.clips[n as 'hug'].flatMap((_, k) => shapesOf(n, k))).flatMap((q) => [Math.abs(q.ox), Math.abs(q.ox + q.w)])) * (TALL / SITS), ways = new Map<string, At[]>();
    for (const r of VISITS) for (const b of r) if (b.way) ways.set(JSON.stringify([b.from, b.way]), [b.from, ...b.way]);
    expect(ways.size).toBeLessThan(16);
    for (const w of ways.values()) for (let i = 1; i < w.length; i++) for (let u = 0; u <= 1; u += 0.02) expect(clear([w[i - 1][0] + (w[i][0] - w[i - 1][0]) * u, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * u]) - walk, JSON.stringify(w)).toBeGreaterThan(0.1);
  });

  it('and in nothing else of the god: not in the black head, not in a cube that floats about him, however the head turns and from wherever one looks', () => {
    const rig = openRig(names, mids), gaze = openGaze(Array.from({ length: 9 }, (_, i) => [Math.sin(i), 0.4, Math.cos(i)] as [number, number, number])), train = (t: number): number[] => [500 * Math.cos(t / 10), 120, 500 * Math.sin(t / 10)], slab = blocks.findIndex((b) => b.bone === CROWN), k = TALL / SITS;
    // (and every act he may be dealt in the places he is at just then, in one: how far they reach to a side, by their height)
    const reach = PLACES.map((p) => { const rows = new Map<number, number>(); for (const c of [...SIX, ...PLAIN]) if (may(c, p)) sheet.clips[c as 'hug'].forEach((_, n) => { for (const q of shapesOf(c, n)) for (const y of [-q.oy, -q.oy - q.h]) { const row = Math.round(y / 6) * 6; rows.set(row, Math.max(rows.get(row) ?? 0, Math.abs(q.ox), Math.abs(q.ox + q.w))); } }); return [...rows].map(([y, x]) => [x * k, y * k + 0.05]); });
    const there = [[0, 18], [0, 18], [0, 18], [10, 23], [20, 40], [15, 26], [24, 40], [33, 45], [41, 57]];
    let least = 1e9;
    for (let t = FROM; t < FROM + laps; t += 0.75) {
      rig.pose(t, (q) => gaze.follow(q, train), false);
      const m = rig.moves[CROWN], s = sceneAt(t), into = (t - FROM) % LAP_SECS, may_ = Math.round((t - FROM) / 0.75) % 4 ? [] : PLACES.map((_, i) => i).filter((i) => into > there[i][0] && into < there[i][1]), points = allOf(s).flatMap((q) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [(q.ox + (q.w * i) / 2) * k, 0.05 - (q.oy + (q.h * j) / 2) * k])));
      blocks.forEach((q, b) => {
        if (b === slab) return; // (he stands on that one)
        // the block in the roof's own ways: along his face, along his shoulders, up
        const own = rig.moves[q.bone], big = 1 + swell(q, rig.fronts), at = Array.from({ length: 24 }, (_, v) => {
          const p = [0, 1, 2].map((r) => q.mid[r] + (corners[(b * 24 + v) * 3 + r] - q.mid[r]) * big), w = [0, 1, 2].map((r) => own[r * 4] * p[0] + own[r * 4 + 1] * p[1] + own[r * 4 + 2] * p[2] + own[r * 4 + 3] - m[r * 4 + 3]), d = [0, 1, 2].map((c) => m[c] * w[0] + m[4 + c] * w[1] + m[8 + c] * w[2] - [31.6, 357.2, 267.8][c]);
          return [dot(d, AHEAD), dot(d, ALONG), dot(d, UP)];
        }), mid = [0, 1, 2].map((r) => at.reduce((n, v) => n + v[r] / 24, 0));
        if (Math.hypot(...mid) > 190) return;
        const sides = [0, 4, 8, 12, 16, 20].map((f) => { const [o, u, v] = [at[f], at[f + 1], at[f + 2]], e = u.map((x, i) => x - o[i]), g = v.map((x, i) => x - o[i]), n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], long = Math.hypot(...n) * (dot(n, mid) > dot(n, o) ? -1 : 1), way = n.map((x) => x / long); return [...way, dot(way, o)]; });
        for (let i = 0; i < 12; i++) { const c = Math.cos((i * Math.PI) / 6), sn = Math.sin((i * Math.PI) / 6); for (const [x, y] of points) least = Math.min(least, Math.max(...sides.map((n) => n[0] * (s.at[0] + c * x) + n[1] * (s.at[1] + sn * x) + n[2] * y - n[3]))); for (const w of may_) for (const [x, y] of reach[w]) least = Math.min(least, Math.max(...sides.map((n) => n[0] * (PLACES[w][0] + c * x) + n[1] * (PLACES[w][1] + sn * x) + n[2] * y - n[3]))); }
      });
      expect(least, `${t} ${s.clip} ${s.frame}`).toBeGreaterThan(0.3);
    }
    expect(least).toBeLessThan(4); // (the mast: he does play at it)
  });

  it('the cards of an act are painted each a hair before the last, all of them far less than the room he has at the mast', () => {
    for (const b of BEATS.flat()) for (let n = 0; n < (b.way ? 1 : b.long); n++) for (const { card } of shapesOf(b.clip, n % sheet.clips[b.clip as 'hug'].length)) { expect(pushOf(b.clip, card)).toBeGreaterThanOrEqual(card ? pushOf(b.clip, card - 1) + 0.005 : 0); expect(pushOf(b.clip, card) * TALL).toBeLessThan(b.clip === 'hug' ? 10 : 2); if (!SIX.includes(b.clip) && b.clip !== 'hug') expect(card).toBe(0); }
  });

  it('the little cube in his arms is before his tummy and behind his paws, and none of it reaches the mast', () => {
    const side = HELD.big * TALL, near = HELD.near * TALL;
    for (let u = 0; u <= 1; u += 0.01) { const { sway } = heldAt(u), deep = (side / 2) * (Math.cos(sway) + Math.sin(sway)); expect(near - deep).toBeGreaterThan(0); expect(near + deep).toBeLessThan(HUGS[1] * TALL); }
    const hugs = VISITS.flat().filter((b) => b.clip === 'hug'); expect(hugs.length).toBeGreaterThan(200);
    for (const b of hugs) { expect(b.toy).toBe(true); expect(clear(b.to)).toBeGreaterThan(HUGS[2] * TALL + 0.3); }
    expect(heldAt(0).big).toBe(0); expect(heldAt(0.5).big).toBe(1); expect(heldAt(1).big).toBe(0);
  });

  it('he stands on it however the head turns and nods: his feet are never off it', () => {
    const rig = openRig(names, mids), gaze = openGaze(Array.from({ length: 9 }, (_, i) => [Math.sin(i), 0.4, Math.cos(i)] as [number, number, number])), train = (t: number): number[] => [500 * Math.cos(t / 10), 120, 500 * Math.sin(t / 10)];
    let at: ArrayLike<number> = [], up: ArrayLike<number> = [];
    const bear = openBear((p, v) => { if (p === 'bear' && v.uAt) { at = [...(v.uAt as number[])]; up = [...(v.uY as number[])]; } }, {}, {}), VP = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1e4]);
    for (let t = FROM; t < FROM + laps; t += 1.7) {
      rig.pose(t, (q) => gaze.follow(q, train), false);
      const m = rig.moves[CROWN];
      bear.pose(lapAt(t), false, m, train(t), [0.8, 0.1, -0.5]); bear.solid({ uVP: VP });
      // back into the head's own space: a move is a turn and a place
      const d = [0, 1, 2].map((r) => at[r] - m[r * 4 + 3]), own = [0, 1, 2].map((c) => m[c] * d[0] + m[4 + c] * d[1] + m[8 + c] * d[2]).map((v, r) => v - [31.6, 357.2, 267.8][r]);
      expect(Math.abs(dot(own, UP)), `${t}`).toBeLessThan(0.05);
      expect(dot(up, [0, 1, 2].map((r) => m[r * 4] * UP[0] + m[r * 4 + 1] * UP[1] + m[r * 4 + 2] * UP[2]))).toBeCloseTo(1, 3);
    }
  });
});

describe('what he does', () => {
  it('fills the lap exactly; no act comes twice in a lap, nor twice running from one to the next', () => {
    for (const r of [...BEATS, ...VISITS]) {
      let at = 0; for (const b of r) { expect(b.at).toBeCloseTo(at, 6); at += b.long; } expect(at).toBeCloseTo(LAP_SECS * RATE, 6);
      const all = acts(r).map((b) => b.clip); expect(new Set(all).size, all.join()).toBe(all.length); expect(all.length).toBeGreaterThan(4);
      // (whole, from its first picture to its last)
      for (const b of acts(r)) expect(b.long, b.clip).toBe(b.clip === 'reach' ? 40 : sheet.clips[b.clip as 'hug'].length);
    }
    const all = BEATS.flatMap(acts).map((b) => b.clip); all.forEach((c, i) => { if (i) expect(c, `${i}`).not.toBe(all[i - 1]); });
  });

  // (owner, 2026-12-31: "About page: Randomise the bear's animation")
  it('is dealt anew for every lap and every visit: hardly two alike, each act about as often as another, and the film may open on any of his six', () => {
    const said = (r: readonly Timed[]): string => acts(r).map((b) => b.clip + b.to).join(), firsts = new Map<Clip, number>(), often = new Map<Clip, number>();
    expect(new Set(VISITS.map(said)).size / VISITS.length).toBeGreaterThan(0.8); expect(new Set(BEATS.map(said)).size).toBeGreaterThan(55);
    VISITS.forEach((r, i) => { const a = acts(r); if (i % 4 === 0) { const c = sceneAt(STARTS + 0.3, TALL, openLaps(Math.floor(i / 4) * 7919 + 5)).clip; firsts.set(c, (firsts.get(c) ?? 0) + 1); } for (const b of a) often.set(b.clip, (often.get(b.clip) ?? 0) + 1); });
    for (const c of SIX) expect(firsts.get(c), c).toBeGreaterThan(20);
    expect([...often.keys()].sort()).toEqual([...SIX, ...PLAIN].sort()); expect(Math.max(...often.values()) / Math.min(...often.values())).toBeLessThan(4);
    // the same visit has the same laps, asked in any order; the page rolls a number of its own, the checks do not
    const one = openLaps(77), two = openLaps(77); one(9); one(2); expect(one(5)).toEqual(two(5));
    expect(readFileSync('src/about/film/stage.ts', 'utf8')).toContain('pinned ? undefined : openLaps((Math.random() * 2 ** 32) >>> 0)');
  });

  // (owner, 2026-12-31: "give the bear some 3 special cute animations inside About page", and then all six of the six he was shown)
  it('two at least of the six acts he has for this roof are in every lap, and none of them in the next one too within a pair', () => {
    for (const r of [...BEATS, ...VISITS]) expect(acts(r).filter((b) => SIX.includes(b.clip)).length).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < BEATS.length; i += 2) { const [a, b] = [BEATS[i], BEATS[i + 1]].map((r) => new Set(acts(r).map((q) => q.clip).filter((c) => SIX.includes(c)))); for (const c of a) expect(b.has(c)).toBe(false); }
    for (const c of SIX) expect(sheet.clips[c as 'hug']).toHaveLength(96);
  });

  it('the last run of a lap is no race and no crawl: it takes what time is left, near his own pace', () => {
    for (const r of [...BEATS, ...VISITS]) { const b = r[r.length - 1], long = b.way!.reduce<[number, readonly number[]]>(([d, p], q) => [d + Math.hypot(q[0] - p[0], q[1] - p[1]), q], [0, b.from])[0], own = long / (PACE.run! * (TALL / SITS)); expect(b.long / own).toBeGreaterThan(0.85); expect(b.long / own).toBeLessThan(1.25); }
  });

  it('never jumps: from one picture to the next no more than a step of his run, over the laps\' seams too', () => {
    let was = sceneAt(FROM).at;
    for (const t of every()) { const { at } = sceneAt(t); expect(Math.hypot(at[0] - was[0], at[1] - was[1]), `${t}`).toBeLessThan(PACE.run! * (TALL / SITS) * 1.15); was = at; }
  });

  it('sits and stands only by sitting down and getting up', () => {
    const low = new Set<Clip>(['wave', 'peek', 'hug', 'doze', 'roll', 'catch', 'little', 'music', 'toast']), all = BEATS.flat();
    for (const r of VISITS) { expect(acts([r[0]]).length || ['down', 'run'].includes(r[0].clip)).toBeTruthy(); }
    for (const { clip, way } of all) if (!way && clip !== 'down' && clip !== 'up') expect(STANDS.has(clip), clip).toBe(!low.has(clip));
    all.forEach((b, i) => { const next = all[(i + 1) % all.length]; if (b.clip === 'down') expect(low.has(next.clip)).toBe(true); else if (low.has(b.clip)) expect(next.clip).toBe('up'); else expect(low.has(next.clip)).toBe(false); });
  });

  it('is where the lens can see him: at the edge as the film opens, by the mast while the lens is as high as the roof, over it as the lens passes, and at the edge behind', () => {
    VISITS.forEach((_, i) => {
      const own = openLaps(Math.floor(i / 4) * 7919 + 5), lap = i % 4, at = (t: number): At => sceneAt((t < FROM ? t + LAP_SECS : t) + lap * LAP_SECS, TALL, own).at;
      for (let t = STARTS; t < STARTS + 3.5; t += 0.5) expect(at(t)[0], `${i} ${t}`).toBeGreaterThan(60);
      for (let t = 8; t < 18; t += 0.5) { const [a, l] = at(t); expect(Math.hypot(a - MAST[0], l - MAST[1]), `${i} ${t}`).toBeLessThan(36); }
      for (const [t, before] of [[9, true], [17.8, false]] as const) expect(at(t)[0] > MAST[0], `${i} ${t}`).toBe(before);
      for (let t = 37; t < 42.3; t += 0.5) expect(at(t), `${i} ${t}`).toEqual([-67, 16]);
      for (let t = 31.5; t < 42.3; t += 0.5) expect(at(t)[0], `${i} ${t}`).toBeLessThan(-60);
    });
  });

  it('with MOTION OFF he sits and waves, on the same roof', () => {
    for (let t = -80; t < 80; t += 3) { const s = calmAt(t); expect([s.clip, s.frame, s.toy, s.heads]).toEqual(['wave', 20, -1, null]); expect(Math.abs(s.at[0])).toBeLessThan(ROOF[0]); }
  });

  it('his little cube comes from outside, is at his paw when he hops, and is gone at the end', () => {
    expect(toyAt(0).big).toBe(0); expect(toyAt(1).big).toBeLessThan(0.45); expect(toyAt(0.02).x).toBeGreaterThan(1);
    for (const u of [15 / 40, 35 / 40]) { const q = toyAt(u); expect(q.x).toBeLessThan(0.6); expect(q.y).toBeLessThan(1.5); expect(q.big).toBe(1); }
  });
});

describe('his pictures', () => {
  const png = readFileSync('public/content/film/teddy.png'), [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)], clips = sheet.clips as unknown as Record<string, (number | number[])[]>;
  it('belong to their sheet, and every one he asks for is there', () => {
    expect([w, h]).toEqual(sheet.size); expect(w).toBeLessThanOrEqual(1024); expect(h).toBeLessThanOrEqual(2048); expect(sheet.ink.length).toBeLessThan(64);
    // (he is in the page's script and in a phone's memory: one sheet, and few words about it)
    expect(gzipSync(readFileSync('src/about/film/teddy-sheet.json')).length).toBeLessThan(25000);
    expect(sheet.pics.length % 3).toBe(0); expect(sheet.looks.length % 4).toBe(0);
    for (let i = 0; i < sheet.looks.length; i += 4) { const [x, y, pw, ph] = sheet.looks.slice(i, i + 4); expect(x + pw).toBeLessThanOrEqual(w); expect(y + ph).toBeLessThanOrEqual(h); }
    for (let i = 0; i < sheet.pics.length; i += 3) expect(sheet.pics[i] * 4).toBeLessThan(sheet.looks.length);
    for (const t of every(1 / 24)) {
      const s = sceneAt(t);
      for (const n of s.heads ? [s.clip, `${s.clip}.b`] : [s.clip]) { const f = clips[n]?.[s.frame]; expect(f, `${n} ${s.frame}`).toBeDefined(); for (const i of typeof f === 'number' ? [f] : f) expect(i * 3).toBeLessThan(sheet.pics.length); }
    }
  });

  it('are three-quarter ones when he walks, towards us or away, never from the side; and he looks where he goes', () => {
    expect(Object.keys(clips).some((n) => /side/.test(n))).toBe(false);
    expect(turnOf([1, 0], [1, 0])).toEqual({ back: false, flip: false }); expect(turnOf([-1, 0], [1, 0]).back).toBe(true);
    expect(turnOf([0, 1], [1, 0])).toEqual({ back: false, flip: false }); expect(turnOf([0, -1], [1, 0])).toEqual({ back: false, flip: true });
  });

  it('come in three layers for the hug, so that his little cube is held between his tummy and his paws', () => {
    for (let n = 0; n < clips.hug.length; n++) { const cards = shapesOf('hug', n).map((q) => q.card); expect(new Set(cards)).toEqual(new Set([0, 1, 2])); }
  });

  it('are taken apart: he is one shape in each, and only what he plays with on this roof counts as a thing', () => {
    let most = 0;
    for (const n of Object.keys(clips)) clips[n].forEach((_, i) => {
      const all = shapesOf(n, i), he = all.filter((q) => !q.thing);
      most = Math.max(most, all.length); expect(he.length, `${n} ${i}`).toBeGreaterThan(0);
      if (SIX.includes(n as Clip)) { expect(he.filter((q) => q.w * q.h > 4500), `${n} ${i}`).toHaveLength(1); expect(he.length).toBeLessThanOrEqual(3); } else expect(all.some((q) => q.thing), `${n} ${i}`).toBe(false);
    });
    expect(most).toBeLessThanOrEqual(12); // (each is a draw)
  });
});
