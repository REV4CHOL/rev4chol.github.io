import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { EYES, looks, openGaze, spotOf, type Eye } from '../src/about/film/gaze';
import { blocksOf, carrierOf, openRig } from '../src/about/film/rig';
import { HOLE, LAP_SECS, STORY, lapAt } from '../src/about/film/story';
import { read, type Head } from '../src/about/film/world';

/** THE GOD'S EYES (owner, 2026-12-30: "his eyes looking elsewhere around the universe, never at our train"), with the train's own way round him. */
type P = readonly number[];
const bytes = gunzipSync(readFileSync('public/content/film/world.bin')), long = bytes.readUInt32LE(0);
const head = JSON.parse(bytes.subarray(4, 4 + long).toString('utf8')) as Head, { ring, fr, base } = head;
const dot = (a: P, b: P): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], less = (a: P, b: P): number[] => a.map((v, i) => v - b[i]);
const unit = (a: P): number[] => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const cross = (a: P, b: P): number[] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const angle = (a: P, b: P): number => (Math.acos(Math.min(1, Math.max(-1, dot(a, b)))) * 180) / Math.PI;
/** a direction `off` radians from `n` towards `side` */
const tilted = (n: P, side: P, off: number): number[] => n.map((v, r) => v * Math.cos(off) + side[r] * Math.sin(off));
/** as `about`, `ride` and `inSky` of stage.ts */
const FORTH = dot(cross(ring.up, less(base, ring.c)), fr.ahead) > 0 ? 1 : -1;
function about(v: P, lap: number): number[] {
  const a = (lap * FORTH * Math.PI) / 180, u = ring.up, c = Math.cos(a), s = Math.sin(a), k = dot(u, v) * (1 - c), w = cross(u, v);
  return v.map((x, i) => x * c + w[i] * s + u[i] * k);
}
const placeAt = (lap: number): number[] => about(less(base, ring.c), lap).map((v, i) => v + ring.c[i]), train = (t: number): number[] => placeAt(lapAt(t));
function inSky(lap: number, d: P): number[] {
  const w = [fr.ahead, fr.up, fr.out].map((v) => about(v, lap));
  return unit([0, 1, 2].map((i) => w[0][i] * d[0] + w[1][i] * d[1] + w[2][i] * d[2]));
}
/** two clouds, five galaxies, the planet with its ring, the hole: as the sky has them */
const THINGS = [
  inSky(196, [0.62, 0.42, -0.72]), inSky(150, [0.9, 0.3, -0.25]), inSky(196, [0.12, 0.5, -0.86]), inSky(196, [0.52, 0.52, -0.68]),
  inSky(238, [0.7, 0.18, 0.62]), inSky(130, [0.95, 0.34, 0.12]), inSky(262, [0.92, 0.36, -0.3]), inSky(196, [0.7, 0.36, -0.5]), inSky(0, HOLE),
];
const LAPS = 3 * LAP_SECS, all = EYES.map((_, i) => i), toTrain = (from: P, t: number): number[] => unit(less(train(t), from));
const look = (i: number, t: number): ReturnType<typeof looks> => looks(i, t, train, THINGS);

