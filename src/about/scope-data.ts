/** THE SCOPE'S SUMS (pure; the tests hold them): a picture's pixels counted the way a colourist's instruments count
 *  them. Every count comes back as a Uint8Array normalised 0 to 255 on a logarithmic curve, the busiest cell at 255 and
 *  a cell that holds even one pixel never at 0 (an instrument shows its faint traces). Row 0 is the TOP of the screen:
 *  the brightest level, or the highest Cr. */

/** RGBA bytes, four a pixel (what `getImageData` hands over). */
export type Px = Uint8ClampedArray | Uint8Array;

/** Luma, Rec. 709, 0 to 255. */
export const luma = (r: number, g: number, b: number): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Colour difference, Rec. 709, each -0.5 to 0.5: `[Cb, Cr]`. */
export function cbcr(r: number, g: number, b: number): [number, number] {
  const y = luma(r, g, b);
  return [(b - y) / 1.8556 / 255, (r - y) / 1.5748 / 255];
}

/** The vectorscope's six targets: the calibration band's colours, as the page's own swatches have them. */
export const TARGETS: readonly (readonly [number, number, number])[] = [
  [0xc8, 0xff, 0x00], [0xff, 0x2e, 0x63], [0x24, 0x18, 0xff], [0xb7, 0x9c, 0xff], [0xed, 0xed, 0xe6], [0x0a, 0x0a, 0x12],
];

const clampInt = (v: number, hi: number): number => (v < 0 ? 0 : v > hi ? hi : v);

/** The cell of a `size x size` vectorscope a colour falls in; `gain` magnifies about the middle, as a scope's 2x does. */
export function vectorCell(r: number, g: number, b: number, size: number, gain = 1): [number, number] {
  const [cb, cr] = cbcr(r, g, b);
  return [clampInt(Math.round((cb * gain + 0.5) * (size - 1)), size - 1), clampInt(Math.round((0.5 - cr * gain) * (size - 1)), size - 1)];
}

/** Counts to 0..255, logarithmic. */
export function normalise(n: Uint32Array): Uint8Array {
  let max = 0;
  for (let i = 0; i < n.length; i++) if (n[i] > max) max = n[i];
  const out = new Uint8Array(n.length);
  if (!max) return out;
  const k = 255 / Math.log(1 + max);
  for (let i = 0; i < n.length; i++) if (n[i]) out[i] = Math.max(1, Math.round(Math.log(1 + n[i]) * k));
  return out;
}

/** Per column of the screen, how many of the picture's pixels stand at each level. Fewer columns than the picture:
 *  neighbours are counted together. More: a column between two of the picture's takes its rows from both, dithered, so a
 *  wide screen shows no doubled columns. */
function columns(w: number, h: number, cols: number, levels: number, value: (i: number) => number): Uint8Array {
  const n = new Uint32Array(cols * levels);
  const put = (x: number, y: number, c: number): void => {
    const row = levels - 1 - clampInt(Math.round((value((y * w + x) * 4) / 255) * (levels - 1)), levels - 1);
    n[row * cols + c]++;
  };
  if (cols <= w) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, Math.floor((x * cols) / w));
  } else {
    for (let c = 0; c < cols; c++) {
      const s = ((c + 0.5) * w) / cols - 0.5, x0 = Math.floor(s), f = s - x0;
      for (let y = 0; y < h; y++) put(clampInt(((y * 5 + c * 3) % 8) / 8 < f ? x0 + 1 : x0, w - 1), y, c);
    }
  }
  return normalise(n);
}

/** The waveform: luma by column. `cols x levels` cells, row by row. */
export function waveform(px: Px, w: number, h: number, cols: number, levels: number): Uint8Array {
  return columns(w, h, cols, levels, (i) => luma(px[i], px[i + 1], px[i + 2]));
}

/** The RGB parade: the same for red, green and blue apart. */
export function parade(px: Px, w: number, h: number, cols: number, levels: number): [Uint8Array, Uint8Array, Uint8Array] {
  const one = (ch: number): Uint8Array => columns(w, h, cols, levels, (i) => px[i + ch]);
  return [one(0), one(1), one(2)];
}

/** The vectorscope: a `size x size` count of the colour differences, blue to the right, red to the top. */
export function vector(px: Px, w: number, h: number, size: number, gain = 1): Uint8Array {
  const n = new Uint32Array(size * size);
  for (let i = 0; i < w * h * 4; i += 4) {
    const [x, y] = vectorCell(px[i], px[i + 1], px[i + 2], size, gain);
    n[y * size + x]++;
  }
  return normalise(n);
}

/** A picture to read when the photograph cannot be: seeded, a dark room with a warm window and a cool one. The panel is
 *  never empty, and the same seed gives the same trace. */
export function standIn(seed: number, w: number, h: number): Uint8ClampedArray {
  let s = (Math.abs(seed | 0) % 0x7ffffffe) + 1;
  const rnd = (): number => (s = (s * 48271) % 0x7fffffff) / 0x7fffffff;
  const px = new Uint8ClampedArray(w * h * 4);
  const ph = rnd() * 6.28, warm = 0.2 + rnd() * 0.2, cool = 0.6 + rnd() * 0.2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h, i = (y * w + x) * 4;
    const base = 26 + 20 * Math.sin(u * 7 + ph) + 34 * v;
    const a = 175 * Math.exp(-((u - warm) ** 2) * 60 - (v - 0.35) ** 2 * 14), b = 150 * Math.exp(-((u - cool) ** 2) * 90 - (v - 0.5) ** 2 * 9);
    const grit = (rnd() - 0.5) * 22;
    px[i] = base + a + b * 0.35 + grit;
    px[i + 1] = base + a * 0.72 + b * 0.6 + grit;
    px[i + 2] = base + 6 + a * 0.3 + b + grit;
    px[i + 3] = 255;
  }
  return px;
}
