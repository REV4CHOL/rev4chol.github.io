import { describe, expect, it } from 'vitest';
import { openGaze } from '../src/about/film/gaze';
import { BEAT, FIRST, landsAt, NEXT, OUT, RIPPLE, strikeAt } from '../src/about/film/facts-ride';
import { HIS_CLOSE, HIS_FAR, nearestOf, openEars, type Ear, type Heard } from '../src/about/film/heard';
import { MOVES, nextGrip, openTurns } from '../src/about/film/his-moves';
import { frontsAt, FRONTS, GRIP, nextFront, shutAt, turningAt } from '../src/about/film/rig';
import { Desk, HOLDS, MOST_VOICES, OVER_TO } from '../src/about/film/sound-desk';
import type { Sounding } from '../src/about/film/sound-map';
import { AHEAD, CUES, LAST, LOOPS, TAKEN, type Cue, type Loop } from '../src/about/film/sound-mix';
import { BOLTS, Due, Score, type Said } from '../src/about/film/sound-score';
import { makeSpace, newPlaces, PIECES, placesOf, RINGS } from '../src/about/film/sound-space';
import { HOLE, LAP_SECS, lapAt, STARTS } from '../src/about/film/story';
import { blocks, dot, head } from './film-solids';

// WHERE THE FILM'S SOUNDS STAND AND WHEN THEY HIT (owner, 2026-12-31: "if its on my left side and from a distance, then it should be appopriately designed.
// When I get closer, then the SFX get louder, like real environmental sound"; "every of his movements sent rumbling sounds"; "when the texts fly in at scene
// 9, I want SFX design for them").
const ear = (pan: number, ahead: number, near = 0.5, up = 0): Ear => ({ pan, ahead, near, up });
const heard = (more: Partial<Heard> = {}): Heard => ({ ...openEars(), place: 5, him: ear(0.2, 0.8), hole: ear(0.4, 0.5, 0.4), house: ear(0, 0.9, 0.12), rooms: Array.from({ length: 14 }, () => 1.35), ...more });
const at = (h: Partial<Heard>, inside = 0, led = 1) => placesOf(heard(h), inside, led, newPlaces());
const db = (v: number) => 20 * Math.log10(v);

describe('where it stands', () => {
  it('left is left and right is right, before us and behind us, over us and under us', () => {
    const him = (e: Ear) => at({ him: e }).him;
    expect(him(ear(-1, 0)).x).toBeCloseTo(-1, 6); expect(him(ear(1, 0)).x).toBeCloseTo(1, 6);
    // (Web Audio's listener looks along -z, y is up)
    expect(him(ear(0, 1)).z).toBeCloseTo(-1, 6); expect(him(ear(0, -1)).z).toBeCloseTo(1, 6);
    expect(him(ear(0, 0.6, 0.5, 0.8)).y).toBeCloseTo(0.8, 6); expect(him(ear(0, 0.6, 0.5, -0.8)).y).toBeCloseTo(-0.8, 6);
    for (const w of ['him', 'hole', 'line'] as const) { const q = at({ him: ear(-0.6, 0.8), hole: ear(-0.6, 0.8), line: ear(-0.6, 0.8) })[w]; expect(Math.hypot(q.x, q.y, q.z)).toBeCloseTo(1, 6); expect(q.x).toBeLessThan(-0.5); }
  });
  it('for the ears a thing stands a little farther to its side than for the lens; before, beside and behind us stay', () => {
    const a = (deg: number) => { const q = at({ him: ear(Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)) }).him; return (Math.atan2(q.x, -q.z) * 180) / Math.PI; };
    for (const d of [0, 90, -90]) expect(a(d)).toBeCloseTo(d, 6);
    expect(a(-30)).toBeCloseTo(-40.9, 0); expect(a(150)).toBeCloseTo(139, 0);
    for (let d = -179; d < 179; d++) expect(a(d + 1)).toBeGreaterThan(a(d));
  });
  it('HE is louder and brighter the nearer he is: 18 dB and more from the farthest he is in the film to the nearest', () => {
    let was = at({ him: ear(0, 1, 0) }).him;
    for (let n = 0.05; n <= 1; n += 0.05) { const q = at({ him: ear(0, 1, n) }).him; expect(q.level).toBeGreaterThan(was.level); expect(q.low).toBeGreaterThan(was.low); expect(q.air).toBeGreaterThan(was.air); was = q; }
    // his true way over the lap, as the stage measures it: 52 dots at the nearest of the stops, 535 at the farthest
    const near = (l: number) => Math.min(1, Math.max(0, Math.log(HIS_FAR / l) / Math.log(HIS_FAR / HIS_CLOSE))), far = at({ him: ear(0, 1, near(535)) }).him, close = at({ him: ear(0, 1, near(52)) }).him;
    expect(db(close.level / far.level)).toBeGreaterThan(18); expect(db(close.low / far.low)).toBeGreaterThan(18);
    expect(far.air).toBeLessThan(1200); expect(close.air).toBeGreaterThan(17000);
    // (the weight comes farther than the brightness)
    expect(far.low).toBeGreaterThan(far.level);
  });
  it('how far off he is, is how far the nearest of him is', () => {
    const body = new Float32Array(blocks.filter((q) => !/^(ring|stray|cube)/.test(head.god.names[q.bone])).flatMap((q) => [...q.mid, q.half]));
    expect(body.length).toBeGreaterThan(40);
    expect(nearestOf(new Float32Array([0, 0, 0, 10, 100, 0, 0, 20]), [200, 0, 0])).toBe(80);
    expect(nearestOf(body, [2000, 300, 0])).toBeLessThan(2000 - 60); expect(nearestOf(body, [body[0], body[1], body[2]])).toBe(1);
  });
  it('behind the lens it is darker, and a little lower', () => {
    for (const w of ['him', 'line', 'hole'] as const) { const a = at({ [w]: ear(0, 1, 0.6) } as Partial<Heard>)[w], b = at({ [w]: ear(0, -1, 0.6) } as Partial<Heard>)[w]; expect(b.air, w).toBeLessThan(a.air * 0.5); expect(b.level, w).toBeLessThan(a.level * 0.75); }
  });
  it('his near layer: nothing from afar, all of it close by, and steep between', () => {
    const c = (n: number) => at({ him: ear(0, 1, n) }).him.close;
    expect(c(0)).toBe(0); expect(c(0.3)).toBe(0); expect(c(0.5)).toBeLessThan(0.1); expect(c(1)).toBeCloseTo(1, 6); expect(c(0.8)).toBeGreaterThan(0.5);
  });
  it('from afar more of it is the open space, against what comes straight', () => {
    const wet = (n: number) => at({ him: ear(0, 1, n) }).him.send;
    expect(wet(0)).toBeGreaterThan(6 * wet(1)); expect(wet(1)).toBeLessThan(0.05);
  });
  it('the hole is as loud as we look into it; in a room he and it go on softly; the flight takes all of it', () => {
    expect(db(at({ hole: ear(0, 1) }).hole.level / at({ hole: ear(0, -1) }).hole.level)).toBeGreaterThan(10);
    const out = at({}), room = at({}, 1), gone = at({}, 0, 0);
    for (const w of ['him', 'hole'] as const) { expect(room[w].level).toBeLessThan(0.6 * out[w].level); expect(room[w].low).toBeGreaterThan(0.4 * out[w].low); }
    for (const w of ['him', 'hole', 'line', 'house'] as const) expect([gone[w].level, gone[w].low]).toEqual([0, 0]);
  });
  it('makes nothing: the same places are written over', () => { const p = newPlaces(), q = p.him; expect(placesOf(heard(), 0, 1, p)).toBe(p); expect(p.him).toBe(q); });
});

