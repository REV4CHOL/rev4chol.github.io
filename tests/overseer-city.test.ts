import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import city from '../src/works/overseer/city.json';
import god from '../src/works/overseer/god.json';
import { LAP, MOMENTS, OF_ONE, paceAt, partAt, platesAt, REACH, ROOM, roundThem, RUNS, SPEED, stepAt, turnAt, type Three } from '../src/works/overseer/city-plan';
import { onRing, SIDES, STILL } from '../src/works/overseer/ring-plan';

/** THE SHIFTING CITY ON THE GOD'S RAILWAY (owner, 2026-12-30: "carrying a whole shfting city on it", "make it run infinitely
 *  in a loop on the tracks", "riding the other way on the train track"). */
const file = readFileSync(`public/content/overseer/${city.solids}`), { vertices, indices, poses } = city.bytes;
const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
const corners = new Int16Array(bytes, 0, vertices / 2), facing = new Int8Array(bytes, 0, vertices), which = new Uint16Array(bytes, vertices, indices / 2), ways = new Int16Array(bytes, vertices + indices, poses / 2);
const draws = readFileSync('src/works/overseer/city.ts', 'utf8');
const dot = (a: Three, b: Three): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe('the way it rides', () => {
  it('is from left to right before him and back behind him, at one pace, for ever', () => {
    for (let t = STILL; t < STILL + LAP; t += 2.5) {
      const now = platesAt(t), soon = platesAt(t + 1);
      now.forEach((p, i) => {
        const dx = soon[i].x - p.x;
        if (p.near > 150) expect(dx).toBeGreaterThan(0);
        if (p.near < -150) expect(dx).toBeLessThan(0);
        if (Math.abs(p.near) > 1) expect(p.before).toBe(p.near > 0);
      });
    }
    platesAt(STILL + LAP + 3).forEach((p, i) => { const q = platesAt(STILL + 3)[i]; expect([p.x, p.y]).toEqual([q.x, q.y]); });
    expect(SPEED).toBe(50); // (owner, 2026-12-30: "The train need to go x2.5 faster"; it was 20)
    expect(LAP).toBeGreaterThan(60); expect(SPEED / RUNS[2]).toBe(1); expect(SPEED / RUNS[1]).toBe(2); // (whole dots a picture)
  });
  it('goes in whole steps, each as long as the last, on a screen of any rate', () => {
    for (const rate of RUNS) for (const hz of [60, 75, 144]) {
      const long: number[] = []; let rode = stepAt(STILL, rate);
      for (let i = 1; i < hz * 4; i++) { const to = stepAt(STILL + i / hz, rate); if (to > rode) { long.push((to - rode) * SPEED); rode = to; } expect(STILL + i / hz - rode).toBeLessThan(1 / rate + 1e-5); }
      for (const l of long) expect(l).toBeCloseTo(SPEED / rate, 6);
      expect(Math.abs(long.length - 4 * rate)).toBeLessThanOrEqual(2);
    }
  });
  it('goes on with every picture where a floor draws thirty a second: no step falls out (it stood still five times a second)', () => {
    const steps = (tier: 0 | 1 | 2, hz: number): number[] => { const list: number[] = []; let rode = STILL; for (let i = 1; i <= hz; i++) { const to = stepAt(STILL + i / hz, paceAt(tier, 1000 / hz)); list.push((to - rode) * SPEED); rode = to; } return list.slice(1); };
    for (const tier of [1, 2] as const) for (const s of steps(tier, 30)) expect(s).toBeCloseTo(SPEED / 30, 6);
    for (const tier of [0, 1, 2] as const) for (const hz of [60, 75]) expect(paceAt(tier, 1000 / hz)).toBe(RUNS[tier]); // (a screen that is quicker than the steps keeps them)
    expect(paceAt(0, 1000 / 30)).toBe(RUNS[0]);
  });
  it('goes round his raised arm, never through it (owner, 2026-12-30: "wouldnt have to no-clip through the god\'s arm")', () => {
    // (his arm and hand are 209 dots deep behind his middle and 58 before it, as scripts/overseer/bake.py builds them; a plate is 24 dots to each side of the rails)
    const reach = Math.min(...god.parts.filter((p) => ['nightarm', 'palm', 'thumb'].includes(p.name)).map((p) => p.pic[4] - god.middle[0]));
    expect(reach).toBeLessThan(-490);
    for (let a = 0; a < 2 * Math.PI; a += 0.01) for (const up of [0, 50]) { const inner = onRing(a, -24, up); if (inner.x < 0 && inner.near > -209 && inner.near < 58) expect(inner.x).toBeLessThan(reach - 12); }
    expect(onRing(Math.PI, -24).x).toBeLessThan(reach - 60); // (and there is sky to be seen between them)
  });
  it('keeps its plates nose to tail, all before him four seconds after the floor opened', () => {
    const plates = platesAt(STILL + 4);
    for (const p of plates) expect(p.before).toBe(true);
    for (let i = 1; i < plates.length; i++) expect(plates[i].a).toBeGreaterThan(plates[i - 1].a); // (the first is in front)
  });
  it('turns with the line: forward is along the rails, and its three axes stay square', () => {
    for (let a = 0; a < 6.28; a += 0.1) {
      const { ahead, up, side } = turnAt(a), p = onRing(a), q = onRing(a - 0.001), way: Three = [q.x - p.x, p.y - q.y, q.near - p.near], long = Math.hypot(...way);
      for (const v of [ahead, up, side]) expect(dot(v, v)).toBeCloseTo(1);
      expect(dot(ahead, up)).toBeCloseTo(0); expect(dot(ahead, side)).toBeCloseTo(0); expect(dot(up, side)).toBeCloseTo(0);
      expect(dot(ahead, way) / long).toBeGreaterThan(0.999);
    }
  });
});

