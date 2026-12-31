// THE FILM'S SOUND FILES, checked and listed: writes src/about/film/sound-map.ts from the lists their makers keep beside their recipes.
//   node scripts/film-sound.mjs <the folder with beds.json, cues.json, god.json, facts.json and flight.json>      (needs ffmpeg on PATH)
// The first two are the whole set of 2026-12-30; the three after them came later, each may be missing, and what one of them names wins over the first two.
// It refuses, and writes nothing: a file that is missing or that nobody lists, a set over 5 MB, words or dates inside a file
// (render with `-map_metadata -1 -fflags +bitexact -flags:a +bitexact`), a loop whose points are not inside the file, two lists of the same rank that name two sounds alike.
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MOST = 5e6, HERE = 'public/content/film/sound', TO = 'src/about/film/sound-map.ts';
const lists = process.argv[2];
if (!lists) { console.error('node scripts/film-sound.mjs <the folder with beds.json, cues.json, god.json, facts.json and flight.json>'); process.exit(2); }
const wrong = [];

/* ---- the lists */
const all = {}, said = {};
for (const [list, rank] of [['beds.json', 0], ['cues.json', 0], ['god.json', 1], ['facts.json', 1], ['flight.json', 1]]) {
  if (!existsSync(join(lists, list))) { if (rank) console.log(`(${list} is not there)`); else wrong.push(`${list} is not there`); continue; }
  for (const [name, s] of Object.entries(JSON.parse(readFileSync(join(lists, list), 'utf8')))) { if (said[name] === rank) wrong.push(`${name}: listed twice`); all[name] = s; said[name] = rank; }
}

/* ---- the files */
/** The boxes of an MP4 file, one level. */
function* boxes(b, from = 0, to = b.length) {
  for (let i = from; i + 8 <= to;) { let n = b.readUInt32BE(i); if (n === 0) n = to - i; if (n < 8) return; yield [b.toString('latin1', i + 4, i + 8), i + 8, Math.min(to, i + n)]; i += n; }
}
const box = (b, path) => path.reduce((at, name) => { if (!at) return null; for (const [n, s, e] of boxes(b, at[0], at[1])) if (n === name) return [s, e]; return null; }, [0, b.length]);
function look(name, b) {
  const track = box(b, ['moov', 'trak', 'mdia']);
  if (!track) { wrong.push(`${name}: not an m4a`); return null; }
  // (made as above a file still has the drawer for its notes: it is empty)
  const notes = box(b, ['moov', 'udta']), drawer = notes && [...boxes(b, ...notes)], list = drawer?.length === 1 && drawer[0][0] === 'meta' ? [...boxes(b, drawer[0][1] + 4, drawer[0][2])].find(([n]) => n === 'ilst') : null;
  if (notes && !(list && list[1] === list[2])) wrong.push(`${name}: there are words in it (moov/udta)`);
  for (const path of [['moov', 'meta'], ['moov', 'trak', 'udta'], ['moov', 'trak', 'meta'], ['meta'], ['udta'], ['uuid'], ['moov', 'uuid']]) if (box(b, path)) wrong.push(`${name}: there are words in it (${path.join('/')})`);
  const head = box(b, ['moov', 'mvhd']), kind = box(b, ['moov', 'trak', 'mdia', 'minf', 'stbl', 'stsd']);
  if (head && b.readUInt32BE(head[0] + 4) !== 0) wrong.push(`${name}: a date is in it`);
  return { ch: Math.min(2, b.readUInt16BE(kind[0] + 8 + 8 + 16)) };
}
/** How loud what lies above each of these is, dB at the level the file is played at. */
const EDGES = [4000, 6000, 8000, 12000];
function above(path, db) {
  const say = (hz) => { // (four filters in a row: 48 dB an octave)
    const r = spawnSync('ffmpeg', ['-hide_banner', '-i', path, '-af', `${`highpass=f=${hz},`.repeat(4)}volumedetect`, '-f', 'null', '-'], { encoding: 'utf8' });
    return +(/mean_volume: (-?[\d.]+) dB/.exec(r.stderr)?.[1] ?? NaN) + db;
  };
  return EDGES.map(say);
}
/** As few samples a second as what is in it needs: what is left out, and the mirror a browser makes of what is just under it, lie under anything heard.
 *  Never more than 32000: files this small have next to nothing over 16 kHz, and unpacked the rest would cost half as much again. */
