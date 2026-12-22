// THE LINK THUMBNAIL (npm run og). The one picture a chat app or a social network shows beside a pasted link to the
// site: public/og/revachol-5.jpg, 1200 x 630. It is a photograph of the page scripts/og/card.html, taken by headless
// Chrome (no window) and encoded by ffmpeg with no metadata. The nine page heads (the six pages, home.html,
// 404.html and about-old.html) name it in their og:image lines. While the card is served, /fonts/ is public/fonts and
// /content/ is public/content; everything else is the card's own folder. Apps keep a link's picture for
// days: a changed card is saved under a new name (revachol-6.jpg next), and the nine pages, this file and
// tests/link-preview.test.ts change with it.
// AN OLDER NAME IS NEVER DELETED: an app that read a link before the change still asks for the picture by the name it
// had then, and a name that is gone leaves that link with no picture. So the new picture is also saved under every
// earlier name (EARLIER below: add the name being left to it). Commit what it writes.
//   npm run og                                         the repo's own card and file
//   node scripts/make-og.mjs --card <html> --out <jpg>   try a card that is not in the repo yet
// Chrome is found through the CHROME environment variable, else in its usual places. ffmpeg must be on the PATH.
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, delimiter, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const QUALITY = 3; // ffmpeg's -q:v for the JPEG: 2 is finer and heavier, 5 coarser and lighter
const WIDTH = 1200;
const HEIGHT = 630;
const MAX_KB = 300;
const CARD = 'scripts/og/card.html';
const OUT = 'public/og/revachol-5.jpg';
const EARLIER = ['revachol-1.jpg', 'revachol-2.jpg', 'revachol-3.jpg', 'revachol-4.jpg']; // every name the card had before OUT, kept beside it
const LIMIT_MS = 90_000;