describe('the open space', () => {
  const HZ = 12000, L = new Float32Array(Math.ceil(RINGS * HZ)), R = new Float32Array(L.length);
  let slices = 0; for (const _ of makeSpace(L, R, HZ)) slices++;
  const loud = (x: Float32Array, a: number, b: number) => { let e = 0; for (let i = Math.floor(a * HZ); i < Math.floor(b * HZ); i++) e += x[i] * x[i]; return 10 * Math.log10(e / ((b - a) * HZ) + 1e-30); };
  it('is late, long, and dies away; as loud as what goes in; made in slices', () => {
    expect(loud(L, 0, 0.06)).toBeLessThan(-150);
    expect(loud(L, 0.2, 0.5) - loud(L, 3, 3.6)).toBeGreaterThan(35); expect(loud(L, 3, 3.6)).toBeGreaterThan(-120);
    for (const x of [L, R]) expect(x.reduce((s, v) => s + v * v, 0)).toBeCloseTo(1, 4);
    expect(L[L.length - 1]).toBeCloseTo(0, 6); expect(slices).toBeGreaterThan(2);
  });
  it('is wide, and nothing in it repeats: no ring of metal', () => {
    let lr = 0; for (let i = 0; i < L.length; i++) lr += L[i] * R[i];
    expect(Math.abs(lr)).toBeLessThan(0.1);
    // (a comb would show as a strong likeness with itself some ms later)
    for (let lag = 60; lag < 1200; lag += 7) { let s = 0; for (let i = 0; i + lag < L.length; i++) s += L[i] * L[i + lag]; expect(Math.abs(s), `${lag}`).toBeLessThan(0.2); }
  });
  it('is the same every time', () => { const a = new Float32Array(L.length), b = new Float32Array(L.length); for (const _ of makeSpace(a, b, HZ)); expect(a).toEqual(L); });
});

/* ------------------------------------------------------------------------------------------------ to the moment -- */
const HITS: Partial<Record<Cue, number>> = { pulse: 1, heave: 0.9, settle: 0.25, grip: 2.4, 'line-fly': 1.29, 'line-land': 0.05, strike: 0.03, bolt: 0.06, ripple: 0.7, leap: 1.6, 'line-back': 0.5 };
const hitOf = (c: Cue) => HITS[c] ?? 0;
/** as the desk does it: some 15 looks a second, uneven, and a film's clock a little behind */
function listen(secs: number, h: (t: number) => Partial<Heard>, clockAt = (t: number) => t, from = 0): (Said & { told: number })[] {
  const s = new Score(), out: (Said & { told: number })[] = [];
  let seed = 7;
  for (let t = from; t < from + secs; t += 0.066 + 0.02 * (seed / 97 - 0.5)) { seed = (seed * 31) % 97; const clock = clockAt(t); s.tell(heard({ clock, ...h(t) }), t, t - clock, AHEAD, hitOf, (q) => out.push({ ...q, told: t })); }
  return out;
}
const only = (all: (Said & { told: number })[], c: Cue) => all.filter((q) => q.cue === c);

