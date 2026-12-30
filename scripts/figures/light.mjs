// THE BLACK HOLE'S LIGHT ON THE CAST (owner, 2026-12-30: "the train should also have our cinema lighting effect too, as well as the
// critters"; of three strengths they took "C: Deep"). It is painted into their one sheet, so the page pays nothing for it: they are
// never turned round, each way they look has pictures of its own. An edge with the open sky over it or to its right burns, their
// middles stand in the night, the side away from the hole is nearly out; a lamp of theirs keeps its light.
//   scripts/figures/cast.png          the cast as the rigs were photographed (make-figures.mjs; the meadow's sheep and the teddy's
//                                     toys are cut from this one)
//   public/content/figures/cast.png   the same, lit: what the floor shows. No picture moves and no outline changes.
//   npm run figures:light             lights them again (after a change here); npm run figures does it by itself
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fewer } from '../meadow/lit.mjs';
import { readPng, writePng } from '../meadow/png.mjs';

/** THE LOOK: how light their middles are, the side to the hole, the side away from it, and an edge */
const Q = { middle: 0.54, sun: 1.15, shade: 0.2, rim: 0.92 };
const MIDDLE = [1, 0.97, 1.05], SUN = [1.04, 1.02, 1.1], SHADE = [0.8, 0.76, 1.15], RIM = [226, 214, 255];
/** the way to the hole on a picture (y down), and the colours a sheet may keep */
const TO = [0.8, -0.6], MOST = 96;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (v, a, b) => { const q = clamp((v - a) / (b - a)); return q * q * (3 - 2 * q); };
const grey = (d, i) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
/** lime and pink at their full are lamps */
const shines = (d, i) => (d[i] > 180 && d[i + 1] > 235 && d[i + 2] < 60) || (d[i] > 240 && d[i + 1] < 70);

/** the sheet of `figures` (cast.json's) under the hole's light, as a PNG */
export function lightCast(png, figures) {
  const { w, h, data } = readPng(png), out = new Uint8Array(data);
  for (const f of Object.values(figures)) {
    const done = new Set();
    for (const c of Object.values(f.clips).flat()) {
      if (done.has(`${c.x} ${c.y}`)) continue;
      done.add(`${c.x} ${c.y}`);
      const at = (x, y) => ((c.y + y) * w + c.x + x) * 4, solid = (x, y) => x >= 0 && y >= 0 && x < f.w && y < f.h && data[at(x, y) + 3] > 127;
      let top = f.h, foot = 0;
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (solid(x, y)) { top = Math.min(top, y); foot = Math.max(foot, y); }
      const deep = clamp((foot - top) * 0.16, 3, 12);
      /** the open sky that way, with no more than their black line between */
      const open = (dx, dy) => {
        for (let s = 1; s < 5; s++) { const X = Math.round(dx * s), Y = Math.round(dy * s); if (!solid(open.x + X, open.y + Y)) return 1; if (grey(data, at(open.x + X, open.y + Y)) > 26) return 0; }
        return 0;
      };
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
        const i = at(x, y);
        if (!solid(x, y) || shines(data, i) || grey(data, i) < 16) continue; // (nothing, a lamp, their line)
        if (!solid(x + 1, y) && !solid(x - 1, y) && !solid(x, y - 1) && !solid(x, y + 1)) continue; // (a dot alone is light: the saucer's beam)
        let side = 0, back = 0;
        for (let s = 1; s < 34; s++) { if (solid(Math.round(x + TO[0] * s), Math.round(y + TO[1] * s))) side++; if (solid(Math.round(x - TO[0] * s), Math.round(y - TO[1] * s))) back++; }
        const sun = Math.round(clamp(1 - side / deep) * 3) / 3, shade = (Math.round(clamp(1 - back / (deep * 1.4)) * soft(side, deep * 0.4, deep * 1.2) * 3) / 3) * (1 - sun);
        open.x = x; open.y = y;
        const rim = Math.round(Math.max(open(1, 0), open(0, -1), open(0.75, -0.75)) * Q.rim * 4) / 4;
        for (let k = 0; k < 3; k++) {
          const lit = data[i + k] * ((Q.middle * MIDDLE[k] * (1 - sun) + Q.sun * SUN[k] * sun) * (1 - shade) + Q.shade * SHADE[k] * shade);
          out[i + k] = clamp(lit + (RIM[k] - lit) * rim, 0, 255);
        }
      }
    }
  }
  fewer(out, MOST);
  return writePng({ w, h, data: out });
}
export const stamp = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 10);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const near = (p) => fileURLToPath(new URL(p, import.meta.url)), map = JSON.parse(readFileSync(near('../../src/lib/cast.json'), 'utf8'));
  const lit = lightCast(readFileSync(near('cast.png')), map.figures);
  writeFileSync(near('../../public/content/figures/cast.png'), lit);
  writeFileSync(near('../../src/lib/cast.json'), JSON.stringify({ ...map, v: stamp(lit) }) + '\n');
  console.log(`public/content/figures/cast.png: ${(lit.length / 1024).toFixed(1)} KB, v ${stamp(lit)}`);
}
