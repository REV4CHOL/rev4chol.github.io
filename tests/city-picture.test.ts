import { describe, expect, it } from 'vitest';
import { CityPicture } from '../src/works/city-picture';
import {
  bayer, beamAngle, carAt, carCount, flyerAt, flyerCount, INK, mastOn, Plan, planCity, signOn, signPixel, skyTone, starOn, STEPS, trainAt, TRAIN_LEN,
  windowLit,
} from '../src/works/pixel-city';

// THE LIST'S CITY, DOT FOR DOT (the round of 2026-12-29). It was painted on its canvas a pixel at a time, 18,000 to 21,000
// rectangles a second; it is worked out in memory now and handed over in one call. `before` is the painter as it was, word for
// word, on a canvas that keeps its pixels and counts its strokes; the two pictures must be one.

/** A canvas as far as the city needs one: opaque inks, whole pixels, one canvas laid over another. */
class Canvas {
  px = new Uint8ClampedArray(0);
  strokes = 0;
  fillStyle = '#000000';
  private W = 0; private H = 0;
  get width(): number { return this.W; }
  set width(v: number) { this.W = v; this.px = new Uint8ClampedArray(this.W * this.H * 4); }
  get height(): number { return this.H; }
  set height(v: number) { this.H = v; this.px = new Uint8ClampedArray(this.W * this.H * 4); }
  getContext(_kind: string): Canvas { return this; }
  createImageData(w: number, h: number): { data: Uint8ClampedArray } { return { data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData(d: { data: Uint8ClampedArray }, _x: number, _y: number): void { this.px.set(d.data); }
  clearRect(_x: number, _y: number, _w: number, _h: number): void { this.px.fill(0); }
  fillRect(x: number, y: number, w: number, h: number): void {
    // (a part of a pixel would be smoothed by a real canvas: the city has none)
    if (![x, y, w, h].every(Number.isInteger)) throw new Error(`not whole pixels: ${x}, ${y}, ${w}, ${h}`);
    this.strokes++;
    const c = [1, 3, 5].map((i) => parseInt(this.fillStyle.slice(i, i + 2), 16));
    for (let r = Math.max(0, y); r < Math.min(this.H, y + h); r++) for (let q = Math.max(0, x); q < Math.min(this.W, x + w); q++) this.px.set([c[0], c[1], c[2], 255], (r * this.W + q) * 4);
  }
  drawImage(from: Canvas, _x: number, _y: number): void { for (let i = 0; i < this.px.length; i += 4) if (from.px[i + 3]) this.px.set(from.px.subarray(i, i + 4), i); }
}
const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

function before(plan: Plan): { canvas: Canvas; draw: (f: number, t: number) => void } {
  const back = new Canvas(), front = new Canvas(), cctx = new Canvas();
  cctx.width = plan.w; cctx.height = plan.h;
  const paintLayers = (pl: Plan) => {
    const { w: W, h: H } = pl;
    back.width = front.width = W; back.height = front.height = H;
    const b = back.getContext('2d')!, f = front.getContext('2d')!;
    const sky = b.createImageData(W, H), rgb = INK.sky.map(hex), n = rgb.length - 1;
    for (let y = 0; y < H; y++) {
      const tone = skyTone(y, H), lo = Math.min(n, Math.floor(tone)), fr = tone - lo;
      for (let x = 0; x < W; x++) {
        const c = rgb[fr > bayer(x, y) ? Math.min(n, lo + 1) : lo], i = (y * W + x) * 4;
        sky.data[i] = c[0]; sky.data[i + 1] = c[1]; sky.data[i + 2] = c[2]; sky.data[i + 3] = 255;
      }
    }
    b.putImageData(sky, 0, 0);
    // the moon: a crescent in bone, a dithered halo — the margins' one light
    const { x: mx, y: my, r: mr } = pl.moon;
    for (let y = my - mr - 5; y <= my + mr + 5; y++) for (let x = mx - mr - 5; x <= mx + mr + 5; x++) {
      const d = Math.hypot(x - mx, y - my), cut = Math.hypot(x - mx - mr * 0.5, y - my + mr * 0.3);
      if (d <= mr && cut > mr * 0.85) { b.fillStyle = INK.bone; b.fillRect(x, y, 1, 1); }
      else if (d > mr + 1 && d <= mr + 5 && bayer(x, y) < 0.36 - (d - mr) * 0.06) { b.fillStyle = INK.flourishDim; b.fillRect(x, y, 1, 1); }
    }
    for (const q of pl.buildings.filter((q) => q.layer === 0)) {
      b.fillStyle = INK.far; b.fillRect(q.x, q.top, q.w, q.base - q.top);
      for (const w of q.wins) { b.fillStyle = w.c; b.fillRect(w.x, w.y, 1, 1); }
    }
    f.clearRect(0, 0, W, H);
    for (const q of pl.buildings.filter((q) => q.layer === 1)) {
      f.fillStyle = INK.mid;
      f.fillRect(q.x, q.top, q.w, q.base - q.top);
      for (const r of q.roof) f.fillRect(r.x, r.y, r.w, r.h);
      for (const m of q.masts) f.fillRect(m.x, m.y, 1, q.top - m.y);
      f.fillStyle = INK.midEdge;
      f.fillRect(q.x, q.top, 1, q.base - q.top);
      f.fillRect(q.x, q.top, q.w, 1);
      for (const r of q.roof) f.fillRect(r.x, r.y, r.w, 1);
      for (const w of q.wins) if (!w.flip && w.lit) { f.fillStyle = w.c; f.fillRect(w.x, w.y, 1, 1); }
    }
    f.fillStyle = INK.near; f.fillRect(0, pl.rail, W, 2);
    f.fillStyle = INK.midEdge; f.fillRect(0, pl.rail, W, 1);
    for (let x = 6; x < W; x += 8) { f.fillStyle = INK.boneDim; f.fillRect(x, pl.rail + 2, 1, 1); }
    f.fillStyle = INK.near;
    for (let x = 18; x < W; x += 44) f.fillRect(x, pl.rail + 2, 2, H - pl.rail - 2);
    for (const q of pl.buildings.filter((q) => q.layer === 2)) {
      f.fillStyle = INK.near; f.fillRect(q.x, q.top, q.w, q.base - q.top);
      f.fillStyle = INK.nearEdge; f.fillRect(q.x, q.top, q.w, 1);
      for (const w of q.wins) { f.fillStyle = w.c; f.fillRect(w.x, w.y, 1, 1); }
    }
    // the column's frame: a field-blue rule with ticks either side, and the black dithered out into the city
    const [b0, b1] = pl.band;
    for (let y = 0; y < H; y++) for (let k = 1; k <= 7; k++) {
      const dens = 1 - (k - 1) / 7;
      if (bayer(b0 - k, y) < dens) { f.fillStyle = INK.void; f.fillRect(b0 - k, y, 1, 1); }
      if (bayer(b1 - 1 + k, y) < dens) { f.fillStyle = INK.void; f.fillRect(b1 - 1 + k, y, 1, 1); }
    }
    f.fillStyle = INK.field;
    for (let y = 0; y < H; y += 2) { f.fillRect(b0 - 9, y, 1, 1); f.fillRect(b1 + 8, y, 1, 1); }
    for (let y = 4; y < H; y += 8) {
      const long = y % 32 === 4;
      f.fillStyle = long ? INK.signal : INK.farLit;
      f.fillRect(b0 - (long ? 12 : 11), y, long ? 3 : 2, 1); f.fillRect(b1 + 9, y, long ? 3 : 2, 1);
    }
  };
  const drawCity = (f: number, t: number) => {
    const pl = plan!, c = cctx!;
    const { w: W, h: H } = pl;
    c.drawImage(back, 0, 0);
    for (const bm of pl.beams) { // the searchlights, dithered, behind the near skylines
      const a = beamAngle(bm, f), dx = Math.sin(a), dy = -Math.cos(a);
      c.fillStyle = INK.flourishDim;
      for (let s = 4; s < bm.reach; s++) {
        const half = 1 + s * 0.06, cx = bm.x + dx * s, cy = bm.y + dy * s, dens = 0.4 * (1 - s / bm.reach);
        for (let k = -half; k <= half; k++) {
          const x = Math.round(cx - dy * k), y = Math.round(cy + dx * k);
          if (y >= 0 && x >= 0 && x < W && bayer(x, y) < dens) c.fillRect(x, y, 1, 1);
        }
      }
    }
    for (const s of pl.stars) if (starOn(s, f)) {
      c.fillStyle = s.c; c.fillRect(s.x, s.y, 1, 1);
      if (s.cross) { c.fillStyle = INK.flourishDim; c.fillRect(s.x - 1, s.y, 1, 1); c.fillRect(s.x + 1, s.y, 1, 1); c.fillRect(s.x, s.y - 1, 1, 1); c.fillRect(s.x, s.y + 1, 1, 1); }
    }
    for (let i = 0; i < flyerCount(W); i++) {
      const q = flyerAt(i, t, W, H);
      c.fillStyle = INK.midEdge; c.fillRect(q.x, q.y, 4, 1);
      c.fillStyle = INK.boneDim; c.fillRect(q.x + (q.dir === 1 ? 3 : 0), q.y, 1, 1);
      if (q.blink) { c.fillStyle = INK.alert; c.fillRect(q.x - 1, q.y, 1, 1); c.fillStyle = INK.signal; c.fillRect(q.x + 4, q.y, 1, 1); }
    }
    c.drawImage(front, 0, 0);
    for (const q of pl.buildings) {
      if (q.layer !== 1) continue;
      for (const w of q.wins) if (w.flip) { c.fillStyle = windowLit(w, f) ? w.c : INK.mid; c.fillRect(w.x, w.y, 1, 1); }
      for (const m of q.masts) if (mastOn(m, f)) { c.fillStyle = INK.alert; c.fillRect(m.x, m.y, 1, 1); }
      for (const s of q.signs) {
        const on = signOn(s, f);
        if (s.w > 3) { c.fillStyle = INK.near; c.fillRect(s.x, s.y, s.w, s.h); }
        if (!on && s.w <= 3) continue;
        c.fillStyle = on ? s.c : INK.midEdge;
        for (let dy = 0; dy < s.h; dy++) for (let dx = 0; dx < s.w; dx++) if (signPixel(s, dx, dy, f)) c.fillRect(s.x + dx, s.y + dy, 1, 1);
      }
    }
    const tr = trainAt(t, W);
    if (tr) {
      const y = pl.rail - 3;
      c.fillStyle = '#1b2060'; c.fillRect(tr.x, y, TRAIN_LEN, 3);
      c.fillStyle = INK.bone;
      for (let x = tr.x + 2; x < tr.x + TRAIN_LEN - 2; x += 3) if ((x - tr.x) % 16 !== 14) c.fillRect(x, y + 1, 1, 1);
      const head = tr.dir === 1 ? tr.x + TRAIN_LEN - 1 : tr.x, tail = tr.dir === 1 ? tr.x : tr.x + TRAIN_LEN - 1;
      c.fillRect(head, y + 1, 1, 1);
      c.fillStyle = INK.alert; c.fillRect(tail, y + 1, 1, 1);
    }
    for (let i = 0; i < carCount(W); i++) {
      const q = carAt(i, t, W);
      c.fillStyle = q.row === 0 ? INK.bone : INK.alert;
      c.fillRect(q.x, pl.street[q.row], 1, 1); c.fillRect(q.x + 2, pl.street[q.row], 1, 1);
    }
  };
  paintLayers(plan);
  return { canvas: cctx, draw: drawCity };
}

/** How many pixels of the two pictures differ. */
const differ = (a: Uint8ClampedArray, b: Uint8ClampedArray): number => {
  let n = Math.abs(a.length - b.length);
  for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n++;
  return n;
};

/** The city's seed (works/list-deco.ts), as a 1920 x 1080 desktop and a 1366 x 768 laptop have it. */
const SEED = 0x2e7ac, SIZES: [number, number, [number, number]][] = [[480, 270, [91, 389]], [456, 256, [95, 361]]];

describe("the list's city, in memory", () => {
  for (const [w, h, band] of SIZES) {
    const plan = planCity(SEED, w, h, band);
    it(`is the picture it was over 240 frames, ${w} x ${h}: no pixel differs`, () => {
      const was = before(plan), data = new Uint8ClampedArray(w * h * 4), now = new CityPicture(plan, data);
      let off = 0, moved = 0;
      const last = new Uint8ClampedArray(data.length);
      was.canvas.strokes = 0;
      for (let f = 48; f < 288; f++) { // (from the page's own first frame: the first train under way)
        was.draw(f, f / STEPS); now.draw(f, f / STEPS);
        off += differ(data, was.canvas.px);
        if (differ(data, last)) moved++;
        last.set(data);
      }
      expect(off).toBe(0);
      expect(moved).toBe(240); // (and it lives: no two frames are alike)
      console.log(`  ${w} x ${h}: ${Math.round((was.canvas.strokes / 240) * STEPS)} rectangles a second before, none now`);
    }, 60000);

    it(`and at any frame, in any order: far on, back again, the still, ${w} x ${h}`, () => {
      const was = before(plan), data = new Uint8ClampedArray(w * h * 4), now = new CityPicture(plan, data);
      for (const f of [60, 40000, 7, 60, 863999, 241, 240, 0]) {
        was.draw(f, f / STEPS); now.draw(f, f / STEPS);
        expect(differ(data, was.canvas.px), `frame ${f}`).toBe(0);
      }
    }, 60000);
  }

  it('leaves no pixel bare, whatever machine it is worked out on', () => {
    const [w, h, band] = SIZES[1], plan = planCity(SEED, w, h, band), data = new Uint8ClampedArray(w * h * 4);
    new CityPicture(plan, data).draw(60, 5);
    for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) throw new Error(`bare at ${(i - 3) / 4}`);
    expect([data[0], data[1], data[2]]).toEqual(hex(INK.void));
  });
});
