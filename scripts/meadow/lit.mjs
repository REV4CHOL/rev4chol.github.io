// THE BLACK HOLE'S LIGHT ON THE MEADOW AND ITS LAKE (owner, 2026-12-30: "I want the meadow land and lake to also have this kind
// of lighting. Of course the light still comes from the black hole, affecting the meadow land"). It is painted into the two
// pictures as they are baked, so the page pays nothing for it. The hole stands far behind the meadow and to its right: the
// ground is lightest by its far right side and goes into the night toward the films; what stands lays a long shadow toward
// the lower left; a crown, a roof, a rim that is turned to the hole burns violet white. A lamp, a window, a fire keep their own.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const soft = (v, a, b) => { const q = clamp((v - a) / (b - a)); return q * q * (3 - 2 * q); };

/** THE LOOK (of three the owner took "B: Cinema"). air: the night's own light; key: the hole's; rim: an edge turned to it; pale: how
 *  much of a colour the night takes; dark: a shadow */
const Q = { air: 0.31, key: 0.92, rim: 1, pale: 0.32, dark: 0.8 };
const AIR = [0.52, 0.66, 1.1], KEY = [0.9, 0.88, 1.16], RIM = [226, 214, 255];
/** the way to the hole on the picture (y down), and a shadow's way over the ground, px a px of height */
const TO = [0.8, -0.6], CAST = [-1.05, 0.56];

/** a colour under `level` of the hole's light, with `rim` of an edge's */
function under(c, level, rim) {
  const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  return c.map((v, i) => {
    const own = v + (l * [0.72, 0.8, 1.45][i] - v) * Q.pale, lit = own * (Q.air * AIR[i] + Q.key * KEY[i] * level);
    return clamp(lit + (RIM[i] - lit) * rim, 0, 255);
  });
}
/** ITS OWN LIGHT, by figure: boxes of its picture (x, y, x, y) and the colours in them that shine there, some of them in another
 *  colour (a pane is the city's gold by night) */
const hex = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const ALL = [0, 0, 999, 999], LIME = { c8ff00: 'c8ff00' };
const GLOWS = {
  houseboiler: [[[70, 138, 110, 176], { f7e6a8: 'f7e6a8', ff8a6a: 'ff8a6a', ffe0d2: 'ffe0d2', ff8a96: 'ff8a6a', ff2e63: 'ff2e63', ffffff: 'fff2c4' }], [ALL, { e4f2a4: 'ffd566', f7fbd6: 'ffe592', a8b56c: 'dfa32a' }], [[0, 100, 30, 170], LIME]],
  treeoak: [[[0, 46, 75, 82], LIME]],
  ...Object.fromEntries(['lamppost', 'firefly', 'fisher', 'clockbird', 'jetty', 'roboangler', 'robokoi', 'robosardine', 'eel', 'sheep'].map((f) => [f, [[ALL, LIME]]])),
};
const glows = (fig, c, x, y) => {
  const key = c.map((v) => v.toString(16).padStart(2, '0')).join('');
  for (const [[x0, y0, x1, y1], to] of GLOWS[fig] ?? []) if (to[key] && x >= x0 && y >= y0 && x < x1 && y < y1) return hex(to[key]);
  return null;
};
const WET = new Set(['ray', 'eel', 'roboangler', 'turtle', 'koi', 'robokoi', 'lakejelly', 'robosardine', 'minnow', 'octopus']);
const FLAT = new Set(['ripple', 'lilypad', 'jetty']);

/** one frame of a figure, in place. `at(x, y)`: where its px begins in `data`; `dx`, `dy`: where the frame stands in its figure's box */
export function litFrame(data, w, h, at, fig, dx, dy) {
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[at(x, y) + 3] > 127;
  const deep = clamp(h * 0.13, 2.2, 15), wet = WET.has(fig), out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!solid(x, y)) continue;
    const i = at(x, y), c = [data[i], data[i + 1], data[i + 2]];
    const own = glows(fig, c, x + dx, y + dy);
    if (own) { out.push([i, own]); continue; }
    let thick = 0;
    for (let s = 1; s < 46; s++) if (solid(Math.round(x + TO[0] * s), Math.round(y + TO[1] * s))) thick++;
    let nx = 0, ny = 0;
    for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) if (!solid(x + k, y + j)) { nx += k; ny += j; }
    const n = Math.hypot(nx, ny) || 1, turned = (nx * TO[0] + ny * TO[1]) / n;
    const edge = !solid(x + 1, y) || !solid(x, y - 1), second = !edge && (!solid(x + 2, y) || !solid(x, y - 2));
    let level = FLAT.has(fig) ? 0.55 : wet ? 0.35 : 0.1 + 0.95 * Math.exp(-thick / deep);
    level = Math.round(level * 6) / 6; // (bands, no dots: an animated sheet of dots is three times the file)
    const rim = wet || FLAT.has(fig) || h < 12 ? 0 : (edge ? 1 : second ? 0.45 : 0) * soft(turned, 0.05, 0.5) * Q.rim * (h < 32 ? 0.6 : 1);
    out.push([i, under(c, level, Math.round(rim * 4) / 4)]);
  }
  for (const [i, c] of out) for (let k = 0; k < 3; k++) data[i + k] = c[k];
}

