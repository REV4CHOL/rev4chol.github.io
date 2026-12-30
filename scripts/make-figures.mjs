// THE FIGURES' FRAMES (npm run figures). The site's 3D-pixel figures are real three.js rigs (scripts/figures/rigs/),
// but the site never runs them where they play as sprites: this photographs every clip of every figure with THE LIST's
// own shader in a headless Chrome (no window) and writes
//   scripts/figures/cast.png          every frame, one atlas, as photographed
//   public/content/figures/cast.png   the same in the black hole's light (scripts/figures/light.mjs): what the floor shows
//   src/lib/cast.json                 where each frame stands (a figure's box, its ground point, its clips)
// Commit all three. Run it again after any change under scripts/figures/ or to the machines' shader.
//   npm run figures                                  the whole cast, into the repo's files
//   node scripts/make-figures.mjs --out <folder>     try it elsewhere: cast.png, cast.json, sheet.png (every frame at
//                                                    three times, to look at) and strips/<figure>.<clip>.png
//   ... --only sheep,reel                            those figures alone (with --out; the repo's files hold the whole cast)
//   ... --scale 1                                    every figure at that many picture pixels a rig unit (with --out)
//   npm run figures:loader                           the loading screen's own small sheet (scripts/figures/loader/):
//                                                    public/content/loader/cast.png and src/shell/loader/cast.json;
//                                                    it never touches the floor's files
//   ... --set patchlake                              the figures of scripts/figures/<name>/ instead of rigs/ (with --out)
//   ... --stage 480                                  a larger stage for a tall figure (with --out)
// Chrome is found through the CHROME environment variable, else in its usual places.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, delimiter, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { createServer } from 'vite';
import { lightCast, stamp } from './figures/light.mjs';

