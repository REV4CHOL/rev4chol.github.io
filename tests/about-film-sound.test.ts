import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { AXLE, BEAT, earAt, eclipseOf, openEars, type Heard } from '../src/about/film/heard';
import { SET, SOUNDS } from '../src/about/film/sound-map';
import { AHEAD, CUES, Duck, DUCKED, heldAt, holoAt, indoors, LAST, ledBy, LOOPS, mayLoad, mixOf, Moments, moveAt, moveFor, newMix, nextFor, otherThan, Rails, rateFor, SPARED, TAKEN, type Cue, type Loop } from '../src/about/film/sound-mix';
import { SPEED } from '../src/works/overseer/city-plan';

// THE FILM'S SOUND (owner, 2026-12-30: "this entire about section to have cinematic SFX Hollywood sound design, environmental too"):
// what is loud where, when the wheels knock, which way is heard, what is fetched and held, what takes what down.
const at = (n: Loop) => LOOPS.indexOf(n);
const lit = (on: number[], v = 1.15, off = 0.22) => Array.from({ length: 14 }, (_, i) => (on.includes(i) ? v : off));
const wide = Array.from({ length: 14 }, () => 1.35);
/** as the stage says it at a stop: how near the building is, which rooms are lit */
const STOPS: { near: number; rooms: number[] }[] = [
  { near: 0.18, rooms: wide }, { near: 0.23, rooms: wide }, { near: 0.93, rooms: lit([0]) }, { near: 0.96, rooms: lit([3]) }, { near: 0.95, rooms: lit([5]) },
  { near: 0.12, rooms: wide }, { near: 0.87, rooms: lit([6, 7, 8, 9]) }, { near: 0.83, rooms: lit([10, 11, 12, 13]) }, { near: 0.18, rooms: wide.map(() => 1) }, { near: 0.15, rooms: wide },
];
const heard = (stop: number, more: Partial<Heard> = {}): Heard => ({ ...openEars(), place: stop, him: { pan: 0.2, ahead: 0.8, near: 0.5 }, hole: { pan: 0.4, ahead: 0.7, near: 0.4 }, house: { pan: 0, ahead: 0.9, near: STOPS[stop].near }, rooms: STOPS[stop].rooms, ...more });
const mix = (h: Heard) => { const m = mixOf(h, newMix()); return { ...m, of: (n: Loop) => m.gain[at(n)], from: (n: Loop) => m.pan[at(n)] }; };
const ROOM: [number, Loop][] = [[2, 'r-grade'], [3, 'r-cut'], [4, 'r-hall'], [6, 'r-creative'], [7, 'r-technical']];
const rooms = ROOM.map(([, n]) => n);

describe('what the stage says', () => {
  it('left and right, before and behind, near and far', () => {
    const e = openEars().him, right = [1, 0, 0], fwd = [0, 0, -1];
    earAt(e, [100, 0, 0], right, fwd, 100, 400);
    expect([e.pan, e.ahead, e.near]).toEqual([1, 0, 1].map((v) => expect.closeTo(v, 9)));
    earAt(e, [0, 0, 200], right, fwd, 100, 400);
    expect([e.pan, e.ahead, e.near]).toEqual([0, -1, 0.5].map((v) => expect.closeTo(v, 9)));
    earAt(e, [0, 0, -9000], right, fwd, 100, 400);
    expect(e.near).toBe(0);
  });
  it('he stands before the hole when both lie the same way', () => {
    expect(eclipseOf([10, 0, 0], [1, 0, 0])).toBe(1);
    expect(eclipseOf([10, 0, 5], [1, 0, 0])).toBe(0);
  });
  it('a joint is met when the picture shakes', () => { expect(BEAT).toBe(31 / SPEED); });
});

