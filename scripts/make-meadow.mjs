// THE MEADOW'S FILES (npm run meadow). The living scene on WORK's floor (src/works/meadow/) plays pictures made here:
//   public/content/meadow/cast.png    every frame of everyone in it, one sheet, each cut to its own pixels
//   public/content/meadow/ground.png  the ground as it rests (scripts/meadow/ground.mjs)
//   public/content/meadow/light.png   the numbers its shader moves the light and the wind by
//   src/works/meadow/scene.json       where each frame lies, the swimmers' loops, the files' version
// Commit all four. Run it again after any change to src/works/meadow/plan.ts, scripts/meadow/ or the rigs
// (scripts/figures/patchhouse, patchlake, patchmeadow; the sheep is the floor's own, from public/content/figures/).
//   npm run meadow                                 bakes the rigs in a headless Chrome (no window), then the files
//   node scripts/make-meadow.mjs --from <folder>   takes the rigs' bakes that lie there (<folder>/<set>/cast.png and
//                                                  cast.json) instead of baking them again
//   ... --keep <folder>                            leaves the rigs' bakes there, for --from
//   ... --out <folder>                             writes the four files there instead of into the repo
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { layGround } from './meadow/ground.mjs';
import { fewer, litFrame } from './meadow/lit.mjs';
import { readPng, writePng } from './meadow/png.mjs';
import { solveSwims } from './meadow/swims.mjs';