describe('his energy', () => {
  it('the next front is the one the picture shows: with its echoes, in their order', () => {
    const f = { at: 0, might: 0 }, now = new Float32Array(FRONTS * 2);
    let t = 0, n = 0;
    while (t < 600) {
      const at = nextFront(t, f); expect(at).toBeGreaterThan(t);
      frontsAt(at + 0.01, now); expect(now[0]).toBeCloseTo(0.01, 4); expect(now[1]).toBeCloseTo(f.might, 5);
      // (none between)
      frontsAt(at - 0.01, now); if (t > 0) expect(now[0]).toBeCloseTo(at - 0.01 - t, 3);
      t = at; n++;
    }
    expect(n).toBeGreaterThan(110);
  });
  it('every front of an hour is heard once, on its moment, and begun a second before', () => {
    const all = only(listen(3600, () => ({})), 'pulse'), f = { at: 0, might: 0 };
    let t = 0;
    for (const q of all) { t = nextFront(t, f); expect(q.at).toBeCloseTo(t, 6); expect(q.told).toBeLessThanOrEqual(t - hitOf('pulse') + 1e-6 + (t < 1.3 ? 9 : 0)); }
    expect(nextFront(t, f)).toBeGreaterThan(3600 - 0.1); expect(all.length).toBeGreaterThan(680);
    expect(Math.max(...all.map((q) => q.gain)) / Math.min(...all.map((q) => q.gain))).toBeGreaterThan(2.2); expect(Math.max(...all.map((q) => q.gain))).toBeGreaterThan(0.9);
  }, 30000);
  it('the picture held up, set on or set back: none twice, and none left out that is still to come', () => {
    for (const by of [-0.3, -2, 5, 60, -40]) {
      const jump = (t: number) => t + (t > 30.4 ? by : 0), all = only(listen(80, () => ({}), jump, 1), 'pulse'), f = { at: 0, might: 0 };
      // (each by the picture's clock as it was when it was told)
      const late = all.filter((q) => q.told > 32).map((q) => q.moment), want: number[] = [];
      for (let t = jump(33.4); (t = nextFront(t, f)) < jump(79);) want.push(t);
      for (const w of want) expect(late.filter((m) => Math.abs(m - w) < 1e-6).length, `${by}: ${w}`).toBe(1);
      expect(new Set(late).size).toBe(late.length);
      if (by === -0.3) expect(new Set(all.map((q) => q.moment)).size).toBe(all.length);
    }
  });
  it('while the clock stands under the loading screen nothing is begun; as it goes, the first front hits on its moment', () => {
    const f = { at: 0, might: 0 }, first = nextFront(STARTS, f), all = listen(40, () => ({}), (t) => STARTS + Math.max(0, t - 9)), pulses = only(all, 'pulse');
    expect(all.filter((q) => q.told < 9)).toEqual([]);
    expect(pulses[0].moment).toBeCloseTo(first, 6); expect(pulses[0].at).toBeCloseTo(9 + first - STARTS, 6);
  });
  it('one that was silenced before its moment is given back, and told again; one that was heard is not', () => {
    const d = new Due(), next = (t: number) => (t < 10 ? 10 : 20);
    expect(d.next(9, 1.2, next)).toBe(10); expect(d.next(9.1, 1.2, next)).toBeNaN();
    d.back(10); expect(d.next(9.2, 1.2, next)).toBe(10); expect(d.next(9.3, 1.2, next)).toBeNaN();
    expect(d.next(10.1, 1.2, next)).toBeNaN();
  });
});