describe('the mix', () => {
  it('before a room only its own bed is up, and the world outside is dull and low', () => {
    for (const [stop, own] of ROOM) {
      const m = mix(heard(stop));
      expect(m.of(own)).toBeGreaterThan(0.95);
      for (const n of rooms) if (n !== own) expect(m.of(n)).toBe(0);
      expect(m.outCut).toBeLessThan(700);
      // (through the walls the strong wind outside is still there)
      expect(m.of('wind')).toBeGreaterThan(0.12); expect(m.of('wind')).toBeLessThan(0.25);
      expect(m.of('gusts')).toBeLessThan(0.1);
      expect(m.knock).toBeLessThan(mix(heard(stop, { place: 5 })).knock);
    }
  });
  it('on the wide stops every room is lit and none is heard: the universe, the hole and he lead', () => {
    for (const stop of [0, 1, 5, 8, 9]) {
      const m = mix(heard(stop));
      for (const n of rooms) expect(m.of(n)).toBe(0);
      expect(m.outCut).toBeGreaterThan(17000);
      expect(m.of('space')).toBeGreaterThan(0.8);
      expect(m.of('wind')).toBeGreaterThan(0.8); expect(m.of('gusts')).toBeGreaterThan(0.5); // (owner 2026-12-30: "the wind up here is strong wind, since we are high up")
      expect(m.of('house')).toBeLessThan(0.5);
    }
  });
  it('between two rooms their beds cross under each other: neither is cut', () => {
    const both = Array.from({ length: 14 }, (_, i) => (i === 0 || i === 3 ? 0.69 : 0.21)), m = mix(heard(2, { place: 2.5, rooms: both }));
    expect(m.of('r-grade')).toBeGreaterThan(0.25);
    expect(m.of('r-cut')).toBeCloseTo(m.of('r-grade'), 5);
    expect(indoors(2.5)).toBeCloseTo(0.6, 5);
  });
  it('the hole is heard from where it stands, darker and lower behind the lens', () => {
    const before = mix(heard(8, { hole: { pan: -0.8, ahead: 0.6, near: 0.4 } })), behind = mix(heard(8, { hole: { pan: 0.1, ahead: -0.99, near: 0.4 } }));
    expect(before.from('hole')).toBeLessThan(-0.5);
    expect(before.of('hole')).toBeGreaterThan(2.5 * behind.of('hole'));
    expect(behind.holeCut).toBeLessThan(500);
    expect(before.holeCut).toBeGreaterThan(8000);
  });
  it('he is louder the nearer he is', () => {
    const h = (near: number) => mix(heard(5, { him: { pan: 0, ahead: 0.9, near } })).of('him');
    expect(h(1)).toBeGreaterThan(1.7 * h(0.1));
  });
  it('the camera going brings the wind', () => { expect(mix(heard(5, { rush: 1 })).of('gusts')).toBeGreaterThan(1.3 * mix(heard(5)).of('gusts')); });
  it('nothing is ever turned over its own level, wherever the lens stands, and nothing steps from one place to the next', () => {
    let was: number[] | null = null;
    for (let p = 0; p <= LAST + 1e-9; p += 1 / 64) {
      const i = Math.min(LAST - 1, Math.floor(p)), t = p - i, near = STOPS[i].near + (STOPS[i + 1].near - STOPS[i].near) * t, lights = STOPS[i].rooms.map((v, r) => v + (STOPS[i + 1].rooms[r] - v) * t);
      const now = [...mix(heard(0, { place: p, rooms: lights, house: { pan: 0, ahead: 1, near } })).gain];
      for (const g of now) { expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1); }
      if (was) now.forEach((g, n) => expect(Math.abs(g - was![n]), `${LOOPS[n]} at ${p}`).toBeLessThan(0.12));
      was = now;
    }
  });
  it('the holograms hum where they stand: the photo a little, the signal more', () => {
    expect(holoAt(9)).toBeGreaterThan(1.4 * holoAt(0));
    expect(holoAt(0)).toBeGreaterThan(0.25);
    expect([2, 3, 4, 6, 7, 8].map(holoAt)).toEqual([0, 0, 0, 0, 0, 0]);
  });
  it('the flight takes everything down and leads alone', () => {
    expect(ledBy(-1)).toBe(1);
    expect(ledBy(0.5)).toBeLessThan(0.5);
    for (const f of [TAKEN, 4, 12]) expect(ledBy(f)).toBeCloseTo(0, 9);
    const m = mix(heard(9, { flying: TAKEN }));
    for (const n of LOOPS) expect(m.of(n)).toBeCloseTo(0, 6);
    expect(m.knock).toBe(0);
  });
  it('makes nothing: the same mix is written over', () => { const m = newMix(), g = m.gain; expect(mixOf(heard(3), m)).toBe(m); expect(m.gain).toBe(g); });
});

