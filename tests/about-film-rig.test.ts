import { describe, expect, it } from 'vitest';
import { CORE, FRONTS, SWELL, energy, frontsAt, openRig, pulses, swell } from '../src/about/film/rig';
import * as shaders from '../src/about/film/shaders';
import { STORY } from '../src/about/film/story';
import { blocks, head, mids } from './film-solids';

/** HE IS ALIVE (owner, 2026-12-30: "Make sure our god is animated too"; "his chest only breathing on the energy black mass particle side of his body. His
 *  other side is robotic metal, so it cannot be breathing ... more like energy pulsing, not normal human breathing"). */
const { names } = head.god, of = (n: string): number => names.indexOf(n), AHEAD = [-0.70711, -0.35355, 0.61237], SIDE = [0.9, 0.3, 0.3];
const metalOnly = ['machinearm', 'machinehand', 'machinehead', 'crown', 'ring', 'stray6', 'stray7', 'stray8', 'stray9', 'stray10'], massOnly = ['nightarm', 'palm', 'finger0', 'finger1', 'finger2', 'finger3', 'thumb', 'nighthead', 'cubeA', 'cubeB', 'cubeC', 'cubeD', 'stray0', 'stray5'];
const angle = (m: ArrayLike<number>): number => (Math.acos(Math.min(1, (m[0] + m[5] + m[10] - 1) / 2)) * 180) / Math.PI;

describe('the energy in the black half of him', () => {
  it('runs in the black mass alone: nothing of metal ever swells', () => {
    expect(blocks).toHaveLength(106);
    for (const q of blocks) { const n = names[q.bone]; if (metalOnly.includes(n)) expect(q.mass, n).toBe(false); if (massOnly.includes(n)) expect(q.mass, n).toBe(true); }
    expect(blocks.filter((q) => q.mass && names[q.bone] === 'trunk')).toHaveLength(5);
    const f = new Float32Array(FRONTS * 2);
    let most = 0;
    for (let t = 0; t < 80; t += 0.1) { frontsAt(t, f); for (const q of blocks) { const s = swell(q, f); if (q.mass) most = Math.max(most, s * q.half); else expect(s).toBe(0); } }
    expect(most).toBeGreaterThan(2.5); expect(most).toBeLessThan(8);
  });

  it('sets out from his chest and runs outwards: the palm has it later than the shoulder, and it goes out again', () => {
    const f = new Float32Array(FRONTS * 2), far = (n: string): number => Math.hypot(...mids[of(n)].map((v, r) => v - CORE[r])), begins = (d: number): number => { for (let t = 0; t < 12; t += 0.02) { f.fill(0); f[0] = t; f[1] = 1; if (energy(d, f) > 0.5) return t; } return Infinity; };
    expect(begins(far('nightarm'))).toBeLessThan(begins(far('palm')) - 0.8);
    expect(begins(far('palm'))).toBeLessThan(4);
    f.fill(0); f[0] = 9; f[1] = 1;
    expect(energy(0, f)).toBeLessThan(0.001);
  });

  it('has no beat of lungs or of a heart: no two pauses are the same, and none is short', () => {
    const at: number[] = [];
    for (let t = 0.01; t < 120; t += 0.01) if (pulses(t) > pulses(t - 0.01)) at.push(t);
    const gaps = at.slice(1).map((v, i) => v - at[i]);
    expect(at.length).toBeGreaterThan(14);
    expect(Math.min(...gaps)).toBeGreaterThan(3); expect(Math.max(...gaps)).toBeLessThan(11);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(2);
    expect(SWELL).toBeLessThan(0.05);
  });
});

describe('his body', () => {
  it('turns its head after what he looks at, both halves round one neck, slowly and not far', () => {
    const rig = openRig(names, mids);
    rig.pose(7, () => AHEAD, false); const ahead = angle(rig.moves[of('machinehead')]);
    rig.pose(7, () => SIDE, false); const turned = angle(rig.moves[of('machinehead')]);
    expect(ahead).toBeLessThan(3); expect(turned).toBeGreaterThan(8); expect(turned).toBeLessThan(18);
    expect(angle(rig.moves[of('nighthead')])).toBeCloseTo(turned, 0);
    for (const n of ['trunk', 'legs', 'machinearm', 'machinehand']) expect(angle(rig.moves[of(n)]), n).toBeLessThan(0.01);
  });

  it('never jumps: a sixtieth of a second later every part is a hair from where it was, for ever', () => {
    const rig = openRig(names, mids), look = (t: number): number[] => [0.6 * Math.sin(t * 0.3), 0.3, 0.8];
    for (const t of [0, 7.7, 66, 149.98, 150.02, 903.3]) {
      rig.pose(t, look, false);
      const was = rig.moves.map((m) => m.slice());
      rig.pose(t + 1 / 60, look, false);
      rig.moves.forEach((m, i) => { const p = mids[i], at = (q: ArrayLike<number>, r: number): number => q[r * 4] * p[0] + q[r * 4 + 1] * p[1] + q[r * 4 + 2] * p[2] + q[r * 4 + 3]; expect(Math.hypot(...[0, 1, 2].map((r) => at(m, r) - at(was[i], r))), `${names[i]} at ${t}`).toBeLessThan(0.9); });
    }
  });

  it('takes the ring of blocks round his head, each to the place of the one before it', () => {
    const rig = openRig(names, mids), first = of('ring'), at = (i: number): number[] => [0, 1, 2].map((r) => { const m = rig.moves[first + i], p = mids[first + i]; return m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3]; });
    rig.pose(0, () => AHEAD, false);
    for (const i of [4, 9, 15, 20]) expect(Math.hypot(...at(i).map((v, r) => v - mids[first + i][r]))).toBeLessThan(3);
    rig.pose(150 / 24, () => AHEAD, false);
    for (const i of [4, 9, 15]) expect(Math.hypot(...at(i).map((v, r) => v - mids[first + i + 1][r]))).toBeLessThan(5);
  });

  it('stands still with MOTION OFF, at any time', () => {
    const rig = openRig(names, mids);
    rig.pose(3, () => AHEAD, true); const was = rig.moves.map((m) => [...m]);
    rig.pose(88, () => AHEAD, true);
    rig.moves.forEach((m, i) => m.forEach((v, k) => expect(v).toBeCloseTo(was[i][k], 4)));
    expect([...rig.fronts].every((v) => v === 0)).toBe(true);
  });
});

describe('his light', () => {
  it('is the light he has on WORK (owner: "ensure the lighting on GOD looks like the lighting on GOd in the work section"): the dark curve at the end of every picture is undone for him first', () => {
    const his = shaders.GODF.match(/pow\(c, vec3\(1\.0 \/ ([\d.]+)\)\) \* uDark\.x/), last = Object.values(shaders).map(String).join('\n').match(/pow\(max\(x, vec3\(0\.0\)\), vec3\(([\d.]+)\)\)/);
    expect(his?.[1]).toBeDefined(); expect(his?.[1]).toBe(last?.[1]);
    for (const s of STORY) expect(s.dark[0]).toBeGreaterThanOrEqual(0.85);
  });
});
