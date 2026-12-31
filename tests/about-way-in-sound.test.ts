import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { OVER_TO } from '../src/about/film/sound-desk';
import { SOUNDS } from '../src/about/film/sound-map';
import { STANDS } from '../src/about/film/mosh-plan';

// THE SOUND OF THE WAY INTO CONTACT, READ FROM THE FILES THEMSELVES (owner, 2026-12-31: "Dont make it hurt my ear. Also I want the SFX constant ... the SFX at the end has more reverb,
// and a more gradual end rather than abrupt cut"). Before it: three swells with holes between them (48 dB from the loudest to the quietest), a cut of 45 dB in a fifth of a second, a
// landing that jumped 12 dB, and silence 2.4 s after it. Needs ffmpeg, like loop-frames.test.ts, and stands aside without it.
const RATE = 24000, has = spawnSync('ffmpeg', ['-version']).status === 0;
/** the file at the level it plays at; `from` and `to`: only what lies between these, Hz */
function heard(name: 'press' | 'fly' | 'mosh', from = 60, to = 11000): Float32Array {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', `public/content/film/sound/${name}.m4a`, '-af', `highpass=f=${from},highpass=f=${from},lowpass=f=${to},lowpass=f=${to},volume=${SOUNDS[name]!.db}dB`, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1e8 });
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.byteLength >> 2);
}
const level = (x: Float32Array, t: number, w = 0.4): number => { let e = 0, n = 0; for (let i = Math.max(0, Math.round((t - w / 2) * RATE)); i < Math.min(x.length, Math.round((t + w / 2) * RATE)); i++, n++) e += x[i] * x[i]; return 10 * Math.log10(e / Math.max(1, n) + 1e-12); };
const over = (x: Float32Array, a: number, b: number, step = 0.1, w = 0.4): number[] => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => level(x, a + i * step, w));
const spread = (l: number[]): number => Math.max(...l) - Math.min(...l);

/** as an ear hears it, LUFS, at the level it plays at */
const loud = (name: 'fly' | 'mosh', to: number): number => Number(/I:\s+(-?[\d.]+) LUFS/.exec(spawnSync('ffmpeg', ['-nostats', '-i', `public/content/film/sound/${name}.m4a`, '-t', String(to), '-af', `volume=${SOUNDS[name]!.db}dB,ebur128`, '-f', 'null', '-']).stderr.toString().split('Summary').at(-1)!)![1]);

describe.skipIf(!has)('the way into CONTACT is one river', () => {
  // (the desk's chain adds 2.7 dB: -23.5 LUFS in the film's mix, measured on renders with the press at a quiet and at a loud moment of the lap, CONTACT four seconds late, and on a weak machine's
  //  desk. The train shot, the owner's measure of what is loud enough, stands at -26 there; the last scene at -19 to -26.5. At -22 the press stepped 4 dB over a quiet moment)
  it('it is as loud as the scenes are, never louder', () => {
    for (const [n, to] of [['fly', SOUNDS.fly!.loop![1]], ['mosh', STANDS]] as const) { const l = loud(n, to); expect(l, n).toBeLessThan(-25.2); expect(l, n).toBeGreaterThan(-28); }
  });
  const fly = heard('fly'), mosh = heard('mosh'), [a, z] = SOUNDS.fly!.loop!;
  it('the flight stands still in level once it has taken over from the world, and goes round for as long as the page needs', () => {
    expect(spread(over(fly, 3, z)), 'from 3 s to the end of its round').toBeLessThan(3);
    // (as it comes up under the world it only ever rises)
    const up = over(fly, 0.3, 3, 0.3); for (let i = 1; i < up.length; i++) expect(up[i] - up[i - 1]).toBeGreaterThan(-1.5);
    expect(z - a).toBeGreaterThan(3); expect(a).toBeGreaterThan(5.2); // (the break-through comes at 5.2 at the earliest)
    // THE SEAM: what follows the round's last moment is what its first is made of
    for (const d of [0.01, 0.1, 0.4]) expect(Math.abs(level(fly, a + d, 0.02) - level(fly, z + d, 0.02))).toBeLessThan(1.5);
  });
  it('the break-through is the same river: no hole, no blow, where one goes over into the other and as CONTACT stands', () => {
    const river = over(fly, a, z).reduce((s, v) => s + v, 0) / over(fly, a, z).length;
    for (const v of over(mosh, 5 * OVER_TO, STANDS)) expect(Math.abs(v - river)).toBeLessThan(2.5);
    // (one down, the other up, by curves that belong to one another: their sum stands still)
    for (let t = 0.1; t < 1; t += 0.05) { const gone = 10 ** (river / 10) * Math.exp((-2 * t) / OVER_TO); expect(Math.abs(10 * Math.log10(gone + 10 ** (level(mosh, t, 0.1) / 10)) - river)).toBeLessThan(3.5); }
  });
  it('the end is a long fade: nothing falls away, nothing is cut, ten seconds after CONTACT stands it is still going', () => {
    const l = over(mosh, STANDS, SOUNDS.mosh!.secs - 0.2, 0.5), top = l[0];
    for (let i = 1; i < l.length && l[i - 1] > top - 45; i++) { expect(l[i] - l[i - 1], `at ${(STANDS + i / 2).toFixed(1)} s`).toBeGreaterThan(-5); expect(l[i] - l[i - 1]).toBeLessThan(0.6); }
    expect(level(mosh, STANDS + 2)).toBeGreaterThan(top - 8); expect(level(mosh, STANDS + 5)).toBeGreaterThan(top - 26);
    expect(level(mosh, SOUNDS.mosh!.secs - 0.1, 0.2)).toBeLessThan(top - 60); // (and its last moment is silence: the file's end is not heard)
  });
  it('nothing in it is sharp: 2 to 5.5 kHz, where an ear is touchiest, lies well under the rest, and no peak comes near the top', () => {
    for (const n of ['press', 'fly', 'mosh'] as const) {
      const whole = n === 'fly' ? fly : n === 'mosh' ? mosh : heard(n), sharp = heard(n, 2000, 5500), end = n === 'mosh' ? 4 : whole.length / RATE - 0.3;
      if (n !== 'press') expect(Math.max(...over(sharp, 0.3, end))).toBeLessThan(-34); // (they reached -20)
      let peak = 0; for (const v of whole) peak = Math.max(peak, Math.abs(v)); expect(20 * Math.log10(peak), n).toBeLessThan(-11);
    }
    expect(Math.max(...over(heard('press'), 0.1, 1.6, 0.05, 0.1)), 'the press is no louder than the river').toBeLessThan(Math.max(...over(fly, 3, z)) + 3);
  });
});