describe('the wheels', () => {
  /** as the page does it: 15 looks a second, a film's clock up to a frame old */
  const ride = (secs: number, clockAt: (t: number) => number, dice = 0.5) => {
    const r = new Rails(), hits: number[] = [];
    let seed = 7;
    for (let t = 3; t < 3 + secs; t += 0.066 + 0.012 * (seed / 97 - 0.5)) {
      seed = (seed * 31) % 97;
      r.follow(clockAt(t) - (dice * 2 * (seed % 17)) / 1000, t);
      for (let k = r.next(t, t + AHEAD); k === k; k = r.next(t, t + AHEAD)) { expect(k).toBeGreaterThanOrEqual(t); hits.push(k); }
    }
    return hits;
  };
  const gaps = (h: number[]) => h.slice(1).map((v, i) => v - h[i]);
  it('one at every joint, evenly, though the film\'s clock is a frame old', () => {
    const h = ride(60, (t) => t + 100);
    expect(h.length).toBeGreaterThanOrEqual(96);
    for (const g of gaps(h)) expect(Math.abs(g - BEAT)).toBeLessThan(0.006);
    // (and with the picture: within a frame)
    for (const t of h.slice(2)) { const off = (t + 100) / BEAT; expect(Math.abs(off - Math.round(off)) * BEAT).toBeLessThan(0.02); }
  });
  it('a clock that stands still knocks no more', () => { expect(ride(20, (t) => Math.min(t, 8.05) + 100).filter((t) => t > 9)).toEqual([]); });
  it('no knock twice and none crowded when the clock jumps on, or back', () => {
    for (const by of [0.13, 0.31, 0.5, 2.7, 40, -0.2, -0.45, -3.3, -70]) {
      const h = ride(20, (t) => t + 100 + (t > 11 ? by : 0));
      for (const g of gaps(h)) expect(g, `a jump of ${by}`).toBeGreaterThan(BEAT * 0.55);
      expect(Math.max(...gaps(h)), `a jump of ${by}`).toBeLessThan(BEAT * 3.2);
    }
  });
  it('never the same take twice, and every take in time', () => {
    const seen = new Set<number>();
    let last = -1;
    for (let i = 0; i < 400; i++) { const k = otherThan(last, 8, (i * 0.6180339) % 1); expect(k).not.toBe(last); expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThan(8); seen.add(k); last = k; }
    expect(seen.size).toBe(8);
    expect(otherThan(0, 1, 0.9)).toBe(0);
  });
  it('a pair has room before the next', () => { expect(AXLE * 2).toBeLessThan(BEAT); });
});

describe('the camera\'s ways', () => {
  const hit = (c: Cue) => SOUNDS[c]?.hit ?? 2;
  it('into a room, out of it, from room to room, and the long ones', () => {
    expect([[0, 1, 3.4], [1, 2, 4.6], [2, 3, 3.6], [3, 4, 3], [4, 5, 7], [5, 6, 5.4], [6, 7, 4.4], [7, 8, 8], [8, 9, 4.4], [2, 1, 4.6]].map(([a, b, s]) => moveFor(a, b, s)))
      .toEqual(['go-short', 'go-in', 'go-short', 'go-short', 'go-long', 'go-in', 'go-short', 'go-long', 'go-short', 'go-out']);
  });
  it('the loudest moment lies where the camera is fastest: half-way', () => {
    for (const secs of [0.7, 1, 1.5, 2.2, 3, 3.4, 4.4, 5.4, 7, 8]) {
      const m = moveAt(0, 1, secs, hit), loud = m.wait + (hit(m.cue) - m.skip) / m.rate;
      expect(loud, `${secs} s`).toBeCloseTo(secs / 2, 5);
      expect(Math.min(m.wait, m.skip)).toBe(0);
      expect(m.until).toBeGreaterThan(secs);
    }
  });
});

describe('what takes the beds down', () => {
  it('a way does, for as long as it speaks; a line of words does not', () => {
    const d = new Duck();
    d.hear('words', 10); d.hear('call', 10); d.hear('gaze', 10);
    expect(d.level(10.1)).toBe(1);
    d.hear('go-short', 11);
    expect([10.9, 11, 13, 14].map((t) => d.level(t))).toEqual([1, DUCKED, DUCKED, 1]);
    expect(20 * Math.log10(DUCKED)).toBeCloseTo(-3, 1);
  });
  it('a landing still to come takes nothing down yet, and none that is called off', () => {
    const d = new Duck();
    d.hear('land', 20);
    expect([d.level(19), d.level(20.1)]).toEqual([1, DUCKED]);
    d.forget(19);
    expect(d.level(20.1)).toBe(1);
  });
});