describe('every movement of his', () => {
  const { ring, fr, base } = head, AXES = [0, 1, 2], cross = (a: ArrayLike<number>, b: ArrayLike<number>) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const foot = AXES.map((i) => base[i] - ring.c[i]), FORTH = dot(cross(ring.up, foot), fr.ahead) > 0 ? 1 : -1;
  const footAt = (t: number) => { const a = (lapAt(t) * Math.PI * FORTH) / 180, u = ring.up, c = Math.cos(a), s = Math.sin(a), k = dot(u, foot) * (1 - c), w = cross(u, foot); return AXES.map((i) => foot[i] * c + w[i] * s + u[i] * k + ring.c[i]); };
  const hole = AXES.map((i) => fr.ahead[i] * HOLE[0] + fr.up[i] * HOLE[1] + fr.out[i] * HOLE[2]) as [number, number, number], gaze = openGaze(Array.from({ length: 9 }, () => hole)), speed = (t: number) => turningAt(t, (q) => gaze.follow(q, footAt));
  it('each turn of his head over three laps: when it sets off, when it arrives, how fast it goes', () => {
    const turns = openTurns(speed), found = new Map<number, { from: number; to: number; might: number }>();
    for (let t = 0; t < 3 * LAP_SECS; t += 1 / 30) for (const q of turns.at(t)) found.set(Math.round(q.to * 50), { ...q });
    const all = [...found.values()].sort((a, b) => a.to - b.to).filter((q) => q.to < 3 * LAP_SECS);
    expect(all.length).toBeGreaterThan(18);
    for (const [i, q] of all.entries()) {
      if (Number.isFinite(q.from)) { expect(speed(q.from - 0.02)).toBeLessThanOrEqual(MOVES); expect(speed(q.from + 0.02)).toBeGreaterThanOrEqual(MOVES); expect(q.from).toBeLessThan(q.to); }
      expect(speed(q.to - 0.02)).toBeGreaterThanOrEqual(MOVES); expect(speed(q.to + 0.02)).toBeLessThanOrEqual(MOVES);
      if (i) expect(q.from).toBeGreaterThan(all[i - 1].to);
      if (Number.isFinite(q.from)) for (let t = q.from + 0.05; t < q.to - 0.05; t += 0.1) { expect(speed(t)).toBeGreaterThan(MOVES * 0.98); expect(speed(t)).toBeLessThan(q.might + 0.12); }
    }
    // what is heard of them: each once, on its moment, louder the faster
    const turnsB = openTurns(speed), said = listen(2 * LAP_SECS, (t) => ({ turns: turnsB.at(t) })), want = all.filter((q) => q.to < 2 * LAP_SECS - 1.5);
    for (const [c, of] of [['heave', (q: { from: number }) => q.from], ['settle', (q: { to: number }) => q.to]] as const) {
      const got = only(said, c), due = want.map(of as (q: { from: number; to: number }) => number).filter((t) => t > 2);
      for (const t of due) expect(got.filter((q) => Math.abs(q.at - t) < 0.02).length, `${c} at ${t}`).toBe(1);
      expect(got.filter((q) => q.at > 2 && q.at < 2 * LAP_SECS - 1.5).length).toBe(due.length);
      for (const q of got) if (q.at > 2) expect(q.told).toBeLessThanOrEqual(q.at - hitOf(c));
    }
  }, 60000);
  it('his hand closes once in 19 s, and is heard as its fingers go fastest', () => {
    const got = only(listen(200, () => ({})), 'grip'), shut = (t: number) => [0, 0.085, 0.17, 0.255].reduce((s, l) => s + shutAt(t, l), 0);
    expect(got.length).toBeGreaterThanOrEqual(10);
    got.slice(1).forEach((q, i) => expect(q.at - got[i].at).toBeCloseTo(GRIP, 6));
    const t = nextGrip(100), fast = (q: number) => shut(q + 0.1) - shut(q - 0.1);
    for (let d = -9; d < 9; d += 0.5) expect(fast(t)).toBeGreaterThanOrEqual(fast(t + d) - 1e-3);
  });
});