/** HOW HE IS PAINTED: the drawing his baked eyes were made with, its iris `ox`, `oy` dots off the middle. Its rows run upwards. */
function drawn(e: Eye, ox: number, oy: number): { w: number; h: number; px: Uint32Array } {
  const res = 1.5, w = Math.ceil((e.rx + 4) * 2 * res), h = Math.ceil((e.ry + 4) * 2 * res), px = new Uint32Array(w * h);
  const r = e.lens ? e.rx * 0.72 : Math.min(e.rx * 0.62, e.ry * 0.88), g = Math.max(0.8, r * 0.16);
  const I = e.iris.map((n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  const put = (k: number, c: P): void => { px[k] = (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; };
  const inside = (X: number, Y: number, m: number): boolean => {
    const x = Math.abs(X) / (e.rx + m), y = Math.abs(Y) / (e.ry + m);
    return e.lens ? x ** 2 + y ** 2 <= 1 : x ** 1.7 + y ** 1.35 <= 1;
  };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = (i + 0.5) / res - e.rx - 4, Y = (j + 0.5) / res - e.ry - 4, k = (h - 1 - j) * w + i, x = X - ox, y = Y - oy, d = Math.hypot(x, y);
    if (inside(X, Y, 2.6)) put(k, [6, 6, 6]);
    if (e.lens) { if (inside(X, Y, 1.9)) put(k, [217, 203, 255]); if (inside(X, Y, 0.4)) put(k, [81, 71, 176]); }
    if (!inside(X, Y, 0)) continue;
    if (e.lens) put(k, Math.hypot(X - 0.07 * e.rx, Y - 0.1 * e.ry) <= e.rx * 0.88 ? [28, 26, 90] : [10, 10, 20]);
    else put(k, Y < -e.ry * 0.3 ? [183, 156, 255] : [241, 235, 255]);
    if (d > r) continue;
    put(k, I[1]);
    if (d > r - Math.max(0.9, r * 0.14)) put(k, I[0]);
    if (d < r * 0.7) put(k, y > r * 0.2 ? I[3] : I[2]);
    if (d > r * 0.5 && d < r * 0.84 && Math.floor(((Math.atan2(y, x) + Math.PI) / (2 * Math.PI)) * 16) % 2 === 0) put(k, I[1]);
    if (e.lens ? d <= r * 0.38 : Math.abs(x) / (r * 0.24 + 0.5) + Math.abs(y) / (r * 0.66 + 0.5) <= 1.12) put(k, [6, 6, 6]);
    if (Math.abs(x + r * 0.36) <= g && Math.abs(y + r * 0.4) <= g) put(k, [255, 255, 255]);
  }
  return { w, h, px };
}
const sum = (px: Uint32Array): number => px.reduce((h, v) => Math.imul(h ^ v, 16777619), 2166136261 | 0) >>> 0;

/** HIS BODY, as the engine moves it (rig.ts): where it carries a place of eye `i`'s (`k` 1) or turns a direction of its (`k` 0) */
const { head: whole, data } = read(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer), mesh = whole.meshes.god;
const corners = new Float32Array(data, mesh.P, mesh.vertices * 3), whose = new Uint16Array(data, mesh.B, mesh.vertices * 2), names = whole.god.names;
const { blocks, mids } = blocksOf(corners, whose, names.length);
const rig = openRig(names, mids), bone = EYES.map((e) => blocks[carrierOf(e.at, e.n, corners)].bone);
function carried(i: number, v: P, k: number): number[] {
  const m = rig.moves[bone[i]];
  return [0, 4, 8].map((r) => m[r] * v[0] + m[r + 1] * v[1] + m[r + 2] * v[2] + k * m[r + 3]);
}

describe('his eyes never look at the train', () => {
  it('keeps every open eye 32 degrees and more from it, for three laps, while his body carries them about', () => {
    const gaze = openGaze(THINGS);
    let least = 180, where = '', turned = 0;
    for (let t = 0; t < LAPS; t += 1 / 12) {
      rig.pose(t, (q) => gaze.follow(q, train), false);
      for (const i of all) {
        const l = look(i, t), d = carried(i, l.dir, 0), a = l.open > 0 ? angle(d, toTrain(carried(i, EYES[i].at, 1), t)) : 180;
        turned = Math.max(turned, angle(d, l.dir));
        if (a < least) { least = a; where = `eye ${i} at ${t.toFixed(2)} s`; }
      }
    }
    expect(least, where).toBeGreaterThan(32); expect(turned).toBeGreaterThan(8);
  });

  it('does not stare straight out of its plane while the train is before it: a painted eye that does looks at everybody', () => {
    let before = 0, straight = 0;
    for (let t = 0; t < LAPS; t += 0.25) for (const i of all) {
      if (dot(toTrain(EYES[i].at, t), EYES[i].n) < 0.2) continue;
      before++;
      if (look(i, t).open > 0 && angle(look(i, t).dir, EYES[i].n) < 14) straight++;
    }
    expect(before).toBeGreaterThan(3000); expect(straight / before).toBeLessThan(0.01);
  });

  it('turns his head slowly, after places 60 degrees and more from it, whether seen from his face or from the ring’s middle', () => {
    const gaze = openGaze(THINGS), face = [0, 1, 2].map((r) => EYES[10].at[r] / 2 + EYES[16].at[r] / 2);
    let least = 180, fastest = 0, was: P | null = null;
    for (let t = 0; t < LAPS; t += 0.05) {
      const d = gaze.follow(t, train);
      expect(Math.hypot(...d)).toBeCloseTo(1, 6);
      least = Math.min(least, angle(d, toTrain(face, t)), angle(d, toTrain(ring.c, t)));
      if (was) fastest = Math.max(fastest, angle(d, was) / 0.05);
      was = d;
    }
    expect(least).toBeGreaterThan(60); expect(fastest).toBeGreaterThan(2); expect(fastest).toBeLessThan(25);
  });

  it('turns it away from the train without motion too, wherever a stop has the train stand', () => {
    const gaze = openGaze(THINGS), face = [0, 1, 2].map((r) => EYES[10].at[r] / 2 + EYES[16].at[r] / 2);
    for (const { lap } of STORY) for (const t of [0, -0.35]) {
      const here = placeAt(lap);
      expect(angle(gaze.follow(t, () => here), unit(less(here, face))), `lap ${lap}`).toBeGreaterThan(60);
    }
  });
});

describe('his eyes are alive', () => {
  it('never lets a look last eight seconds', () => {
    let longest = 0, who = 0;
    for (const i of all) for (let t = 0; t < LAPS; t += 0.5) {
      const from = look(i, t).dir;
      let n = 0.25;
      while (n < 10 && angle(from, look(i, t + n).dir) < 5) n += 0.25;
      if (n > longest) { longest = n; who = i; }
    }
    expect(longest, `eye ${who}`).toBeLessThan(8);
  });

  it('blinks each eye every few seconds, seldom two at once', () => {
    const steps = Math.floor(LAPS * 24);
    let two = 0;
    const shut = all.map(() => [] as number[]);
    for (let f = 0; f < steps; f++) {
      let n = 0;
      for (const i of all) {
        if (look(i, (f + 0.5) / 24).open > 0) continue;
        const s = shut[i];
        n++;
        if (!s.length || f - s[s.length - 1] > 12) s.push(f); else s[s.length - 1] = f;
      }
      if (n > 1) two++;
    }
    for (const i of all) {
      const gaps = shut[i].slice(1).map((f, k) => (f - shut[i][k]) / 24);
      expect(Math.max(...gaps), `eye ${i}`).toBeLessThan(12.5);
      expect(gaps.length, `eye ${i}`).toBeGreaterThan(18); expect(gaps.length, `eye ${i}`).toBeLessThan(60);
    }
    expect(two / steps).toBeLessThan(0.02);
  });

  it('turns all nineteen to one thing every 25 to 40 seconds, holds it four to six, and parts them', () => {
    /** where the eye can look nearest to a thing: 40 degrees off its own line at most */
    const nearest = (e: Eye, d: P): P => (angle(d, e.n) <= 40 ? d : tilted(e.n, unit(d.map((v, r) => v - e.n[r] * dot(d, e.n))), (40 * Math.PI) / 180));
    /** (an iris stands on whole texels: of a small eye's way there are few) */
    const fine = EYES.map((e) => 1 + 30 / (Math.min(e.rx, e.ry) * 0.48)), best = THINGS.map((d) => EYES.map((e) => nearest(e, d)));
    const held: { from: number; to: number }[] = [];
    for (let t = 0; t < LAPS + 20; t += 0.125) {
      const dirs = all.map((i) => look(i, t).dir), one = THINGS.some((_, k) => all.every((i) => angle(dirs[i], best[k][i]) < fine[i]));
      if (one) { const l = held[held.length - 1]; if (l && t - l.to < 0.2) l.to = t; else held.push({ from: t, to: t }); }
    }
    expect(held.length).toBeGreaterThan(5); expect(held[0].from).toBeLessThan(11);
    for (const h of held) { expect(h.to - h.from).toBeGreaterThan(3.8); expect(h.to - h.from).toBeLessThan(6.2); }
    for (let k = 1; k < held.length; k++) { const gap = held[k].from - held[k - 1].from; expect(gap).toBeGreaterThan(24.5); expect(gap).toBeLessThan(40.5); }
  });

  it('looks in many directions at any other time', () => {
    for (const t of [14, 24, 50, 58, 90]) {
      const at = all.map((i) => spotOf(i, look(i, t).dir)).map(([x, y], i) => [x / EYES[i].rx, y / EYES[i].ry]);
      expect(Math.max(...at.flatMap((a) => at.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))), `at ${t} s`).toBeGreaterThan(0.6);
    }
  });
});

describe('the sheet of his eyes', () => {
  it('is the same picture at the same moment, whatever came before, whichever function says where the train is', () => {
    const a = openGaze(THINGS), b = openGaze(THINGS), other = (t: number): number[] => placeAt(lapAt(t) + 90);
    for (let t = 0; t < 8; t += 1 / 60) a.tick(t, train, false);
    // (99 s of the other way plans the acts that come after 33, 61 and 70 s of this one)
    for (const t of [33.3, 5, 61.2, 70.5, 140, 12.7]) {
      a.tick(t, (q) => train(q), false);
      b.tick(99, other, false); b.tick(3, train, true); b.tick(t, train, false);
      expect(Buffer.compare(a.px, b.px), `at ${t} s`).toBe(0);
    }
  });

  it('is drawn as the baked eyes were: the drawing here gives their very texels', () => {
    // (the checksums were read once from the sheet those eyes were baked on; the ten whose places survive the rounding to a thousandth of a dot)
    const baked: Record<number, number> = {
      3: 1005526636, 5: 3719457854, 6: 4181679706, 8: 4111817151, 11: 2892392759, 12: 1264873087, 14: 2981547811,
      16: 1857151585, 17: 3536677532, 18: 3308810760,
    };
    for (const [n, is] of Object.entries(baked)) {
      const e = EYES[+n], to = unit(less(base.map((v, i) => v + 30 * fr.up[i]), e.at)), c = (d: P): number => Math.min(1, Math.max(-1, dot(to, d) * 1.5));
      expect(sum(drawn(e, c(e.u) * e.rx * (e.lens ? 0.16 : 0.36), c(e.v) * e.ry * (e.lens ? 0.16 : 0.1)).px), `eye ${n}`).toBe(is);
    }
  });

  it('paints every open eye as that drawing does, for whatever it looks at', () => {
    const gaze = openGaze(THINGS), seen = new Set<number>();
    for (let t = 0.4; t < 90; t += 1.7) {
      gaze.tick(t, train, false);
      const sheet = new Uint32Array(gaze.px.buffer);
      for (const i of all) {
        const l = look(i, t), e = EYES[i], [x, y] = spotOf(i, l.dir);
        // (beyond the end of its way, by a texel, the place cannot be read back; a lens's iris goes farther than it did, and the ring of its glass cuts it)
        if (l.open < 1 || angle(l.dir, e.n) > 39.5 || (e.lens && Math.hypot(x, y) / 1.5 > e.rx * 0.18)) continue;
        const { w, h, px } = drawn(e, x / 1.5, y / 1.5), r = gaze.rects[i];
        let off = 0;
        for (let j = 0; j < h; j++) for (let c = 0; c < w; c++) if (sheet[(r.y + j) * gaze.w + r.x + c] !== px[j * w + c]) off++;
        expect([r.w, r.h]).toEqual([w, h]); expect(off, `eye ${i} at ${t.toFixed(1)} s, iris ${x}, ${y}`).toBeLessThan(4); seen.add(i);
      }
    }
    expect(seen.size).toBe(EYES.length);
  });

  it('paints only what changed, at most 24 pictures a second', () => {
    const gaze = openGaze(THINGS);
    expect(gaze.tick(0, train, false)).toHaveLength(EYES.length);
    let painted = 0;
    for (let f = 1; f < 60 * 60; f++) {
      const n = gaze.tick(f / 60, train, false).length;
      if (Math.floor(f / 2.5 + 1e-6) === Math.floor((f - 1) / 2.5 + 1e-6)) expect(n).toBe(0);
      painted += n;
    }
    expect(painted / 60).toBeGreaterThan(10); expect(painted / 60).toBeLessThan(90);
  });

  it('lies on no other eye, on a sheet that is small', () => {
    const { w, h, rects, px } = openGaze(THINGS);
    expect(px.length).toBe(w * h * 4); expect(w * h * 4).toBeLessThan(700_000);
    rects.forEach((a, i) => {
      expect(a.x + a.w).toBeLessThanOrEqual(w); expect(a.y + a.h).toBeLessThanOrEqual(h);
      for (const b of rects.slice(i + 1)) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false);
    });
  });

  it('puts the quads where the baked ones stand', () => {
    const { pieces, rects } = openGaze(THINGS), m = head.meshes.eyes, data = bytes.buffer.slice(bytes.byteOffset + 4 + long, bytes.byteOffset + bytes.length);
    const P0 = new Float32Array(data, m.P, m.vertices * 3), N0 = new Int8Array(data, m.N, m.vertices * 4);
    // (the twentieth, there and here, is the grille of the metal head: no eye)
    expect(pieces.quads).toBe(20); expect(m.quads).toBe(20);
    for (let v = 0; v < 20 * 4; v++) {
      for (let r = 0; r < 3; r++) {
        expect(Math.abs(pieces.P[v * 3 + r] - P0[v * 3 + r]), `eye ${v >> 2}`).toBeLessThan(0.4);
        expect(Math.abs(pieces.N[v * 4 + r] - N0[v * 4 + r])).toBeLessThan(2);
      }
      expect(pieces.N[v * 4 + 3]).toBe(0); expect([pieces.B[v * 2], pieces.B[v * 2 + 1]]).toEqual([1, 5090]);
      const { x, y, w, h } = rects[v >> 2], c = v & 3;
      expect(pieces.T[v * 2]).toBeCloseTo(c === 1 || c === 2 ? x + w : x, 1); expect(pieces.T[v * 2 + 1]).toBeCloseTo(c > 1 ? y + h : y, 1);
    }
  });

  it('has the grille of the metal head, texel for texel', () => {
    const { px, w, rects } = openGaze(THINGS), r = rects[19], sheet = new Uint32Array(px.buffer), cut = new Uint32Array(r.w * r.h);
    for (let j = 0; j < r.h; j++) cut.set(sheet.subarray((r.y + j) * w + r.x, (r.y + j) * w + r.x + r.w), j * r.w);
    expect([rects.length, r.w, r.h, sum(cut)]).toEqual([20, 120, 90, 3578346917]);
  });

  it('is one still look without motion, away from wherever the train then stands', () => {
    for (const lap of [...STORY.map((q) => q.lap), 30, 150, 270, 300, 315, 330]) {
      const gaze = openGaze(THINGS), here = placeAt(lap), stands = (): number[] => here;
      expect(gaze.tick(0, stands, true)).toHaveLength(19);
      const px = gaze.px.slice();
      for (const t of [0.5, 9, 70]) expect(gaze.tick(t, stands, true)).toHaveLength(0);
      expect(Buffer.compare(px, gaze.px)).toBe(0);
      // (read off the sheet: which drawing of the eye it is; small eyes, whose places are few)
      const sheet = new Uint32Array(gaze.px.buffer);
      rig.pose(0, (q) => gaze.follow(q, stands), true);
      for (const i of [6, 12, 14]) {
        const e = EYES[i], r = gaze.rects[i], tried = new Map<string, P>();
        for (let a = 0; a <= 40; a += 2) for (let q = 0; q < 48; q++) {
          const s = (q * Math.PI) / 24, d = tilted(e.n, e.u.map((v, c) => v * Math.cos(s) + e.v[c] * Math.sin(s)), (a * Math.PI) / 180);
          if (!tried.has(String(spotOf(i, d)))) tried.set(String(spotOf(i, d)), d);
        }
        const like = [...tried].filter(([at]) => {
          const [x, y] = at.split(',').map(Number), { px: p } = drawn(e, x / 1.5, y / 1.5);
          let off = 0;
          for (let j = 0; j < r.h; j++) for (let c = 0; c < r.w; c++) if (sheet[(r.y + j) * gaze.w + r.x + c] !== p[j * r.w + c]) off++;
          return off < 4;
        });
        expect(like, `eye ${i}, lap ${lap}`).toHaveLength(1); 
        expect(angle(carried(i, like[0][1], 0), unit(less(here, carried(i, e.at, 1)))), `eye ${i}, lap ${lap}`).toBeGreaterThan(32);
      }
    }
  });
});
