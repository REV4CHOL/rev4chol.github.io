/** THE BAKE (the page scripts/figures/bake.html; run by `npm run figures`). Every clip of every figure in rigs/ is
 *  shot in the studio, cut to the figure's own box (one box a figure, so its frames swap in place), packed into one
 *  atlas and handed back to scripts/make-figures.mjs with the map of where each frame stands, a strip of each clip
 *  and a sheet to look at. `?only=a,b` bakes those figures alone. */
/// <reference types="vite/client" />
import { createStudio, type Studio } from './studio';
import type { FigureDef } from './figures';
import { ISO } from '../../src/works/machines';

interface Frame { x: number; y: number }
/** the loader's figures: the card's still of it (its size) and where the figure's first frame stands against it */
export interface CardFit { w: number; h: number; dx: number; dy: number }
export interface BakedFigure { w: number; h: number; anchor: [number, number]; clips: Record<string, Frame[]>; card?: CardFit }
export interface Baked { size: [number, number]; fps: number; figures: Record<string, BakedFigure> }

/** `?stage=480`: a larger square to stand a tall figure in (the sets here fit 320) */
const STAGE = Number(new URLSearchParams(location.search).get('stage')) || 320, CX = STAGE / 2, CY = Math.round(STAGE * 0.625), PAD = 1, MAX_W = 2048, SHEET_K = 3;

type RigFile = { figure?: FigureDef; figures?: FigureDef[] };
/** `?set=<folder>`: which folder's figures are baked, each folder its own sheet: `loader` (the loading screen's, every
 *  figure marked `loader`), or any other beside it; unset, the floor's cast (rigs/, never a figure marked `loader`) */
const SET = new URLSearchParams(location.search).get('set') || 'rigs', LOADER = SET === 'loader';
const files = import.meta.glob<RigFile>('./*/*.ts');
const found: Record<string, RigFile> = {};
for (const k of Object.keys(files)) if (k.startsWith(`./${SET}/`)) found[k] = await files[k]();
const onlyList = new URLSearchParams(location.search).get('only')?.split(',').filter(Boolean) ?? [];
const only = onlyList.length ? onlyList : null; // (an empty ?only= is the whole set)
/** `?scale=1`: every figure at this many picture pixels a rig unit, whatever its own file says (a trial bake only) */
const SCALE = Number(new URLSearchParams(location.search).get('scale')) || 0;
const DEFS = Object.keys(found).sort().flatMap((k) => [...(found[k].figure ? [found[k].figure!] : []), ...(found[k].figures ?? [])])
  .filter((d) => !!d.loader === LOADER && (!only || only.includes(d.name)));

interface Shot { clip: string; img: ImageData }
interface Cut { def: FigureDef; shots: Shot[]; x0: number; y0: number; w: number; h: number; anchor: [number, number] }

function shootFigure(studio: Studio, def: FigureDef): Cut {
  const rig = def.build(studio.kit());
  const scale = SCALE || def.scale;
  rig.scale = scale;
  rig.group.scale.setScalar(scale);
  const shots: Shot[] = [];
  for (const [clip, c] of Object.entries(def.clips)) {
    for (let i = 0; i < c.frames; i++) {
      const p = c.pose(i, c.frames);
      rig.place(p.open);
      def.rest?.();
      rig.motion({ t: p.t ?? i / 12, f: p.f ?? i, open: p.open, still: false, cue: 0, films: [], look: null, rig });
      c.apply?.(i, c.frames);
      rig.group.rotation.y = p.turn ?? 0;
      shots.push({ clip, img: studio.shoot(rig, CX, CY - Math.round(p.rise ?? 0)) });
    }
  }
  // the figure's box: every inked pixel of every frame
  let x0 = STAGE, y0 = STAGE, x1 = -1, y1 = -1;
  for (const { img } of shots) {
    const d = img.data;
    for (let y = 0; y < STAGE; y++) for (let x = 0; x < STAGE; x++) {
      if (d[(y * STAGE + x) * 4 + 3] === 0) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) throw new Error(`${def.name}: nothing was drawn`);
  if (x0 === 0 || y0 === 0 || x1 === STAGE - 1 || y1 === STAGE - 1) throw new Error(`${def.name}: it leaves the ${STAGE} px stage (lower its scale)`);
  x0 -= PAD; y0 -= PAD; x1 += PAD; y1 += PAD;
  const ground = CY - Math.round(def.ground * scale * ISO.up[1]);
  return { def, shots, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1, anchor: [CX - x0, ground - y0] };
}

const canvasOf = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; g.imageSmoothingEnabled = false;
  return [c, g];
};