const rateOf = ([k4, k6, k8, k12]) => (k4 < -63 && k8 < -66 ? 16000 : k6 < -50 && k12 < -60 ? 24000 : 32000);

try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch { console.error('ffmpeg is not on PATH'); process.exit(2); }
const held = existsSync(HERE) ? readdirSync(HERE) : [], named = new Set(Object.entries(all).map(([n, s]) => s.file ?? `${n}.m4a`)), sum = createHash('sha256'), rows = [];
for (const f of held) if (!named.has(f)) wrong.push(`${f}: nobody lists it`);
let bytes = 0;
for (const [name, s] of Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1))) {
  const path = join(HERE, s.file);
  if (s.file !== `${name}.m4a`) { wrong.push(`${name}: its file is ${s.file}`); continue; }
  if (!existsSync(path)) { wrong.push(`${name}: no file`); continue; }
  const b = readFileSync(path), seen = look(name, b);
  bytes += b.length;
  sum.update(name).update(b);
  if (!seen) continue;
  if (s.loop && !(s.loop[0] >= 0.02 && s.loop[1] <= s.secs - 0.02 && s.loop[1] > s.loop[0] + 1)) wrong.push(`${name}: its loop is not inside it`);
  if (!Number.isFinite(s.db) || !Number.isFinite(s.secs)) wrong.push(`${name}: no level or no length`);
  // (several takes: where each begins, and `take` how long one is)
  const takes = s.takes?.map((t, i) => (Array.isArray(t) ? t : [t, s.take ?? (s.takes[i + 1] ?? s.secs) - t])), rate = rateOf(above(path, s.db));
  rows.push({ name, bytes: b.length, rate, unpacked: s.secs * rate * seen.ch * 4, line: `  '${name}': { secs: ${s.secs}, ${s.loop ? `loop: [${s.loop.join(', ')}], ` : ''}db: ${s.db}, hit: ${s.hit ?? 0}, ${takes ? `takes: [${takes.map((t) => `[${t.join(', ')}]`).join(', ')}], ` : ''}rate: ${rate}, ch: ${seen.ch} },` });
}
if (bytes > MOST) wrong.push(`all of it is ${(bytes / 1e6).toFixed(2)} MB: more than ${MOST / 1e6}`);
for (const r of rows) console.log(r.name.padEnd(12), `${(r.bytes / 1024).toFixed(0)} KB`.padStart(7), `${r.rate} Hz`.padStart(9), `${(r.unpacked / 1e6).toFixed(2)} MB unpacked`.padStart(17));
console.log(`${rows.length} files, ${(bytes / 1e6).toFixed(2)} MB; all unpacked at once ${(rows.reduce((t, r) => t + r.unpacked, 0) / 1e6).toFixed(1)} MB (what is held at each stop: tests/about-film-sound.test.ts)`);
if (wrong.length) { console.error(`\nNOT WRITTEN:\n  ${wrong.join('\n  ')}`); process.exit(1); }

writeFileSync(TO, `/** THE FILM'S SOUND FILES (public/content/film/sound). Written by scripts/film-sound.mjs from the lists their makers keep: run it again, do not edit. */
import type { Cue, Loop } from './sound-mix';

export interface Sounding {
  secs: number;
  /** the beds: the two points the loop goes between, s */ loop?: readonly [number, number];
  /** the gain it is played at, dB */ db: number;
  /** s from its start to its loudest moment */ hit: number;
  /** several takes in one file: where each begins and how long it is, s */ takes?: readonly (readonly [number, number])[];
  /** unpacked at this many samples a second: as few as what is in it needs */ rate: number;
  ch: 1 | 2;
}
/** The set's own mark: a file that changed is fetched anew. */
export const SET = '${sum.digest('hex').slice(0, 8)}';
export const SOUNDS: Partial<Record<Loop | Cue, Sounding>> = {
${rows.map((r) => r.line).join('\n')}
};
`);
console.log(`written: ${TO}`);