describe('scene 9', () => {
  const near = [1, 1, 1];
  const arrive = (more: Partial<Heard['facts']> = {}, t0 = 5, many = 3) => (t: number): Partial<Heard> => ({ place: 8, facts: { u: t < t0 ? -1 : t - t0, q: 0, many, near, over: NaN, ...more } });
  it('each line flies in so that its flight ends on its landing; the last lands the heaviest; a great stroke with the first and with the last', () => {
    for (const many of [1, 3, 6]) {
      const all = listen(12, arrive({}, 5, many)), fly = only(all, 'line-fly'), land = only(all, 'line-land'), bolt = only(all, 'bolt').filter((q) => q.at < 5 + landsAt(many - 1) + 0.1);
      expect(fly.map((q) => q.at)).toEqual(Array.from({ length: many }, (_, l) => expect.closeTo(5 + landsAt(l), 6)));
      expect(land.map((q) => q.at)).toEqual(fly.map((q) => expect.closeTo(q.at, 6)));
      // (its file begins as the line sets out)
      fly.forEach((q, l) => expect(q.at - hitOf('line-fly')).toBeCloseTo(5 + FIRST + NEXT * l, 6));
      expect(land.map((q) => q.heavy)).toEqual(many === 1 ? [1] : Array.from({ length: many }, (_, l) => l / (many - 1)));
      land.slice(1).forEach((q, l) => expect(q.gain).toBeGreaterThan(land[l].gain));
      expect(bolt.map((q) => q.at)).toEqual((many === 1 ? [0] : [0, many - 1]).map((l) => expect.closeTo(5 + landsAt(l), 6)));
    }
  });
  it('every lightning that is drawn is heard, on its moment, and no other; never all alike; a great one in its place now and then', () => {
    const all = listen(120, arrive()), s = { since: 0, n: 0, line: 0 }, drawn: number[] = [];
    let was = -1;
    for (let u = landsAt(2) + 0.2; u < 113; u += 0.01) { strikeAt(u, 3, s); if (s.since >= 0 && s.n !== was && s.since < 0.02) { was = s.n; drawn.push(5 + u - s.since); } }
    const small = [...only(all, 'strike'), ...only(all, 'bolt').filter((q) => q.at > 5 + landsAt(2) + 0.1)].map((q) => q.at).filter((t) => t < 118).sort((a, b) => a - b);
    expect(small.length).toBe(drawn.length); expect(drawn.length).toBeGreaterThan(150);
    small.forEach((t, i) => expect(Math.abs(t - drawn[i])).toBeLessThan(0.02));
    const g = only(all, 'strike').map((q) => q.gain); expect(Math.max(...g) / Math.min(...g)).toBeGreaterThan(3);
    small.slice(1).forEach((t, i) => expect(t - small[i]).toBeGreaterThan(BEAT * 0.98));
    const great = only(all, 'bolt'); expect(great.length).toBeGreaterThan(5);
    great.slice(2).forEach((q, i) => expect(q.told - great[i + 1].told).toBeGreaterThanOrEqual(BOLTS));
  });
  it('none for a line that is not in the open', () => { const all = listen(40, arrive({ near: [0, 0, 0] })); expect(only(all, 'strike')).toEqual([]); });
  it('each ring that runs out over the disc, once', () => {
    const got = only(listen(60, arrive()), 'ripple');
    expect(got.length).toBeGreaterThanOrEqual(9);
    for (const q of got) expect((q.at - hitOf('ripple')) / RIPPLE).toBeCloseTo(Math.round((q.at - hitOf('ripple')) / RIPPLE), 6);
    got.slice(1).forEach((q, i) => expect(q.at - got[i].at).toBeCloseTo(RIPPLE, 6));
    expect(got[0].at).toBeGreaterThan(5 + landsAt(2));
  });
  it('the leap: once a lap, half-way as his face is half-way under them', () => {
    // (his face comes at 0.09 radians a second)
    const all = only(listen(150, (t) => { const o = 0.09 * (40 - (t % 66)); return { place: 8, facts: { u: t, q: 0, many: 3, near, over: o > -0.09 && o < 0.7 ? o : NaN } }; }), 'leap');
    expect(all.map((q) => q.at)).toEqual([40, 106].map((t) => expect.closeTo(t, 1)));
    for (const q of all) expect(q.told).toBeLessThanOrEqual(q.at - hitOf('leap') + 0.05);
  });
  it('the camera leaves: they go back once, and nothing is begun; it comes back in the midst of their coming: the rest lands, once', () => {
    // called at 5, turned away at 6 (the first line has not landed), back at 6.5
    const u = (t: number) => (t < 5 ? -1 : t < 6 ? t - 5 : t < 6.8 ? 1 : t - 5.8), q = (t: number) => (t < 6 || t > 6.8 ? 0 : t < 6.5 ? (t - 6) / OUT : Math.max(0, 0.6 - (t - 6.5) * 2));
    const all = listen(14, (t) => ({ place: 8, facts: { u: u(t), q: q(t), many: 3, near, over: NaN } }));
    expect(only(all, 'line-back').length).toBe(1); expect(all.filter((s) => s.told > 6.07 && s.told < 6.75).map((s) => s.cue).filter((c) => !['pulse', 'grip', 'line-back'].includes(c))).toEqual([]);
    expect(only(all, 'line-land').map((s) => s.moment)).toEqual([0, 1, 2].map((l) => expect.closeTo(landsAt(l), 6)));
    // gone, and called anew: all of it again, once
    const again = listen(20, (t) => ({ place: 8, facts: { u: t < 2 ? -1 : t < 8 ? t - 2 : t < 9 ? 6 : t < 11 ? -1 : t - 11, q: t > 8 && t < 9 ? t - 8 : 0, many: 3, near, over: NaN } }));
    expect(only(again, 'line-land').length).toBe(6); expect(only(again, 'line-fly').length).toBe(6); expect(only(again, 'line-back').length).toBe(1);
  });
  it('nothing in the flight', () => { expect(listen(30, (t) => ({ ...arrive()(t), flying: t / 10 }))).toEqual([]); });
});