describe('its solids', () => {
  it('are the file the page asks for, whole, and as light as a picture', () => {
    expect(file.length).toBe(vertices + indices + poses);
    expect(file.length).toBeLessThan(360_000); expect(statSync(`public/content/overseer/${city.file}`).size).toBeLessThan(30_000);
    let corner = 0, index = 0, pose = 0;
    for (const p of city.plates) { expect(p.vertex[0]).toBe(corner); expect(p.index[0]).toBe(index); expect(p.pose).toBe(pose); corner += p.vertex[1]; index += p.index[1]; pose += p.parts; expect(p.vertex[1]).toBeLessThan(65536); }
    expect(corner * 16).toBe(vertices); expect(index * 2).toBeLessThanOrEqual(indices); expect(pose * MOMENTS * OF_ONE * 2).toBe(poses);
  });
  it('stay in what is drawn of them, wherever they are and whatever has shifted', () => {
    const parts = new Float32Array(12 * 32), over: string[] = [];
    parts[0] = parts[5] = parts[10] = 1;
    // the eight corners of every part's box, which hold all of it
    const boxes = city.plates.map((p) => {
      const all = Array.from({ length: p.parts + 1 }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
      for (let v = p.vertex[0]; v < p.vertex[0] + p.vertex[1]; v++) { const b = all[facing[v * 16 + 11]]; for (let k = 0; k < 3; k++) { const c = corners[v * 8 + k] / city.unit; b[k] = Math.min(b[k], c); b[k + 3] = Math.max(b[k + 3], c); } }
      return all;
    });
    // (all the way round, and in the last kept moment before each loop leaps, where a part goes on past what is kept)
    const when = Array.from({ length: Math.ceil(LAP / 1.7) }, (_, i) => STILL + i * 1.7), leaps = [...new Set(city.plates.flatMap((q) => Array.from({ length: q.parts * MOMENTS }, (_, n) => {
      const at = (i: number): number => ways[((q.pose + Math.floor(n / MOMENTS)) * MOMENTS + (i % MOMENTS)) * OF_ONE + 9] / city.unit, i = n % MOMENTS;
      return Math.abs(at(i + 1) - at(i)) > 4 ? i : -1; })).filter((i) => i >= 0))];
    expect(leaps.length).toBeGreaterThan(2);
    for (let n = 0; n * city.period < LAP; n++) for (const i of leaps) when.push((Math.ceil(STILL / city.period) + n) * city.period + ((i + 0.98) * city.period) / MOMENTS);
    for (const t of when) platesAt(t).forEach((p, i) => {
      const { ahead, up, side } = turnAt(p.a), [bx, by, bw, bh] = SIDES[p.before ? 1 : 0], q = city.plates[i];
      for (let k = 0; k < q.parts; k++) partAt(ways, q.pose + k, t, parts, 12 * (k + 1));
      boxes[i].forEach((b, k) => { if (b[0] > b[3]) return; for (let c = 0; c < 8; c++) {
        const at = [b[c & 1 ? 3 : 0], b[c & 2 ? 4 : 1], b[c & 4 ? 5 : 2], 1], [x, y, z] = [0, 1, 2].map((r) => at.reduce((s, v, n) => s + v * parts[k * 12 + r * 4 + n], 0));
        const dx = ahead[0] * x + up[0] * y + side[0] * z, dy = -(ahead[1] * x + up[1] * y + side[1] * z);
        if (Math.abs(dx) > REACH.side || dy < -REACH.up || dy > REACH.down) over.push(`reach ${i}.${k} ${Math.round(dx)} ${Math.round(dy)}`);
        if (p.x + dx < bx || p.x + dx > bx + bw || p.y + dy < by || p.y + dy > by + bh) over.push(`box ${i}.${k} at ${t.toFixed(1)}: ${Math.round(p.x + dx)} ${Math.round(p.y + dy)}`);
      } });
    });
    expect([...new Set(over)].slice(0, 12)).toEqual([]);
    for (let t = STILL; t < STILL + LAP; t += 0.05) for (const side of [true, false]) { // (and the city's own small picture holds it)
      const here = platesAt(t).filter((p) => p.before === side);
      if (here.length) { const [, , w, h] = roundThem(here); expect(w).toBeLessThanOrEqual(ROOM[0]); expect(h).toBeLessThanOrEqual(ROOM[1]); }
    }
  });
  it('shift without a seam: every part is back where it was after a period, never bent; what jumps back holds first', () => {
    const now = new Float32Array(12), then = new Float32Array(12);
    for (let k = 0; k < poses / 2 / MOMENTS / OF_ONE; k++) for (let t = 0; t < city.period; t += city.period / 37) {
      partAt(ways, k, t, now, 0); partAt(ways, k, t + city.period, then, 0);
      now.forEach((v, i) => expect(v).toBeCloseTo(then[i], 1));
      for (let r = 0; r < 3; r++) expect(Math.hypot(now[r * 4], now[r * 4 + 1], now[r * 4 + 2])).toBeGreaterThan(0.95);
    }
    const jump = new Int16Array(MOMENTS * OF_ONE); // (a row of people who walk 20 dots and are back)
    for (let i = 0; i < MOMENTS; i++) { jump[i * OF_ONE] = jump[i * OF_ONE + 4] = jump[i * OF_ONE + 8] = 16384; jump[i * OF_ONE + 9] = Math.round((20 * i * city.unit) / MOMENTS); }
    const steps = Array.from({ length: 4 * MOMENTS }, (_, i) => { partAt(jump, 0, (i * city.period) / 4 / MOMENTS, now, 0); return now[3]; });
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThanOrEqual(steps[i - 1]); // (never seen sweeping back)
  });
  it('point only at corners of their own', () => {
    for (const p of city.plates) for (let i = p.index[0]; i < p.index[0] + p.index[1]; i++) if (which[i] >= p.vertex[1]) throw new Error(`plate at ${p.pose}: ${which[i]}`);
  });
});

describe('its coming', () => {
  const deep = readFileSync('src/works/overseer/deep.ts', 'utf8'), ring = readFileSync('src/works/overseer/ring.ts', 'utf8');
  it('is waited for by nothing: the storm and the hole stand without it, and it takes the line whenever it comes, once', () => {
    expect(deep.indexOf('build(soft, dots, clouds);')).toBeLessThan(deep.indexOf('void riders.then('));
    expect(deep).toContain('Promise.all([LIGHTS, DOTS, CLOUDS].map(design)).then(([soft, dots, clouds]) => {');
    expect(ring).toMatch(/ride\(bytes, sheet\) \{\s+if \(riders \|\| ended \|\| !webgl2\) return;/);
  });
  it('is at its own pace: a cloud painted between two of its steps neither moves it nor draws it again', () => {
    expect(ring).toContain('this.ridden = riders.draw(rode, before, anew);'); expect(ring).not.toContain('rode = t;'); expect(ring.match(/rode = step/g)).toHaveLength(2); // (its own step; the first picture and every one after a loss)
    expect(draws).toContain('if (!anew && t === last && before === side) return shown.visible;'); expect(ring).toContain('q.draw(t, true); at = t; };');
  });
});

describe('what it costs', () => {
  it('is drawn once a dot at FULL, half as often at BALANCED, a fifth at LITE; one small picture, its far sides left out', () => {
    expect([...RUNS]).toEqual([SPEED / 5, SPEED / 2, SPEED]);
    expect(draws).toContain('mesh.state.culling = true;'); expect(draws).toContain('if (!here.length) return false;');
    expect(draws.match(/RenderTexture\.create/g)).toHaveLength(1); expect(draws).toContain('staysUp(picture);');
    for (const end of ['corners.destroy();', 'target.destroy();', 'picture.destroy(true);', 'quad.destroy();', 'dots.destroy();']) expect(draws).toContain(end);
  });
});