/** The atlas as a palette and one byte a pixel, when it holds 256 colours or fewer (the cast's inks are a few dozen):
 *  make-figures.mjs writes that as an 8-bit PNG, a quarter of the weight and not one pixel changed. */
function indexed(g: CanvasRenderingContext2D, w: number, h: number): { palette: number[][]; data: string } | null {
  const d = g.getImageData(0, 0, w, h).data, seen = new Map<number, number>(), palette: number[][] = [], out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) {
    const a = d[i * 4 + 3];
    const key = a === 0 ? 0 : ((d[i * 4] << 24) | (d[i * 4 + 1] << 16) | (d[i * 4 + 2] << 8) | a) >>> 0;
    let n = seen.get(key);
    if (n === undefined) {
      if (palette.length === 256) return null;
      n = palette.length;
      seen.set(key, n);
      palette.push(a === 0 ? [0, 0, 0, 0] : [d[i * 4], d[i * 4 + 1], d[i * 4 + 2], a]);
    }
    out[i] = n;
  }
  let text = '';
  for (let i = 0; i < out.length; i += 0x8000) text += String.fromCharCode(...out.subarray(i, i + 0x8000));
  return { palette, data: btoa(text) };
}

/** Where a figure's first frame stands against the card's still of it: the offset (frame's top left from the still's)
 *  where the most inked pixels of the two meet. */
async function fitCard(c: Cut): Promise<CardFit | undefined> {
  if (!c.def.card) return undefined;
  const img = new Image();
  img.src = `/scripts/og/art/${c.def.card}.png`;
  await img.decode();
  const [cc, cg] = canvasOf(img.naturalWidth, img.naturalHeight);
  cg.drawImage(img, 0, 0);
  const a = cg.getImageData(0, 0, cc.width, cc.height).data, cw = cc.width, ch = cc.height;
  const f = c.shots[0].img.data, inked = (x: number, y: number) => f[((c.y0 + y) * STAGE + c.x0 + x) * 4 + 3] > 0;
  let best = { n: -1, dx: 0, dy: 0 };
  const R = 40;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    let n = 0;
    for (let y = 0; y < c.h; y++) { const cy = y + dy; if (cy < 0 || cy >= ch) continue;
      for (let x = 0; x < c.w; x++) { const cx = x + dx; if (cx < 0 || cx >= cw) continue; if (inked(x, y) && a[(cy * cw + cx) * 4 + 3] > 0) n++; } }
    if (n > best.n) best = { n, dx, dy };
  }
  return { w: cw, h: ch, dx: best.dx, dy: best.dy };
}