/** the ground's colours in place. `shape(fig)`: its first frame as { w, h, ax, ay, solid(x, y) } */
export function litGround(M, g, shape) {
  const { W, H, OX, OY, LP, LQ } = M, { rgb, kind, depth, SOLID, LAKE, FACE_RIGHT, FACE_LEFT } = g;
  const shadow = new Float32Array(W * H);
  for (const s of M.standing()) {
    const f = shape(s.fig);
    if (!f || f.h < 20 || FLAT.has(s.fig)) continue;
    const tall = f.ay, reach = Math.ceil(tall * CAST[1]);
    for (let j = 0; j <= reach; j++) for (let k = -Math.ceil(tall * -CAST[0]) - f.ax; k < f.w; k++) {
      const up = j / CAST[1], X = s.x + k, Y = s.y + j, fx = Math.round(f.ax + k - up * CAST[0]), fy = Math.round(f.ay - up);
      if (X < 0 || Y < 0 || X >= W || Y >= H || !f.solid(fx, fy)) continue;
      const i = Y * W + X;
      shadow[i] = Math.max(shadow[i], 1 - 0.45 * (up / tall));
    }
  }
  // the practicals' own small pools: the lamp's, the fire's, the lit door's
  const pools = [];
  for (const s of M.standing()) {
    if (s.fig === 'lamppost') pools.push([s.x + 1, s.y + 1, 30, 14, [200, 255, 0], 0.34]);
    if (s.fig === 'houseboiler') pools.push([s.x + 6, s.y + 34, 40, 17, [255, 138, 90], 0.42], [s.x - 46, s.y + 14, 30, 13, [255, 200, 90], 0.3]);
  }
  const glitter = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, k = kind[i];
    if (!k) continue;
    const dx = (x + 0.5 - OX) / 2, dy = y + 0.5 - OY, p = dx + dy, qq = dy - dx, b = bayer(x, y);
    const near = M.reaches(clamp(p, 0, LP), clamp(qq, 0, LQ)), hid = shadow[i] > 0.02 ? shadow[i] : 0;
    let level = near * (1 - Q.dark * hid * (k === LAKE ? 0.6 : 1));
    if (k === FACE_RIGHT) level = 0.42 * near; else if (k === FACE_LEFT) level = 0.05;
    else if (k === SOLID && qq >= LQ - 1) level = 0.2; else if (k === SOLID && p >= LP - 1) level = 0.4 * near;
    level = Math.round(level * 7 + b * 0.45) / 7;
    let rim = 0;
    if (qq < 1.6 && qq >= 0 && p > 2) rim = Q.rim * 0.8; // (the far right edge burns)
    let c = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]];
    if (k === LAKE) { // (water shows the night, and the hole's light as a road of dashes toward us)
      const d = depth[i];
      c = c.map((v, n) => v * (1 - 0.34 * d) * [0.72, 0.62, 0.86][n]);
      const along = (LQ - qq) / LQ, mid = LP * (0.60 - 0.10 * (1 - along)), wide = LP * (0.05 + 0.10 * (1 - along));
      const road = Math.exp(-(((p - mid) / wide) ** 2)) * (1 - 0.8 * hid);
      glitter[i] = road;
      const cell = M.hash(Math.floor((x + (y >> 1) * 5) / 7), y >> 1, 121), on = (((x + (y >> 1) * 5) % 7) + 7) % 7 < 2 + cell * 7;
      if (!(y & 1) && on && cell < road * 0.62) rim = Q.rim * (0.22 + 0.42 * road);
    }
    const o = under(c, level, Math.round(rim * 8) / 8);
    if (k !== LAKE) for (const [x0, y0, rx, ry, hue, strong] of pools) {
      const r = Math.hypot((x - x0) / rx, (y - y0) / ry);
      if (r < 1) { const a = Math.round(((1 - r) ** 1.2 * strong + b * 0.08) * 8) / 8; if (a > 0) for (let n = 0; n < 3; n++) o[n] += a * (rgb[i * 3 + n] * 0.5 + 60) * hue[n] / 255; }
    }
    for (let n = 0; n < 3; n++) rgb[i * 3 + n] = clamp(o[n], 0, 255);
  }
  return { glitter };
}

/** A picture in as many colours as a palette holds: the two that cost least become one, until they are few enough. `kept`: his
 *  lamps' and the panes' own, which stay as they are */
export function fewer(data, most = 255) {
  const count = new Map(), key = (i) => (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]) { const k = key(i); count.set(k, (count.get(k) ?? 0) + 1); }
  const own = new Set(Object.values(GLOWS).flat().flatMap(([, to]) => Object.values(to)).map((h) => parseInt(h, 16)));
  let all = [...count].map(([k, n]) => ({ c: [k >> 16, (k >> 8) & 255, k & 255], n: own.has(k) ? 1e9 : n, of: [k] }));
  const cost = (a, b) => ((a.c[0] - b.c[0]) ** 2 * 2 + (a.c[1] - b.c[1]) ** 2 * 4 + (a.c[2] - b.c[2]) ** 2) * Math.min(a.n, b.n);
  const best = (a) => { let k = -1, least = Infinity; all.forEach((b, i) => { if (b !== a) { const v = cost(a, b); if (v < least) { least = v; k = i; } } }); a.to = all[k]; a.least = least; };
  all.forEach(best);
  while (all.length > most) {
    const a = all.reduce((x, y) => (y.least < x.least ? y : x)), b = a.to, big = a.n >= b.n ? a : b, n = a.n + b.n;
    const sum = { c: big.n >= 1e9 ? big.c : a.c.map((v, i) => (v * a.n + b.c[i] * b.n) / n), n, of: [...a.of, ...b.of] };
    all = all.filter((x) => x !== a && x !== b);
    all.push(sum);
    all.forEach((x) => { if (x === sum || x.to === a || x.to === b) best(x); else { const v = cost(x, sum); if (v < x.least) { x.least = v; x.to = sum; } } });
  }
  const to = new Map(all.flatMap(({ c, of }) => of.map((k) => [k, c.map(Math.round)])));
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]) data.set(to.get(key(i)), i);
}