/* ----------------------------------------------------------------------------------------- the desk, with no sound -- */
/** WEB AUDIO WITHOUT SOUND: what is made, what hangs on what, what plays from when to when. */
class Param { value = 0; told: [number, number, number][] = []; setTargetAtTime(v: number, t: number, tau = 0) { this.told.push([v, t, tau]); this.value = v; return this; } stood: [number, number][] = []; setValueAtTime(v: number, t: number) { this.stood.push([v, t]); this.value = v; return this; } cancelScheduledValues() { return this; } }
class Node_ {
  static all: Node_[] = [];
  to = new Set<unknown>(); kind = ''; onended: (() => void) | null = null; from = NaN; until = NaN; buffer: { name?: string; duration: number } | null = null; channelCount = 2; channelCountMode = ''; loop = false;
  gain = new Param(); frequency = new Param(); Q = new Param(); pan = new Param(); positionX = new Param(); positionY = new Param(); positionZ = new Param(); delayTime = new Param(); playbackRate = new Param(); threshold = new Param(); knee = new Param(); ratio = new Param(); attack = new Param(); release = new Param();
  constructor(kind: string) { this.kind = kind; Node_.all.push(this); }
  connect(n: unknown) { this.to.add(n); return n; }
  disconnect() { this.to.clear(); }
  start(t = 0) { this.from = t; }
  stop(t = 0) { this.until = t; }
}
class Quiet {
  currentTime = 0; sampleRate = 48000; destination = new Node_('out');
  constructor() { Node_.all = [this.destination]; }
  createGain = () => new Node_('gain'); createBiquadFilter = () => new Node_('filter'); createDynamicsCompressor = () => new Node_('limit'); createWaveShaper = () => new Node_('shape'); createBufferSource = () => new Node_('source'); createPanner = () => new Node_('ears'); createStereoPanner = () => new Node_('side'); createDelay = () => new Node_('delay'); createConvolver = () => new Node_('space');
  createBuffer = (_: number, n: number, rate: number) => ({ length: n, sampleRate: rate, duration: n / rate, getChannelData: () => new Float32Array(n), copyToChannel: () => {} });
  on(t: number) { this.currentTime = t; for (const n of Node_.all) if (n.kind === 'source' && n.until <= t && n.onended) { const f = n.onended; n.onended = null; f(); } }
}
const FILES = Object.fromEntries([...LOOPS.map((n) => [n, { secs: 12, loop: [0.1, 11.9], db: -10, hit: 0, rate: 24000, ch: 1 }]), ...CUES.map((n) => { const hit = HITS[n] ?? (n === 'surge' ? 4 : 1), takes = n.startsWith('pulse') ? 4 : n === 'line-land' ? 6 : 0; return [n, { secs: takes ? takes * 5 : n === 'fly' ? TAKEN + 1.8 : 5, ...(n === 'fly' ? { loop: [TAKEN, TAKEN + 1.4] } : {}), db: -8, hit, rate: 24000, ch: 1, ...(takes ? { takes: Array.from({ length: takes }, (_, i) => [i * 5, 4.9]) } : {}) }]; })]) as unknown as Record<Loop | Cue, Sounding>;
function desk(more: { plain?: boolean; calm?: boolean; without?: (Loop | Cue)[] } = {}) {
  const ctx = new Quiet(), d = new Desk(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, FILES, { calm: more.calm ?? false, plain: more.plain, dice: (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })() });
  for (const n of [...LOOPS, ...CUES]) if (!more.without?.includes(n)) d.give(n, { name: n, duration: FILES[n].secs } as unknown as AudioBuffer);
  const heardOf = () => Node_.all.filter((n) => n.kind === 'source' && n.buffer?.name).map((n) => ({ name: n.buffer!.name as Loop | Cue, from: n.from, node: n }));
  /** every sound that was begun, with its beginning */
  const log: { name: string; from: number; node: Node_ }[] = [], seen = new Set<Node_>();
  const run = (from: number, to: number, h: (t: number) => Partial<Heard>, each?: (t: number) => void) => { for (let t = from; t < to; t += 1 / 15) { ctx.on(t); each?.(t); d.tick(heard({ clock: t, ...h(t) })); for (const q of heardOf()) if (!seen.has(q.node)) { seen.add(q.node); log.push(q); } } };
  return { ctx, d, run, log, playing: () => heardOf() };
}
const strip = (n: Node_): Node_[] => { const out: Node_[] = [], go = (q: unknown) => { if (q instanceof Node_ && !out.includes(q)) { out.push(q); q.to.forEach(go); } }; go(n); return out; };
const lines = (t0: number) => (t: number): Partial<Heard> => ({ place: 8, line: ear(-0.4, 0.9, 1), facts: { u: t < t0 ? -1 : t - t0, q: 0, many: 6, near: [1, 1, 1, 1, 1, 1], over: NaN } });