async function bake(): Promise<void> {
  if (!DEFS.length) throw new Error(only ? `no figure is named ${only.join(', ')}` : `${SET}/ holds no figure`);
  const names = DEFS.map((d) => d.name);
  const twice = names.find((n, i) => names.indexOf(n) !== i);
  if (twice) throw new Error(`two figures are named ${twice}`);
  const studio = createStudio(STAGE, STAGE);
  const cast = DEFS.map((def) => shootFigure(studio, def));
  studio.dispose();
  const [stage, sg] = canvasOf(STAGE, STAGE);
  const cell = (c: Cut, img: ImageData, g: CanvasRenderingContext2D, x: number, y: number, k = 1) => {
    sg.clearRect(0, 0, STAGE, STAGE); sg.putImageData(img, 0, 0);
    g.drawImage(stage, c.x0, c.y0, c.w, c.h, x, y, c.w * k, c.h * k);
  };

  // the atlas: each figure's frames in shelves, wrapped at MAX_W
  let W = 0, y = 0;
  const places: { c: Cut; s: Shot; x: number; y: number }[] = [];
  for (const c of cast) {
    let x = 0;
    for (const s of c.shots) {
      if (x + c.w > MAX_W) { x = 0; y += c.h; }
      places.push({ c, s, x, y });
      x += c.w;
      W = Math.max(W, x);
    }
    y += c.h;
  }
  const fits = new Map<Cut, CardFit>();
  for (const c of cast) { const fit = await fitCard(c); if (fit) fits.set(c, fit); }
  const [atlas, ag] = canvasOf(W, y);
  const baked: Baked = { size: [W, y], fps: 12, figures: {} };
  for (const p of places) {
    cell(p.c, p.s.img, ag, p.x, p.y);
    const f = (baked.figures[p.c.def.name] ??= { w: p.c.w, h: p.c.h, anchor: p.c.anchor, clips: {}, ...(fits.get(p.c) ? { card: fits.get(p.c) } : {}) });
    (f.clips[p.s.clip] ??= []).push({ x: p.x, y: p.y });
  }

  // a strip of each clip (the loader's kit, the element files), and the sheet: every frame at three times on the void
  const strips: Record<string, string> = {};
  const rows: { c: Cut; clip: string; shots: Shot[] }[] = [];
  for (const c of cast) {
    for (const clip of Object.keys(c.def.clips)) {
      const shots = c.shots.filter((s) => s.clip === clip);
      rows.push({ c, clip, shots });
      const [sc, g] = canvasOf(c.w * shots.length, c.h);
      shots.forEach((s, i) => cell(c, s.img, g, i * c.w, 0));
      strips[`${c.def.name}.${clip}`] = sc.toDataURL('image/png');
    }
  }
  const LABEL = 14, GAP = 6, per = (r: (typeof rows)[number]) => Math.min(r.shots.length, Math.max(1, Math.floor(1900 / (r.c.w * SHEET_K))));
  const sheetW = Math.max(400, ...rows.map((r) => per(r) * r.c.w * SHEET_K)) + 16;
  const rowH = (r: (typeof rows)[number]) => LABEL + Math.ceil(r.shots.length / per(r)) * r.c.h * SHEET_K + GAP;
  const [sheet, hg] = canvasOf(sheetW, rows.reduce((a, r) => a + rowH(r), 8));
  hg.fillStyle = '#060606'; hg.fillRect(0, 0, sheet.width, sheet.height);
  let sy = 8;
  for (const r of rows) {
    hg.fillStyle = '#C8FF00'; hg.font = '11px monospace'; hg.textBaseline = 'top';
    hg.fillText(`${r.c.def.name} · ${r.clip} · ${r.shots.length} frames · ${r.c.w}x${r.c.h} px · ground at ${r.c.anchor.join(',')}`, 8, sy);
    const n = per(r);
    r.shots.forEach((s, i) => {
      const x = 8 + (i % n) * r.c.w * SHEET_K, yy = sy + LABEL + Math.floor(i / n) * r.c.h * SHEET_K;
      cell(r.c, s.img, hg, x, yy, SHEET_K);
      hg.fillStyle = '#FF2E63'; hg.fillRect(x + r.c.anchor[0] * SHEET_K, yy + r.c.anchor[1] * SHEET_K, SHEET_K, 1); // the ground point
    });
    sy += rowH(r);
  }

  document.body.append(sheet);
  const body = JSON.stringify({ baked, png: atlas.toDataURL('image/png'), indexed: indexed(ag, W, y), strips, sheet: sheet.toDataURL('image/png') });
  const res = await fetch('/__baked', { method: 'POST', headers: { 'content-type': 'text/plain' }, body });
  document.title = res.ok ? 'BAKED' : `BAKE NOT TAKEN ${res.status}`;
}

bake().catch((e: unknown) => {
  document.title = 'BAKE FAILED';
  document.body.append(String(e instanceof Error ? e.stack ?? e.message : e));
  void fetch('/__baked', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ error: String(e instanceof Error ? e.message : e) }) });
});
