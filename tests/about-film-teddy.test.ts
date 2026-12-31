import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { openGaze } from '../src/about/film/gaze';
import { openRig } from '../src/about/film/rig';
import { LAP_SECS, STARTS, lapAt } from '../src/about/film/story';
import { HUGS, openBear } from '../src/about/film/teddy';
import { BEATS, FROM, HELD, MAST, PACE, POST, RATE, ROOF, SITS, TALL, calmAt, clear, heldAt, sceneAt, toyAt, turnOf, type Clip, type Scene } from '../src/about/film/teddy-plan';
import sheet from '../src/about/film/teddy-sheet.json';
import { blocks, data, head, mids } from './film-solids';

/** THE BEAR ON THE GOD'S METAL HEAD (owner, 2026-12-31: "the bear is moving and playing at the BASE of the antenna, and GOD's metal head. Bear never play on
 *  the other head"; of three sizes: "A: Small"). */
const { names } = head.god, CROWN = names.indexOf('crown'), UP = [0, 0.86603, 0.5], AHEAD = [-0.70711, -0.35355, 0.61237], ALONG = [0.70711, -0.35355, 0.61237], corners = new Float32Array(data, head.meshes.god.P, head.meshes.god.vertices * 3);
const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const laps = BEATS.length * LAP_SECS, every = function* (step = 1 / 48): Generator<number> { for (let t = FROM; t < FROM + laps + 1; t += step) yield t; };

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
    const pics = sheet.pics as number[][], clips = sheet.clips as unknown as Record<string, (number | number[])[]>;
    /** half his width in this picture, from his feet to the farthest dot of it, drawn hearts and all */
    const half = (s: Scene): number => (TALL / SITS) * Math.max(...(s.heads ? [s.clip, `${s.clip}.b`] : [s.clip]).flatMap((n) => { const f = clips[n][s.frame]; return (typeof f === 'number' ? [f] : f).filter((i) => i >= 0).flatMap((i) => [Math.abs(pics[i][4]), Math.abs(pics[i][4] + pics[i][2])]); }));
    let least = 1e9;
    for (const t of every()) { const s = sceneAt(t), free = clear(s.at) - half(s); least = Math.min(least, free); expect(free, `${t} ${s.clip} ${s.frame} ${s.at}`).toBeGreaterThan(0.3); }
    expect(least).toBeLessThan(3); // (and he does play at the mast)
    for (let t = -80; t < 80; t += 1) { const s = calmAt(t); expect(clear(s.at) - half(s), `calm ${t}`).toBeGreaterThan(0.3); }
  });

  it('the little cube in his arms is before his tummy and behind his paws, and none of it reaches the mast', () => {
    const side = HELD.big * TALL, near = HELD.near * TALL;
    for (let u = 0; u <= 1; u += 0.01) { const { sway } = heldAt(u), deep = (side / 2) * (Math.cos(sway) + Math.sin(sway)); expect(near - deep).toBeGreaterThan(0); expect(near + deep).toBeLessThan(HUGS[1] * TALL); }
    const hugs = BEATS.flat().filter((b) => b.clip === 'hug'); expect(hugs.length).toBe(2);
    for (const b of hugs) { expect(b.toy).toBe(true); expect(clear(b.to)).toBeGreaterThan(HUGS[2] * TALL + 0.3); }
    expect(heldAt(0).big).toBe(0); expect(heldAt(0.5).big).toBe(1); expect(heldAt(1).big).toBe(0);
  });

  it('he stands on it however the head turns and nods: his feet are never off it', () => {
    const rig = openRig(names, mids), gaze = openGaze(Array.from({ length: 9 }, (_, i) => [Math.sin(i), 0.4, Math.cos(i)] as [number, number, number])), train = (t: number): number[] => [500 * Math.cos(t / 10), 120, 500 * Math.sin(t / 10)];
    let at: ArrayLike<number> = [], up: ArrayLike<number> = [];
    const bear = openBear((p, v) => { if (p === 'bear') { at = [...(v.uAt as number[])]; up = [...(v.uY as number[])]; } }, {}, {}), VP = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1e4]);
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
  it('fills the lap exactly, and no act comes twice running, from one lap to the next either', () => {
    for (const r of BEATS) { let at = 0; for (const b of r) { expect(b.at).toBeCloseTo(at, 6); at += b.long; } expect(at).toBeCloseTo(LAP_SECS * RATE, 6); }
    const acts = BEATS.flat().filter((b) => !b.way && b.clip !== 'down' && b.clip !== 'up').map((b) => b.clip);
    acts.forEach((c, i) => expect(c, `${i}`).not.toBe(acts[(i + 1) % acts.length]));
    expect(new Set(acts)).toEqual(new Set<Clip>(['reach', 'wave', 'peek', 'hug', 'doze', 'giggle', 'roll']));
  });

  it('the last run of a lap is no race and no crawl: it takes what time is left, near his own pace', () => {
    for (const r of BEATS) { const b = r[r.length - 1], long = b.way!.reduce<[number, readonly number[]]>(([d, p], q) => [d + Math.hypot(q[0] - p[0], q[1] - p[1]), q], [0, b.from])[0], own = long / (PACE.run! * (TALL / SITS)); expect(b.long / own).toBeGreaterThan(0.85); expect(b.long / own).toBeLessThan(1.25); }
  });

  it('never jumps: from one picture to the next no more than a step of his run, over the laps\' seams too', () => {
    let was = sceneAt(FROM).at;
    for (const t of every()) { const { at } = sceneAt(t); expect(Math.hypot(at[0] - was[0], at[1] - was[1]), `${t}`).toBeLessThan(PACE.run! * (TALL / SITS) * 1.15); was = at; }
  });

  it('sits and stands only by sitting down and getting up', () => {
    const low = new Set<Clip>(['wave', 'peek', 'hug', 'doze', 'roll']), all = BEATS.flat();
    all.forEach((b, i) => { const next = all[(i + 1) % all.length]; if (b.clip === 'down') expect(low.has(next.clip)).toBe(true); else if (low.has(b.clip)) expect(next.clip).toBe('up'); else expect(low.has(next.clip)).toBe(false); });
  });

  it('plays at the edge as the film opens, and at the mast while the lens is as high as the roof', () => {
    for (const lap of [0, 1]) {
      for (let t = STARTS; t < STARTS + 11; t += 0.25) expect(sceneAt(t + lap * LAP_SECS).at[0], `${t}`).toBeGreaterThan(60);
      for (let t = 8; t < 18; t += 0.25) { const [a, l] = sceneAt(t + (lap + 1) * LAP_SECS).at; expect(Math.hypot(a - MAST[0], l - MAST[1]), `${t}`).toBeLessThan(19); }
    }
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
    for (const [x, y, pw, ph] of sheet.pics) { expect(x + pw).toBeLessThanOrEqual(w); expect(y + ph).toBeLessThanOrEqual(h); }
    for (const t of every(1 / 24)) {
      const s = sceneAt(t);
      for (const n of s.heads ? [s.clip, `${s.clip}.b`] : [s.clip]) { const f = clips[n]?.[s.frame]; expect(f, `${n} ${s.frame}`).toBeDefined(); for (const i of typeof f === 'number' ? [f] : f) expect(i).toBeLessThan(sheet.pics.length); }
    }
  });

  it('are three-quarter ones when he walks, towards us or away, never from the side; and he looks where he goes', () => {
    expect(Object.keys(clips).some((n) => /side/.test(n))).toBe(false);
    expect(turnOf([1, 0], [1, 0])).toEqual({ back: false, flip: false }); expect(turnOf([-1, 0], [1, 0]).back).toBe(true);
    expect(turnOf([0, 1], [1, 0])).toEqual({ back: false, flip: false }); expect(turnOf([0, -1], [1, 0])).toEqual({ back: false, flip: true });
  });

  it('come in three layers for the hug, so that his little cube is held between his tummy and his paws', () => {
    for (const f of clips.hug) { expect(f).toHaveLength(3); for (const i of f as number[]) expect(i).toBeGreaterThanOrEqual(0); }
  });
});