describe('the desk', () => {
  it('THE FIRST LOOK AFTER A SILENCE: everything stands where it belongs at once, so that the film\'s own rise is the only one (owner: "the moment our About page spring up, i want SFX playing immediately")', () => {
    const { ctx, d, playing } = desk({ without: ['train'] }); ctx.on(4); d.start(0.3); d.tick(heard({ clock: 0 }));
    const beds = playing().filter((q) => (LOOPS as readonly string[]).includes(q.name)), wind = beds.find((q) => q.name === 'wind')!, him = beds.find((q) => q.name === 'him')!;
    expect(beds.length).toBeGreaterThan(5);
    for (const b of beds) { const g = [...b.node.to][0] as Node_; expect(g.gain.told, b.name).toEqual([]); expect(g.gain.stood.length, b.name).toBe(1); }
    for (const n of strip(him.node)) if (n.kind === 'ears') { expect(n.positionX.told).toEqual([]); expect(n.positionX.stood.length).toBe(1); }
    // (nothing on the wind's way out glides up but the film itself)
    expect(strip(wind.node).filter((n) => n.kind === 'gain' && n.gain.told.length).length).toBe(1);
    // what comes later comes up softly, and so does everything that changes from then on
    d.give('train', { name: 'train', duration: 12 } as unknown as AudioBuffer); ctx.on(4.1); d.tick(heard({ clock: 0.1 }));
    const train = playing().find((q) => q.name === 'train')!, g = [...train.node.to][0] as Node_;
    expect(g.gain.told.length).toBe(1); expect(g.gain.stood).toEqual([]);
    // switched off and on at once, the old sounds still ringing out: nothing jumps
    d.stop(0.3); ctx.on(4.2); d.start(0.3); d.tick(heard({ clock: 0.2 }));
    const again = playing().filter((q) => q.name === 'wind').at(-1)!;
    expect(([...again.node.to][0] as Node_).gain.stood.length).toBe(1); expect(([...again.node.to][0] as Node_).gain.told.length).toBe(1);
  });
  it('what belongs to a place goes through its strip: two ears, and the low straight to the middle', () => {
    const { d, run, playing } = desk(); d.start(0.6); run(0, 9, () => ({ him: ear(-0.9, 0.3, 0.9) }));
    const him = playing().find((q) => q.name === 'him')!, pulse = playing().find((q) => q.name === 'pulse')!, wind = playing().find((q) => q.name === 'wind')!;
    const ears = strip(him.node).filter((n) => n.kind === 'ears');
    expect(ears.length).toBe(1); expect(strip(pulse.node).filter((n) => n.kind === 'ears')).toEqual(ears); expect(strip(wind.node).some((n) => n.kind === 'ears')).toBe(false);
    expect(ears[0].positionX.value).toBeLessThan(-0.85); expect(ears[0]).toMatchObject({ panningModel: 'HRTF', rolloffFactor: 0 });
    expect(strip(him.node).some((n) => n.kind === 'delay')).toBe(true); // (the way round the ears waits as long as they do)
    // a sound under way goes with the picture: the same voices, another side
    run(9, 9.2, () => ({ him: ear(0.9, 0.3, 0.9) })); expect(ears[0].positionX.value).toBeGreaterThan(0.85);
  });
  it('a weak machine: left and right alone, no space; MOTION OFF: nothing comes by itself', () => {
    const w = desk({ plain: true }); w.d.start(0.6); w.run(0, 5, () => ({ him: ear(-1, 0, 0.9) }));
    expect(w.d.wantsSpace).toBe(false); expect(Node_.all.some((n) => n.kind === 'ears' && n.to.size)).toBe(false); expect(Node_.all.some((n) => n.kind === 'space')).toBe(false);
    expect(strip(w.playing().find((q) => q.name === 'him')!.node).find((n) => n.kind === 'side')!.pan.value).toBeLessThan(-0.8);
    const c = desk({ calm: true }); c.d.start(0.6); c.run(0, 40, () => ({ place: 8, facts: { u: 1e3, q: 0, many: 3, near: [1, 1, 1], over: NaN } }));
    expect(c.log.every((q) => (LOOPS as readonly string[]).includes(q.name))).toBe(true); expect(c.log.some((q) => q.name === 'aura')).toBe(true);
  });
  it('his pulse and its near layer: the same take from the same moment; from afar the body alone', () => {
    const n = desk(); n.d.start(0.6); n.run(0, 60, () => ({ him: ear(0, 1, 0.95) }));
    const of = (name: string) => n.log.filter((q) => q.name === name).map((q) => q.from); expect(of('pulse').length).toBeGreaterThan(9); expect(of('pulse-near')).toEqual(of('pulse'));
    const f = desk(); f.d.start(0.6); f.run(0, 60, () => ({ him: ear(0, 1, 0.1) })); expect(f.log.some((q) => q.name === 'pulse-near')).toBe(false); expect(f.log.filter((q) => q.name === 'pulse').length).toBe(of('pulse').length);
  });
  it('no more than ten of them at once, and the lines land all the same', () => {
    const { d, run, log, playing, ctx } = desk(); d.start(0.6);
    let most = 0; const by = new Set<string>([...CUES].filter((c) => !['words', 'knock-a', 'knock-b'].includes(c)));
    run(0, 40, (t) => ({ ...lines(8)(t), him: ear(0.4, 0.8, 0.95) }), () => { most = Math.max(most, playing().filter((q) => by.has(q.name) && q.from <= ctx.currentTime && !(q.node.gain && [...q.node.to].some((g) => (g as Node_).gain.told.some(([v, t]) => v === 0 && t <= ctx.currentTime)))).length); });
    expect(most).toBeGreaterThan(6); expect(most).toBeLessThanOrEqual(MOST_VOICES);
    expect(log.filter((q) => q.name === 'line-land').map((q) => q.from + 0.05)).toEqual([0, 1, 2, 3, 4, 5].map((l) => expect.closeTo(8 + landsAt(l), 1)));
  });
  it('switched off and on again while one charges: it is not lost, and not heard twice', () => {
    const f = { at: 0, might: 0 }, next = nextFront(20, f), { d, run, log } = desk(); d.start(0.6);
    // (the picture waits while the sound does: its clock stands from half a second before the front on, for 4 s)
    const off = next - 0.5, h = (t: number) => ({ clock: t < off ? t : t - 4 });
    run(0, off, h); d.stop(0.1); run(off, off + 4, () => ({})); d.start(0.6); run(off + 4, off + 8, (t) => ({ clock: t - 4 }));
    const all = log.filter((q) => q.name === 'pulse'), mine = all.filter((q) => q.from > off - 0.8 && q.from < off + 4.3);
    expect(mine.length).toBe(2); expect(mine[0].node.until).toBeLessThan(next); // (the first was silenced before its moment)
    expect(mine[1].from).toBeCloseTo(off + 4, 1); // (the second begins in its middle, and hits with the front)
  });
  it('the letters leave: what is under way of theirs is let go, their way back is heard', () => {
    const { d, run, log, ctx } = desk(); d.start(0.6); run(0, 8 + 2.2, lines(8));
    const gone = 8 + 2.2; run(gone, gone + 1, (t) => ({ place: 8, facts: { u: 2.2, q: Math.min(1, (t - gone) / 0.75) || 0.01, many: 6, near: [1, 1, 1, 1, 1, 1], over: NaN } })); run(gone + 1, gone + 4, () => ({}));
    expect(log.filter((q) => q.name === 'line-back').length).toBe(1);
    for (const q of log) if (['line-fly', 'line-land', 'strike'].includes(q.name)) expect(q.node.until, q.name).toBeLessThan(gone + 2.4);
    expect(ctx.currentTime).toBeGreaterThan(13);
  });
  // (owner, 2026-12-31, of the way into CONTACT: "Dont make it hurt my ear. Also I want the SFX constant ... the SFX at the end has more reverb, and a more gradual end rather than abrupt cut")
  it('the flight: the world is gone at TAKEN, softly; its own river holds until the break-through, however late, and goes over into it', () => {
    const { d, run, playing } = desk(); d.start(0.6); run(0, 10, () => ({ place: LAST })); expect(d.press()).toBe(true);
    const cuts = Node_.all.filter((n) => n.kind === 'gain' && n.gain.told.some(([v, t]) => v === 0 && Math.abs(t - (10 + TAKEN - 0.8)) < 0.08)); expect(cuts.length).toBe(6); // (the beds everywhere, four places' beds, all places)
    for (const n of cuts) for (const [v, t, tau] of n.gain.told) if (v === 0 && t > 10) expect(tau, 'nothing of the world is cut').toBeGreaterThanOrEqual(0.2);
    const late = 10 + TAKEN + 5; run(10, late, (t) => ({ place: LAST, flying: t - 10 }));
    const fly = playing().find((q) => q.name === 'fly')!; expect(fly, 'CONTACT comes five seconds late, and it still sounds').toBeTruthy();
    const secs = d.mosh(), last = playing().find((q) => q.name === 'mosh')!; expect(secs).toBeGreaterThan(4); expect(last).toBeTruthy();
    // (it goes down by the very curve the last one's file comes up by, and is over in a good second)
    const [, from, tau] = [...fly.node.to].flatMap((g) => (g as Node_).gain.told).filter(([v]) => v === 0).at(-1)!; expect(from).toBeCloseTo(late, 1); expect(tau).toBe(OVER_TO);
    expect(fly.node.until - late).toBeGreaterThan(5 * OVER_TO); expect(fly.node.until - late).toBeLessThan(1.6);
    // (one level from its first moment to its last: whatever moves in it is in the file)
    expect([...last.node.to].flatMap((g) => (g as Node_).gain.told)).toEqual([]);
    expect(HOLDS).toBeGreaterThan(TAKEN + 8);
    expect([...fly.node.to].some((g) => (g as Node_).gain.told.some(([v]) => v === 0))).toBe(true);
  });
  it('plays with any of them missing', () => {
    for (const n of ['pulse', 'pulse-near', 'him', 'line-land', 'surge', 'aura', 'mass'] as const) { const { d, run, log } = desk({ without: [n] }); d.start(0.6); run(0, 20, (t) => ({ ...lines(8)(t), him: ear(0, 1, 1) })); expect(log.some((q) => q.name === n)).toBe(false); expect(log.length).toBeGreaterThan(20); }
    const none = desk({ without: [...LOOPS, ...CUES] }); none.d.start(0.6); none.run(0, 20, lines(8)); expect(none.log).toEqual([]); expect(none.d.press()).toBe(false); expect(none.d.mosh()).toBeGreaterThan(0);
  });
  it('lets go of all of it: no node hangs on another, no buffer is held', () => {
    for (const plain of [false, true]) {
      const { d, run, ctx } = desk({ plain }); d.start(0.6);
      if (!plain) for (let k = 0; k < PIECES; k++) d.opens(ctx.createBuffer(2, 4800, 48000) as unknown as AudioBuffer, k);
      run(0, 30, (t) => ({ ...lines(8)(t), him: ear(0.4, 0.8, 0.95) })); d.go(8, 9, 4.4); run(30, 32, () => ({ place: 8.5 }));
      expect(Node_.all.filter((n) => n.to.size).length).toBeGreaterThan(40);
      d.stop(0.1); d.unplug(); d.free(); ctx.on(99);
      for (const n of Node_.all) { expect([...n.to], n.kind).toEqual([]); if (n.kind === 'source' || n.kind === 'space') expect(n.buffer, n.kind).toBe(null); }
    }
  });
  it('a sound that has rung out leaves nothing behind', () => {
    const { d, run, ctx } = desk(); d.start(0.6); run(0, 60, () => ({ him: ear(0.4, 0.8, 0.95) })); const n = Node_.all.filter((q) => q.to.size).length; run(60, 240, () => ({ him: ear(0.4, 0.8, 0.95) }));
    expect(Node_.all.filter((q) => q.to.size).length).toBeLessThan(n + 14); expect(ctx.currentTime).toBeGreaterThan(200);
  });
});
