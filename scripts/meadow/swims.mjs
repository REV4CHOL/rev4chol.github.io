// WHERE EVERYTHING SWIMS. Every swimmer gets a loop of its own that keeps clear of the boat and the hook, of the film
// that lies over the lake's front left corner, of the moments of the whale and the leapers, of the plants, the octopus,
// and of one another. Found by a seeded search, so the same lake comes out every time; the site only plays the result
// (src/works/meadow/scene.json).
const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const stream = (seed) => { let t = seed; return () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };

/** M: src/works/meadow/plan.ts. figures: the sheet's map. Returns { loops, left, each }: `left`, what still overlaps. */
export function solveSwims(M, figures, { seed = 7, tries = 4000, rounds = 4 } = {}) {
  const { LP, LQ, DAY, shore, lap, BOAT_AT, LEAPS, WHALE, OCTOPUS, JETTY, WATER_PLANTS } = M;
  const P = (x) => x * LP, Q = (y) => y * LQ;
  const box = (n) => { const f = figures[n]; return [-f.anchor[0], -f.anchor[1], f.w - f.anchor[0], f.h - f.anchor[1]]; };
  const tight = (n) => box(n).map((v) => v * 0.8);
  const round = (n, p, q, pad = 0) => { const b = box(n), x = p - q, y = (p + q) / 2; return [x + b[0] + pad, y + b[1] + pad, x + b[2] - pad, y + b[3] - pad]; };
  const X = BOAT_AT[0] - BOAT_AT[1], Y = (BOAT_AT[0] + BOAT_AT[1]) / 2;
  const fixed = [
    { rect: [X - 82, Y - 106, X + 52, Y + 30], w: 6 }, { rect: [X - 80, Y - 4, X - 22, Y + 40], w: 5 }, { rect: [X - 60, Y + 8, X + 66, Y + 82], w: 1.2, from: 250, to: 30 },
    { rect: round('octopus', P(OCTOPUS[0]), Q(OCTOPUS[1]), -6), w: 3 }, { rect: round('jetty', P(JETTY[0]), JETTY[1], 4), w: 2 },
    { rect: round('whale', P(WHALE[0]), Q(WHALE[1])), w: 14, from: WHALE[2] - 2, to: WHALE[2] + 42 },
    ...LEAPS.map(([x, y, t]) => ({ rect: round('leaper', P(x), Q(y), -4), w: 20, from: t - 2, to: t + 22 })),
    ...WATER_PLANTS.map(([f, x, y]) => ({ rect: round(f, P(x), Q(y), 3), w: 2 })),
  ];
  // three waters: the left bay, the front by the films, the right side under the house (from p, to p, from q, to q)
  const LEFT = [0.05, 0.4, 0.6, 0.87], RIGHT = [0.6, 0.96, 0.55, 0.82], ANY = [0.05, 0.95, 0.55, 0.95];
  const specs = [
    { name: 'sardines', box: [-26, -17, 26, 17], rp: [22, 46], rq: [14, 30], laps: 2, zone: LEFT }, { name: 'ray', box: tight('ray'), rp: [24, 60], rq: [10, 24], laps: 1, zone: [0.45, 0.68, 0.7, 0.95] },
    { name: 'turtle', box: tight('turtle'), rp: [18, 36], rq: [12, 26], laps: 1, zone: LEFT }, { name: 'eel', box: tight('eel'), rp: [22, 46], rq: [12, 26], laps: 1, zone: RIGHT },
    { name: 'roboangler', box: tight('roboangler'), rp: [18, 42], rq: [12, 26], laps: 1, zone: RIGHT }, { name: 'minnows', box: [-20, -13, 20, 13], rp: [20, 46], rq: [12, 26], laps: 2, zone: RIGHT },
    { name: 'koi', box: tight('koi'), rp: [18, 38], rq: [10, 22], laps: 1, zone: RIGHT }, { name: 'koi2', box: tight('koi'), rp: [14, 30], rq: [8, 20], laps: 1, zone: ANY },
    { name: 'robokoi', box: tight('robokoi'), rp: [18, 40], rq: [8, 20], laps: 2, zone: [0.45, 0.92, 0.72, 0.95] }, { name: 'jelly', box: tight('lakejelly'), rp: [5, 9], rq: [4, 7], laps: 1, zone: RIGHT },
  ];
  const T = Array.from({ length: 48 }, (_, i) => i / 48), r = stream(seed), put = new Map();
  const rects = (s) => T.map((t) => { const [p, q] = lap(s, t), x = p - q, y = (p + q) / 2; return [x + s.box[0], y + s.box[1], x + s.box[2], y + s.box[3]]; });
  const wet = (s) => T.every((t) => { const [p, q] = lap(s, t), u = -s.box[1] * 0.9; return p > 14 && p < LP - 14 && q < LQ - 12 && q > shore(p) + 17 && q - u > shore(Math.max(0, p - u)) + 8; });
  const cost = (s, R, best) => {
    let c = 0; const own = (s.box[2] - s.box[0]) * (s.box[3] - s.box[1]);
    for (let i = 0; i < T.length; i++) {
      const f = T[i] * DAY, [p, q] = lap(s, T[i]);
      if (p < LP * 0.47 && q > LQ * 0.88) c += 2;
      for (const x of fixed) if (x.from === undefined || (x.from <= x.to ? f >= x.from && f < x.to : f >= x.from || f < x.to)) c += (x.w * over(R[i], x.rect)) / own;
      for (const [n, o] of put) if (n !== s.name) c += (2.6 * over(R[i], o.R[i])) / Math.min(own, o.own);
      if (c > best) return c;
    }
    return c;
  };
  let left = 0;
  for (let k = 0; k < rounds; k++) {
    left = 0;
    for (const spec of specs) {
      let take = put.get(spec.name) ?? null, best = take ? cost(take.s, take.R, Infinity) : Infinity;
      const between = ([a, b]) => a + r() * (b - a), within = (a, b) => a + (b - a) * r();
      for (let i = 0; i < tries && best > 0.01; i++) {
        const s = { ...spec, rp: between(spec.rp), rq: between(spec.rq), cp: LP * within(spec.zone[0], spec.zone[1]), cq: LQ * within(spec.zone[2], spec.zone[3]), ph: r(), dir: r() < 0.5 ? 1 : -1 };
        if (!wet(s)) continue;
        const R = rects(s), c = cost(s, R, best);
        if (c < best) { best = c; take = { s, R, own: (s.box[2] - s.box[0]) * (s.box[3] - s.box[1]) }; }
      }
      if (take) put.set(spec.name, take);
      left += best === Infinity ? 99 : best;
    }
  }
  // a school reaches further than its middle: its loop moves in until none of it crosses the lake's border
  const school = put.get('sardines');
  if (school) school.s.cp = Math.max(school.s.cp, school.s.rp + 28);
  const short = (n) => Math.round(n * 1000) / 1000;
  return {
    left: Math.round(left * 100) / 100,
    each: specs.map((x) => { const o = put.get(x.name); return o ? `${x.name} ${cost(o.s, o.R, Infinity).toFixed(1)}` : `${x.name} NONE`; }),
    loops: Object.fromEntries([...put].map(([n, { s }]) => [n, { cp: short(s.cp), cq: short(s.cq), rp: short(s.rp), rq: short(s.rq), ph: Math.round(s.ph * 1e5) / 1e5, dir: s.dir, laps: s.laps }])),
  };
}