const repo = fileURLToPath(new URL('../', import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const cardPath = resolve(arg('--card') ?? join(repo, CARD));
const outPath = resolve(arg('--out') ?? join(repo, OUT));
const roots = { '/fonts/': join(repo, 'public', 'fonts'), '/content/': join(repo, 'public', 'content'), '/': dirname(cardPath) };

const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const tmp = mkdtempSync(join(tmpdir(), 'rvl-og-'));
const clean = () => rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
const stop = (msg) => {
  try { clean(); } catch { /* the profile may still be held for a moment */ }
  console.error(`make-og: ${msg} Nothing was written.`);
  process.exit(1);
};

if (!existsSync(cardPath)) stop(`there is no card page at ${relative(repo, cardPath)}.`);
if (run('ffmpeg', ['-version']).status !== 0) stop('ffmpeg must be on the PATH (winget install Gyan.FFmpeg).');

/** Chrome: the CHROME variable, else its usual install places (built from the system's own variables), else the PATH. */
function findChrome() {
  if (process.env.CHROME) return existsSync(process.env.CHROME) ? process.env.CHROME : null;
  const places = [];
  if (process.platform === 'win32') {
    for (const v of ['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA']) {
      if (process.env[v]) places.push(join(process.env[v], 'Google', 'Chrome', 'Application', 'chrome.exe'));
    }
  } else if (process.platform === 'darwin') {
    places.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    if (process.env.HOME) places.push(join(process.env.HOME, 'Applications', 'Google Chrome.app', 'Contents', 'MacOS', 'Google Chrome'));
  } else {
    for (const dir of (process.env.PATH ?? '').split(delimiter).filter(Boolean)) {
      for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) places.push(join(dir, name));
    }
  }
  return places.find((p) => existsSync(p)) ?? null;
}
const chrome = findChrome();
if (!chrome) {
  stop(process.env.CHROME
    ? `CHROME names ${process.env.CHROME}, and there is no file there.`
    : 'Chrome was not found. Set the CHROME environment variable to the path of the Chrome (or Chromium) program.');
}

// the card's server: each address maps into one root, and nothing may climb out of it
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif',
};
const missing = new Set();
const fileFor = (path) => {
  const prefix = Object.keys(roots).find((p) => path.startsWith(p));
  const root = roots[prefix];
  const file = resolve(root, `.${path.slice(prefix.length - 1)}`);
  const rel = relative(root, file);
  if (rel.startsWith('..') || isAbsolute(rel)) return null;
  return existsSync(file) && statSync(file).isFile() ? file : null;
};
const server = createServer((req, res) => {
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://card').pathname); } catch { path = req.url; }
  const file = fileFor(path);
  if (!file) {
    if (!/^\/favicon\.ico$/.test(path)) missing.add(path);
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

// the photograph: headless, muted, a throwaway profile, exactly WIDTH x HEIGHT at one device pixel per CSS pixel
const png = join(tmp, 'card.png');
const profile = join(tmp, 'profile');
const args = [
  '--headless=new', '--mute-audio', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  `--user-data-dir=${profile}`, `--window-size=${WIDTH},${HEIGHT}`, '--force-device-scale-factor=1', '--virtual-time-budget=5000',
  '--run-all-compositor-stages-before-draw', `--screenshot=${png}`, `http://127.0.0.1:${port}/${encodeURIComponent(basename(cardPath))}`,
];
const code = await new Promise((done) => {
  const child = spawn(chrome, args, { stdio: 'ignore' });
  const hard = setTimeout(() => { try { child.kill(); } catch { /* gone */ } done('timeout'); }, LIMIT_MS);
  child.on('exit', (c) => { clearTimeout(hard); done(c ?? 0); });
  child.on('error', (e) => { clearTimeout(hard); done(e.message); });
});
await new Promise((r) => server.close(r));

if (code === 'timeout') stop(`Chrome did not finish within ${LIMIT_MS / 1000} s.`);
if (!existsSync(png)) stop(`Chrome made no picture (it ended with ${code}).`);
if (missing.size) stop(`the card asked for files that do not exist: ${[...missing].join(', ')}.`);
const shot = readFileSync(png);
const [pw, ph] = [shot.readUInt32BE(16), shot.readUInt32BE(20)];
if (pw !== WIDTH || ph !== HEIGHT) stop(`Chrome's picture is ${pw} x ${ph} px, not ${WIDTH} x ${HEIGHT}.`);

// the JPEG: full-resolution colour (4:4:4), no metadata; bitexact keeps ffmpeg's own name out of a comment segment,
// and a stated pixel shape (setsar) is what makes ffmpeg write the plain JFIF header every reader of a link expects
const jpg = join(tmp, 'card.jpg');
const r = run('ffmpeg', [
  '-v', 'error', '-y', '-i', png, '-frames:v', '1', '-vf', 'setsar=1', '-c:v', 'mjpeg', '-pix_fmt', 'yuvj444p', '-q:v', String(QUALITY),
  '-map_metadata', '-1', '-flags:v', '+bitexact', '-fflags', '+bitexact', '-f', 'image2', jpg,
]);
if (r.status !== 0) stop(`ffmpeg failed: ${(r.stderr || '').trim().split('\n').slice(-3).join(' | ')}`);
const bytes = readFileSync(jpg);

/** Every segment marker of a JPEG up to its start of scan. */
function segments(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  const out = [];
  for (let i = 2; i + 3 < buf.length; i += 2 + buf.readUInt16BE(i + 2)) {
    if (buf[i] !== 0xff) return null;
    out.push(buf[i + 1]);
    if (buf[i + 1] === 0xda) return out;
  }
  return null;
}
const ALLOWED = [0xe0, 0xdb, 0xc0, 0xc1, 0xc2, 0xc4, 0xdd, 0xda]; // APP0, DQT, SOF0/1/2, DHT, DRI, SOS
const segs = segments(bytes);
if (!segs) stop('ffmpeg wrote a JPEG whose segments cannot be read.');
const extra = segs.filter((m) => !ALLOWED.includes(m));
if (extra.length) stop(`the JPEG carries segments it must not (${extra.map((m) => `FF${m.toString(16).toUpperCase()}`).join(', ')}).`);
const kb = bytes.length / 1024;
if (kb >= MAX_KB) stop(`the JPEG weighs ${kb.toFixed(1)} KB; it must stay under ${MAX_KB} KB (raise QUALITY's number).`);

mkdirSync(dirname(outPath), { recursive: true });
copyFileSync(jpg, outPath);
// the repo's own card is saved under every earlier name too; a card tried elsewhere (--out) is one file
const also = arg('--out') ? [] : EARLIER.map((name) => join(dirname(outPath), name));
for (const p of also) copyFileSync(jpg, p);
try { clean(); } catch { /* the profile may still be held for a moment */ }
console.log(`${relative(repo, outPath).split('\\').join('/')}: ${WIDTH} x ${HEIGHT} px, ${kb.toFixed(1)} KB`);
if (also.length) console.log(`the same picture under ${also.length} earlier names: ${EARLIER.join(', ')}`);
