// THE SMALL LOOPS (npm run walls, after the wall videos). For every film's loop, the lighter copies WORK opens with on a PC:
// public/content/small/<slug>-<rows>.mp4, and small.json, which says what each was made from. The rules are
// src/lib/small-loops.ts; this file only reads the loops and runs ffmpeg. The loops themselves are never touched.
// A copy holds its loop's very frames at its very times: on the floor the one takes the other's place while both play.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pickLoopFiles } from '../src/lib/loop-files.ts';
import { smallName, smallRowsFor } from '../src/lib/small-loops.ts';

// CRF 22 at x264's slowest useful preset. A film of fine grain or fast leaves needs more: FINER (measured against the loops
// at the copies' own size, 2027-01-01: these fell under the rest).
const CRF = 22;
const FINER = { mistchild: 20, philia: 20, 'electric-fish': 20, 'far-east': 21, deathman: 21 };

const root = fileURLToPath(new URL('../public/content/', import.meta.url));
const outFlag = process.argv.indexOf('--out');
const outDir = outFlag > 0 ? resolve(process.argv[outFlag + 1]) : join(root, 'small');
const tmp = mkdtempSync(join(tmpdir(), 'rvl-small-'));
const stop = (msg) => {
  rmSync(tmp, { recursive: true, force: true });
  console.error(`make-small-loops: ${msg} Nothing was written.`);
  process.exit(1);
};
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

const films = JSON.parse(readFileSync(join(root, 'projects.json'), 'utf8')).filter((e) => e && e.slug && !e.blank && !e.gap);
const map = {};
const jobs = [];
for (const f of films) {
  const dir = join(root, 'projects', f.slug);
  let files = [];
  try { files = readdirSync(dir); } catch { /* no folder: reported below */ }
  const file = pickLoopFiles(files, f.film && f.film.type === 'local' && f.film.src ? [f.film.src] : [])[0];
  if (!file) stop(`${f.slug} has no loop file.`);
  const src = join(dir, file);
  const p = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', src], { encoding: 'utf8' });
  if (p.status !== 0) stop(`the loop of ${f.slug} (${file}) cannot be read (ffprobe must be on the PATH).`);
  const { width, height } = JSON.parse(p.stdout).streams[0];
  const bytes = readFileSync(src);
  map[f.slug] = { loop: { file, bytes: bytes.length, sha256: sha(bytes) }, copies: [] };
  for (const rows of smallRowsFor(width, height)) jobs.push({ slug: f.slug, src, rows, width: 2 * Math.round((rows * width) / height / 2) });
}

const encode = ({ slug, src, rows, width }) => new Promise((done, fail) => {
  const out = join(tmp, smallName(slug, rows));
  const p = spawn('ffmpeg', [
    '-v', 'error', '-y', '-i', src, '-an', '-vf', `scale=${width}:${rows}:flags=lanczos,setsar=1`, '-fps_mode', 'passthrough',
    '-c:v', 'libx264', '-preset', 'veryslow', '-profile:v', 'high', '-crf', String(FINER[slug] ?? CRF), '-x264-params', 'aq-mode=3:threads=2',
    '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-map_metadata', '-1', '-movflags', '+faststart', out,
  ], { stdio: ['ignore', 'ignore', 'inherit'] });
  p.on('error', fail);
  p.on('close', (code) => (code === 0 ? done() : fail(new Error(`ffmpeg failed on ${slug}`))));
});
const queue = [...jobs];
const hand = async () => { for (let j = queue.shift(); j; j = queue.shift()) await encode(j); };
try {
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(cpus().length / 3)) }, hand));
} catch (e) { stop(`${e.message}.`); }

let total = 0;
for (const { slug, rows } of jobs) {
  const bytes = readFileSync(join(tmp, smallName(slug, rows)));
  if (bytes.length >= map[slug].loop.bytes) continue; // (no lighter than the loop: no use)
  total += bytes.length;
  map[slug].copies.push([rows, sha(bytes).slice(0, 8)]);
}
mkdirSync(outDir, { recursive: true });
const wanted = new Set(Object.entries(map).flatMap(([slug, f]) => f.copies.map(([rows]) => smallName(slug, rows))));
for (const f of readdirSync(outDir)) if (f.endsWith('.mp4') && !wanted.has(f)) rmSync(join(outDir, f)); // (a film that has left)
for (const f of wanted) if (existsSync(join(tmp, f))) copyFileSync(join(tmp, f), join(outDir, f));
writeFileSync(join(outDir, 'small.json'), `${JSON.stringify(map, null, 1)}\n`);
rmSync(tmp, { recursive: true, force: true });
console.log(`${wanted.size} small loops of ${films.length} films, ${(total / 1e6).toFixed(1)} MB in all, written to ${outDir}`);
