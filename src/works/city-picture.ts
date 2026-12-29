/** THE LIST'S CITY AS A PICTURE IN MEMORY (works/pixel-city.ts plans it, works/list-deco.ts shows it). Pure: a plan and a
 *  frame of the clock in, the pixels out.
 *
 *  Twelve times a second the city was painted onto its canvas a pixel at a time: 18,000 to 21,000 rectangles a second, each
 *  a call into the browser, most of them for the pixel that stood there already. The same strokes in the same order now go
 *  into an array, and the canvas is handed the finished picture in one call. */
import {
  bayer, beamAngle, carAt, carCount, flyerAt, flyerCount, INK, mastOn, Plan, signOn, signPixel, skyTone, starOn, trainAt, TRAIN_LEN, windowLit,
} from './pixel-city';

/** A colour as the picture holds it: its four bytes in the order ImageData has them, whatever the machine's own order. */
const inks = new Map<string, number>();
const inkOf = (hex: string): number => {
  let v = inks.get(hex);
  if (v === undefined) {
    v = new Uint32Array(new Uint8Array([parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255]).buffer)[0];
    inks.set(hex, v);
  }
  return v;
};

/** A sheet of pixels, painted as a canvas is: an ink, then rectangles of it, cut off at the sheet's edges. 0 is bare. */
class Sheet {
  private ink = 0;
  constructor(readonly w: number, readonly h: number, readonly px = new Uint32Array(w * h)) {}
  set fillStyle(hex: string) { this.ink = inkOf(hex); }
  fillRect(x: number, y: number, w: number, h: number): void {
    const x0 = Math.max(0, x), x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
    if (x0 >= x1) return;
    for (let r = Math.max(0, y); r < y1; r++) this.px.fill(this.ink, r * this.w + x0, r * this.w + x1);
  }
}

export class CityPicture {
  private readonly out: Sheet;
  /** the sky, the moon and the far skyline */
  private readonly back: Uint32Array;
  /** the mid and near skylines, their steady windows, the rail and the column's frame: the runs of it that are not open sky */
  private readonly front: { at: number; px: Uint32Array }[] = [];

  /** `data`: where the picture stands (an ImageData's, the size of the plan) */
  constructor(private readonly pl: Plan, data: Uint8ClampedArray = new Uint8ClampedArray(pl.w * pl.h * 4)) {
    this.out = new Sheet(pl.w, pl.h, new Uint32Array(data.buffer, data.byteOffset, pl.w * pl.h));
    this.back = this.paintBack();
    const { px } = this.paintFront();
    for (let a = 0; a < px.length;) {
      if (!px[a]) { a++; continue; }
      let b = a + 1;
      while (b < px.length && px[b]) b++;
      this.front.push({ at: a, px: px.subarray(a, b) });
      a = b;
    }
  }

  private paintBack(): Uint32Array {
    const pl = this.pl, { w: W, h: H } = pl, b = new Sheet(W, H), sky = INK.sky.map(inkOf), n = sky.length - 1;
    for (let y = 0; y < H; y++) {
      const tone = skyTone(y, H), lo = Math.min(n, Math.floor(tone)), fr = tone - lo;
      for (let x = 0; x < W; x++) b.px[y * W + x] = sky[fr > bayer(x, y) ? Math.min(n, lo + 1) : lo];
    }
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
    return b.px;
  }

  private paintFront(): Sheet {
    const pl = this.pl, { w: W, h: H } = pl, f = new Sheet(W, H);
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
    return f;
  }

  /** The whole picture at frame `f` of the clock, `t` seconds in: nothing is left of the frame before it. */
  draw(f: number, t: number): void {
    const pl = this.pl, c = this.out, { w: W, h: H } = pl;
    c.px.set(this.back);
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
    for (const run of this.front) c.px.set(run.px, run.at);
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
  }
}
