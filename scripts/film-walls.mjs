/** Which faces of ABOUT's building have no hole in them: src/about/film/walls.ts, a bit a face. The engine lays those down first, as distance alone, so
 *  that nothing behind them is ever painted. Run it after the building is baked again (`node scripts/film-walls.mjs`; it needs ffmpeg); the test
 *  tests/about-film-walls.test.ts says when it is due. */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

const FROM = 'public/content/film/';
export function wholeFaces(root = '.') {
  const file = gunzipSync(readFileSync(`${root}/${FROM}world.bin`)), n = file.readUInt32LE(0), { tower: m } = JSON.parse(file.subarray(4, 4 + n).toString()).meshes;
  const data = file.buffer.slice(file.byteOffset + 4 + n, file.byteOffset + file.length), N = new Int8Array(data, m.N, m.vertices * 4), T = new Float32Array(data, m.T, m.vertices * 2);
  const png = `${root}/${FROM}tower.webp`, [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', png]).toString().trim().split(',').map(Number);
  const px = execFileSync('ffmpeg', ['-v', 'error', '-i', png, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: w * h * 4 + 1024 });
  const bits = new Uint8Array(Math.ceil(m.quads / 8));
  for (let q = 0; q < Math.min(m.quads, m.solid ?? m.quads); q++) {
    // (a face that turns to the lens, or whose picture is read soft, is left to the painting)
    if ([0, 1, 2, 3].some((v) => N[(q * 4 + v) * 4 + 3] !== 0)) continue;
    const at = (k) => [0, 1, 2, 3].map((v) => T[(q * 4 + v) * 2 + k]), x0 = Math.floor(Math.min(...at(0))), x1 = Math.ceil(Math.max(...at(0))), y0 = Math.floor(Math.min(...at(1))), y1 = Math.ceil(Math.max(...at(1)));
    if (x1 - x0 < 1 || y1 - y0 < 1 || x1 - x0 > 2047 || y1 - y0 > 2047 || x0 < 0 || y0 < 0 || x1 > w || y1 > h) continue;
    let whole = true;
    // (the painting lets a px go under 0.3 of a whole one)
    for (let y = y0; whole && y < y1; y++) for (let x = x0; x < x1; x++) if (px[(y * w + x) * 4 + 3] < 90) { whole = false; break; }
    if (whole) bits[q >> 3] |= 1 << (q & 7);
  }
  return { quads: m.quads, bits: Buffer.from(bits).toString('base64') };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { quads, bits } = wholeFaces();
  writeFileSync('src/about/film/walls.ts', `/** The faces of the building without a hole in their picture, a bit a face; made by scripts/film-walls.mjs, never by hand. */
export const FACES = ${quads}, WHOLE = '${bits}';
/** their numbers; none where the building has another count of faces than the list was made for */
export function wholeWalls(faces: number): number[] {
  if (faces !== FACES) return [];
  const bits = atob(WHOLE);
  return Array.from({ length: faces }, (_, q) => q).filter((q) => (bits.charCodeAt(q >> 3) >> (q & 7)) & 1);
}
`);
  console.log(`${quads} faces, ${[...Buffer.from(bits, 'base64')].reduce((s, b) => s + b.toString(2).split('1').length - 1, 0)} whole`);
}