describe('what comes by itself', () => {
  it('he passes before the hole: once a lap', () => {
    const m = new Moments(), got: number[] = [];
    for (let t = 0; t < 200; t += 1 / 15) { const lap = t % 66, e = lap > 58.5 && lap < 64.5 ? Math.sin(((lap - 58.5) / 6) * Math.PI) : 0; if (m.next(heard(4, { eclipse: e }), t) === 'eclipse') got.push(lap); }
    expect(got.length).toBe(3);
    for (const l of got) expect(l).toBeCloseTo(58.6, 0);
  });
  const said = (stop: number, more: (t: number) => Partial<Heard> = () => ({}), secs = 60) => { const m = new Moments(), out: [string, number][] = []; for (let t = 0; t < secs; t += 1 / 15) { const c = m.next(heard(stop, more(t)), t); if (c) out.push([c, t]); } return out; };
  it('the signal rings ONCE at the last stop, as it comes up, and nowhere else; again only for whoever left and came back (owner 2026-12-31: "get rid of the subsequent bell ringing ... only one bell ring at the start is enough")', () => {
    const calls = said(LAST, () => ({}), 200);
    expect(calls.length).toBe(1);
    expect(calls[0][0]).toBe('call'); expect(calls[0][1]).toBeGreaterThan(1.5); expect(calls[0][1]).toBeLessThan(2.5);
    for (let p = 0; p < LAST; p++) expect(said(p)).toEqual([]);
    const m = new Moments(), got: string[] = [];
    for (let t = 0; t < 40; t += 1 / 15) { const c = m.next(heard(t > 15 && t < 20 ? LAST - 1 : LAST), t); if (c === 'call') got.push(c); }
    expect(got.length).toBe(2);
  });
  it('the energy goes through him: once for each front, in the rooms too, never two within 1.5 s', () => {
    for (const stop of [0, 3, 5]) expect(said(stop, (t) => ({ pulse: 4 + Math.floor(t / 4) })).map(([c, t]) => [c, Math.round(t)])).toEqual(Array.from({ length: 14 }, (_, i) => ['pulse', 4 * (i + 1)]));
    const fast = said(0, (t) => ({ pulse: Math.floor(t * 3) }));
    fast.slice(1).forEach(([, t], i) => expect(t - fast[i][1]).toBeGreaterThanOrEqual(1.5));
  });
  it('his head turns: heard as it sets off, where he is in sight, at most once in 14 s', () => {
    const turning = (t: number) => (t % 5 < 3 ? 0.45 * Math.sin((Math.PI * (t % 5)) / 3) : 0), turns = said(3, (t) => ({ turning: turning(t) }));
    expect(turns.length).toBeGreaterThanOrEqual(4);
    expect(turns.every(([c]) => c === 'gaze')).toBe(true);
    turns.slice(1).forEach(([, t], i) => expect(t - turns[i][1]).toBeGreaterThanOrEqual(14));
    expect(said(3, (t) => ({ turning: turning(t), him: { pan: 0, ahead: -0.4, near: 0.5 } }))).toEqual([]);
  });
  it('a hologram that comes up says so once; the one that stood at the start does not', () => {
    const m = new Moments(), got: (Cue | null)[] = [];
    for (let i = 0; i <= 600; i++) got.push(m.next(heard(0, { place: (i / 600) * 9 }), i / 15));
    expect(got.filter((c) => c === 'holo-on').length).toBe(2);
  });
  it('nothing in the flight', () => { const m = new Moments(); for (let t = 0; t < 60; t++) expect(m.next(heard(9, { flying: t / 10, eclipse: t % 2, pulse: t, turning: t % 2 }), t)).toBe(null); });
});