const LIMIT_MS = 240_000;
const repo = fileURLToPath(new URL('../', import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const outDir = arg('--out') ? resolve(arg('--out')) : null;
const only = arg('--only');
const scale = arg('--scale');
const set = arg('--set'), stage = arg('--stage');
const loader = process.argv.includes('--loader');
const stop = (msg) => { console.error(`make-figures: ${msg} Nothing was written.`); process.exit(1); };
if ((set || stage) && !outDir) stop('--set and --stage need --out.');
if ((only || scale) && !outDir && !loader) stop('--only and --scale need --out (the repo\'s files hold the whole cast at its own sizes).');

function findChrome() {
  if (process.env.CHROME) return existsSync(process.env.CHROME) ? process.env.CHROME : null;
  const places = [];
  if (process.platform === 'win32') {
    for (const v of ['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA']) {
      if (process.env[v]) places.push(join(process.env[v], 'Google', 'Chrome', 'Application', 'chrome.exe'));
    }
  } else if (process.platform === 'darwin') {
    places.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
  } else {
    for (const dir of (process.env.PATH ?? '').split(delimiter).filter(Boolean)) {
      for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) places.push(join(dir, name));
    }
  }
  return places.find((p) => existsSync(p)) ?? null;
}
const chrome = findChrome();
if (!chrome) stop('Chrome was not found (set the CHROME environment variable).');

let taken;
const got = new Promise((res) => { taken = res; });
const server = await createServer({
  // (its own cache of prepared packages, one a checkout: the bake brings three.js in, and sharing the dev server's
  // cache made that server's packages stale; two checkouts baking at once must not share one either)
  root: repo, cacheDir: `node_modules/.vite-figures-${basename(resolve(repo))}${set ? `-${set}` : ''}`, logLevel: 'error', server: { host: '127.0.0.1', port: 5391, strictPort: false },
  plugins: [{
    name: 'rvl-baked',
    configureServer(s) {
      s.middlewares.use('/__baked', (req, res) => {
        const parts = [];
        req.on('data', (c) => parts.push(c));
        req.on('end', () => { res.writeHead(200); res.end('ok'); try { taken(JSON.parse(Buffer.concat(parts).toString('utf8'))); } catch (e) { taken({ error: String(e) }); } });
      });
    },
  }],
});
await server.listen();
const port = server.httpServer.address().port;

const tmp = mkdtempSync(join(tmpdir(), 'rvl-fig-'));
const child = spawn(chrome, [
  '--headless=new', '--mute-audio', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  `--user-data-dir=${join(tmp, 'profile')}`, '--window-size=1280,800', '--force-device-scale-factor=1',
  '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
  `http://127.0.0.1:${port}/scripts/figures/bake.html?only=${encodeURIComponent(only ?? '')}&scale=${encodeURIComponent(scale ?? '')}${loader ? '&set=loader' : set ? `&set=${encodeURIComponent(set)}` : ''}${stage ? `&stage=${encodeURIComponent(stage)}` : ''}`,
], { stdio: 'ignore', windowsHide: true });
const hard = setTimeout(() => taken({ error: `Chrome did not finish within ${LIMIT_MS / 1000} s.` }), LIMIT_MS);
const result = await got;
clearTimeout(hard);
try { child.kill(); } catch { /* gone */ }
await server.close();
for (let i = 0; i < 10; i++) { try { rmSync(tmp, { recursive: true, force: true }); break; } catch { await new Promise((r) => setTimeout(r, 300)); } }

if (result.error || !result.png) stop(result.error ?? 'no picture came back.');
const bytesOf = (url) => Buffer.from(url.replace(/^data:image\/png;base64,/, ''), 'base64');
const full = bytesOf(result.png);
const [w, h] = [full.readUInt32BE(16), full.readUInt32BE(20)];
// The atlas as an 8-bit PNG (a palette, one byte a pixel) when the page could give it so: the same pixels, a fraction
// of the weight. Otherwise the canvas's own full-colour PNG.
function png8({ palette, data }) {
  const idx = Buffer.from(data, 'base64');
  if (idx.length !== w * h) return null;
  const chunk = (type, body) => {
    const head = Buffer.alloc(4), tail = Buffer.alloc(4), typed = Buffer.concat([Buffer.from(type, 'ascii'), body]);
    head.writeUInt32BE(body.length); tail.writeUInt32BE(crc32(typed) >>> 0);
    return Buffer.concat([head, typed, tail]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 3; // (8 bits, colour type 3: a palette)
  const rows = Buffer.alloc((w + 1) * h); // (each row led by its filter byte: 0, none)
  for (let y = 0; y < h; y++) idx.copy(rows, y * (w + 1) + 1, y * w, (y + 1) * w);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr),
    chunk('PLTE', Buffer.from(palette.flatMap((p) => p.slice(0, 3)))), chunk('tRNS', Buffer.from(palette.map((p) => p[3]))),
    chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}
const bytes = (result.indexed && png8(result.indexed)) || full;
if (w !== result.baked.size[0] || h !== result.baked.size[1]) stop(`the atlas is ${w} x ${h}, its map says ${result.baked.size.join(' x ')}.`);
const shown = outDir || loader ? bytes : lightCast(bytes, result.baked.figures); // (the floor's cast is lit; the loader's, and a trial, as photographed)
const map = { file: 'cast.png', v: stamp(shown), ...result.baked };
const mapText = JSON.stringify(map) + '\n';
if (outDir) {
  mkdirSync(join(outDir, 'strips'), { recursive: true });
  writeFileSync(join(outDir, 'cast.png'), bytes);
  writeFileSync(join(outDir, 'cast.json'), mapText);
  writeFileSync(join(outDir, 'cast-full.png'), full); // (the canvas's own full-colour PNG, to hold the 8-bit one against)
  writeFileSync(join(outDir, 'sheet.png'), bytesOf(result.sheet));
  for (const [name, url] of Object.entries(result.strips)) writeFileSync(join(outDir, 'strips', `${name}.png`), bytesOf(url));
} else if (loader) {
  mkdirSync(join(repo, 'public', 'content', 'loader'), { recursive: true });
  writeFileSync(join(repo, 'public', 'content', 'loader', 'cast.png'), bytes);
  writeFileSync(join(repo, 'src', 'shell', 'loader', 'cast.json'), mapText);
} else {
  mkdirSync(join(repo, 'public', 'content', 'figures'), { recursive: true });
  writeFileSync(join(repo, 'scripts', 'figures', 'cast.png'), bytes);
  writeFileSync(join(repo, 'public', 'content', 'figures', 'cast.png'), shown);
  writeFileSync(join(repo, 'src', 'lib', 'cast.json'), mapText);
}
console.log(`${outDir ? join(outDir, 'cast.png') : loader ? 'public/content/loader/cast.png' : 'public/content/figures/cast.png'}: ${w} x ${h} px, ${(bytes.length / 1024).toFixed(1)} KB${bytes === full ? ' (full colour: more than 256 colours)' : ' (8-bit)'}`);
for (const [k, f] of Object.entries(map.figures)) console.log(`${k} ${f.w}x${f.h} px, ground at ${f.anchor.join(',')}: ${Object.entries(f.clips).map(([c, fr]) => `${c} ${fr.length}`).join(', ')}`);
process.exit(0);