const SETS = ['patchhouse', 'patchlake', 'patchmeadow'], MAX_W = 2048;
const repo = fileURLToPath(new URL('../', import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? resolve(process.argv[i + 1]) : null; };
const stop = (msg) => { console.error(`make-meadow: ${msg} Nothing was written.`); process.exit(1); };
const from = arg('--from'), keep = arg('--keep'), out = arg('--out');

// 1. the rigs' bakes
const bakes = from ?? keep ?? mkdtempSync(join(tmpdir(), 'rvl-meadow-'));
if (!from) for (const set of SETS) {
  const r = spawnSync(process.execPath, [join(repo, 'scripts', 'make-figures.mjs'), '--set', set, '--out', join(bakes, set)], { cwd: repo, stdio: 'inherit', windowsHide: true });
  if (r.status !== 0) stop(`the bake of ${set} failed.`);
}
const figures = {};
const take = (png, map, only) => {
  if (!existsSync(png) || !existsSync(map)) stop(`${png} or its map is not there.`);
  const sheet = readPng(readFileSync(png));
  for (const [name, f] of Object.entries(JSON.parse(readFileSync(map, 'utf8')).figures)) if (!only || only.includes(name)) figures[name] = { ...f, sheet };
};
take(join(repo, 'public', 'content', 'figures', 'cast.png'), join(repo, 'src', 'lib', 'cast.json'), ['sheep']);
for (const set of SETS) take(join(bakes, set, 'cast.png'), join(bakes, set, 'cast.json'));

// 2. the plan, the very file the site reads
const vite = await createServer({ root: repo, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
const M = await vite.ssrLoadModule('/src/works/meadow/plan.ts');
const used = new Map(); // figure -> its clips that play
const plays = (fig, clip) => { if (!figures[fig]?.clips[clip]) stop(`the plan plays ${fig} ${clip}, which no rig has.`); if (!used.has(fig)) used.set(fig, new Set()); used.get(fig).add(clip); };
for (const s of M.standing()) plays(s.fig, 'idle');
for (const fig of ['ray', 'eel', 'roboangler', 'turtle', 'koi', 'robokoi', 'lakejelly']) if (!figures[fig]) stop(`no rig is named ${fig}.`);
const { loops, left, each } = solveSwims(M, figures);
console.log(`the swimmers (what still overlaps, 0 is nothing): ${each.join(', ')}; ${left} in all`);
for (const m of M.movers(loops)) for (let f = 0; f < M.DAY; f++) { const at = m.at(f); if (at) plays(m.fig, at.clip); }
await vite.close();

// 3. the sheet: each frame cut to its own pixels, a picture that comes twice kept once, packed in rows by height
const cuts = [], byPicture = new Map();
const map = {};
for (const [name, clips] of [...used].sort(([a], [b]) => (a < b ? -1 : 1))) {
  const f = figures[name], { data, w: SW } = f.sheet;
  map[name] = { w: f.w, h: f.h, anchor: f.anchor, clips: {} };
  for (const clip of [...clips].sort()) map[name].clips[clip] = f.clips[clip].map((c) => {
    let x0 = f.w, y0 = f.h, x1 = -1, y1 = -1;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (data[((c.y + y) * SW + c.x + x) * 4 + 3] > 127) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) return [0, 0, 0, 0, 0, 0]; // (an empty frame)
    const w = x1 - x0 + 1, h = y1 - y0 + 1, px = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((c.y + y0 + y) * SW + c.x + x0 + x) * 4; if (data[s + 3] > 127) { px[(y * w + x) * 4] = data[s]; px[(y * w + x) * 4 + 1] = data[s + 1]; px[(y * w + x) * 4 + 2] = data[s + 2]; px[(y * w + x) * 4 + 3] = 255; } }
    const key = `${w}x${h}:${createHash('sha256').update(px).digest('hex')}`;
    let cut = byPicture.get(key);
    if (!cut) { cut = { w, h, px, x: 0, y: 0, fig: name, dx: x0, dy: y0 }; byPicture.set(key, cut); cuts.push(cut); }
    return { cut, dx: x0, dy: y0 };
  });
}
cuts.sort((a, b) => b.h - a.h || b.w - a.w);
let X = 0, Y = 0, row = 0;
for (const c of cuts) { if (X + c.w > MAX_W) { X = 0; Y += row + 1; row = 0; } c.x = X; c.y = Y; X += c.w + 1; row = Math.max(row, c.h); }
// (the black hole's light on every one of them, once their pictures are known apart; the shadows are laid by the shapes themselves)
for (const c of cuts) litFrame(c.px, c.w, c.h, (x, y) => (y * c.w + x) * 4, c.fig, c.dx, c.dy);
const sheet = { w: MAX_W, h: Y + row, data: new Uint8Array(MAX_W * (Y + row) * 4) };
if (sheet.h > 4096) stop(`the sheet is ${sheet.h} px tall: more than an older machine's card takes.`);
for (const c of cuts) for (let y = 0; y < c.h; y++) sheet.data.set(c.px.subarray(y * c.w * 4, (y + 1) * c.w * 4), ((c.y + y) * MAX_W + c.x) * 4);
fewer(sheet.data);
// a frame in the map: [x, y, w, h, dx, dy]: its place in the sheet, and where it stands in its figure's box
for (const f of Object.values(map)) for (const k of Object.keys(f.clips)) f.clips[k] = f.clips[k].map((c) => (Array.isArray(c) ? c : [c.cut.x, c.cut.y, c.cut.w, c.cut.h, c.dx, c.dy]));

// 4. the ground, and the files
const shape = (fig) => {
  const f = map[fig], [x, y, w, h, dx, dy] = f.clips.idle[0], has = (i, j) => i >= 0 && j >= 0 && i < w && j < h && sheet.data[((y + j) * MAX_W + x + i) * 4 + 3] > 127;
  return { w: f.w, h: f.h, ax: f.anchor[0], ay: f.anchor[1], solid: (i, j) => has(i - dx, j - dy) };
};
const { ground, light } = layGround(M, shape);
fewer(ground.data);
const files = { 'cast.png': writePng(sheet), 'ground.png': writePng(ground), 'light.png': writePng(light) };
const sum = createHash('sha256'); for (const b of Object.values(files)) sum.update(b);
const scene = JSON.stringify({ v: sum.digest('hex').slice(0, 10), size: [sheet.w, sheet.h], loops, figures: map }) + '\n';
const pictures = out ?? join(repo, 'public', 'content', 'meadow');
mkdirSync(pictures, { recursive: true });
for (const [name, b] of Object.entries(files)) writeFileSync(join(pictures, name), b);
writeFileSync(join(out ?? join(repo, 'src', 'works', 'meadow'), 'scene.json'), scene);
if (!from && !keep) rmSync(bakes, { recursive: true, force: true });
console.log(`cast.png ${sheet.w} x ${sheet.h}, ${cuts.length} pictures; ${Object.entries(files).map(([n, b]) => `${n} ${(b.length / 1024).toFixed(0)} KB`).join(', ')}; scene.json ${(scene.length / 1024).toFixed(0)} KB`);
process.exit(0);