describe('what is fetched and held', () => {
  it('nothing for a visitor who saves data, with SFX off, or in a hidden tab', () => {
    expect(mayLoad({ sfx: true, hidden: false, saves: false })).toBe(true);
    for (const no of [{ sfx: false }, { hidden: true }, { saves: true }]) expect(mayLoad({ sfx: true, hidden: false, saves: false, ...no })).toBe(false);
  });
  const order = (place: number, to = place, weak = false) => { const got: (Loop | Cue)[] = []; for (let n = nextFor(place, to, weak, (x) => got.includes(x)); n; n = nextFor(place, to, weak, (x) => got.includes(x))) got.push(n); return got; };
  it('the beds first, then the cues, each once', () => {
    const got = order(0), first = got.findIndex((n) => (CUES as readonly string[]).includes(n));
    expect(new Set(got).size).toBe(got.length);
    expect(got.slice(0, first)).toEqual(['space', 'wind', 'gusts', 'hole', 'him', 'train', 'city', 'house', 'holo']);
    expect(got.slice(first).every((n) => (CUES as readonly string[]).includes(n))).toBe(true);
  });
  it('a room\'s bed from the stop before it to the one after, the signal only at the end, the flight all the way', () => {
    for (const [stop, n] of ROOM) for (let p = 0; p <= LAST; p++) expect(heldAt(n, p, p), `${n} at ${p}`).toBe(Math.abs(p - stop) <= 1);
    expect(heldAt('r-technical', 0, 7)).toBe(true);
    expect([0, 7, 8, 9].map((p) => heldAt('call', p, p))).toEqual([false, false, true, true]);
    for (const n of ['press', 'fly', 'mosh'] as const) for (let p = 0; p <= LAST; p++) expect(heldAt(n, p, p)).toBe(true);
  });
  it('at the signal the flight comes before all: the press may be the first thing done there', () => {
    expect(order(LAST).slice(0, 3)).toEqual(['press', 'fly', 'mosh']);
    expect(order(2, LAST).slice(0, 3)).toEqual(['press', 'fly', 'mosh']);
  });
  it('unpacked it is never more than 40 MB, the files beside it, and much less on a weak machine', () => {
    const files = Object.keys(SOUNDS).reduce((s, n) => s + statSync(`public/content/film/sound/${n}.m4a`).size, 0);
    const mb = (names: (Loop | Cue)[], weak: boolean) => (files + names.reduce((s, n) => s + (SOUNDS[n] ? SOUNDS[n]!.secs * rateFor(SOUNDS[n]!.rate, weak) * SOUNDS[n]!.ch * 4 : 0), 0)) / 1e6;
    for (let p = 0; p <= LAST; p++) {
      expect(mb(order(p), false), `at stop ${p}`).toBeLessThan(40);
      expect(mb(order(p, p, true), true), `at stop ${p}, weak`).toBeLessThan(28);
    }
    // (on the way over everything, the first room and the last at once)
    expect(mb(order(3, 7), false)).toBeLessThan(40);
    for (const n of SPARED) expect(order(0, 0, true)).not.toContain(n);
  });
});

describe('the site\'s own engine', () => {
  // (made inside the first click the context held the picture for 183 ms on a slowed machine)
  it('its context is made at a moment the film chooses, once, asleep, and not with SFX off', async () => {
    let made = 0;
    const node = () => ({ gain: { value: 1 }, connect: () => {} });
    vi.resetModules();
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
    vi.stubGlobal('navigator', { maxTouchPoints: 0 });
    vi.stubGlobal('document', new EventTarget());
    vi.stubGlobal('AudioContext', class extends EventTarget { state = 'suspended'; destination = {}; constructor() { super(); made++; } createGain = node; createAnalyser = node; });
    try {
      const { sound } = await import('../src/lib/sound');
      sound.enabled = false; sound.warm();
      expect(made).toBe(0);
      sound.enabled = true; sound.warm(); sound.warm();
      expect(made).toBe(1);
      expect(sound.bus()).toBe(null); // (asleep: nothing is played into it before a click)
    } finally { vi.unstubAllGlobals(); }
  });
});

describe('the files', () => {
  const dir = 'public/content/film/sound';
  it('every sound that is asked for is there, and nothing else', () => {
    expect(Object.keys(SOUNDS).sort()).toEqual([...LOOPS, ...CUES].sort());
    expect(readdirSync(dir).sort()).toEqual([...LOOPS, ...CUES].map((n) => `${n}.m4a`).sort());
    expect(SET).toMatch(/^[0-9a-f]{8}$/);
  });
  it('a loop\'s own sound stands on both sides of its points; a take ends before the next', () => {
    for (const n of LOOPS) { const s = SOUNDS[n]!; expect(s.loop![0]).toBeGreaterThanOrEqual(0.02); expect(s.loop![1]).toBeLessThanOrEqual(s.secs - 0.02); }
    for (const s of Object.values(SOUNDS)) s.takes?.forEach(([a, l], i, all) => expect(a + l).toBeLessThanOrEqual((all[i + 1]?.[0] ?? s.secs) + 1e-9));
  });
  it('small', () => { expect(readdirSync(dir).reduce((s, f) => s + statSync(`${dir}/${f}`).size, 0)).toBeLessThan(3.2e6); });
  it('nothing in the repository says where they come from', () => {
    expect(existsSync(`${dir}/beds.json`)).toBe(false);
    for (const f of ['sound-map.ts', 'sound-mix.ts', 'sound-desk.ts', 'sound.ts', 'heard.ts']) expect(readFileSync(`src/about/film/${f}`, 'utf8')).not.toMatch(/\.wav|\.aif|[A-Z]:[\\/]/i);
  });
});
