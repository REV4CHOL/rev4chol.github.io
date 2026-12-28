// PNG files read and written with Node alone (8 bits a channel, not interlaced): the bakers' own sheets, no others.
import { crc32, deflateSync, inflateSync } from 'node:zlib';

/** A PNG as { w, h, data }: RGBA, a byte each. */
export function readPng(buf) {
  let at = 8, w = 0, h = 0, type = 0, plte = null, trns = null; const parts = [];
  while (at < buf.length) {
    const n = buf.readUInt32BE(at), name = buf.toString('ascii', at + 4, at + 8), body = buf.subarray(at + 8, at + 8 + n);
    if (name === 'IHDR') {
      w = body.readUInt32BE(0); h = body.readUInt32BE(4); type = body[9];
      if (body[8] !== 8 || body[12] !== 0 || ![2, 3, 6].includes(type)) throw new Error('readPng: only 8-bit, not interlaced, RGB, RGBA or palette');
    } else if (name === 'PLTE') plte = body; else if (name === 'tRNS') trns = body; else if (name === 'IDAT') parts.push(body);
    at += 12 + n;
  }
  const bpp = type === 3 ? 1 : type === 2 ? 3 : 4, raw = inflateSync(Buffer.concat(parts)), row = w * bpp, px = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], from = y * (row + 1) + 1, to = y * row;
    for (let i = 0; i < row; i++) {
      const a = i >= bpp ? px[to + i - bpp] : 0, b = y ? px[to + i - row] : 0, c = y && i >= bpp ? px[to + i - row - bpp] : 0;
      let add = 0;
      if (f === 1) add = a; else if (f === 2) add = b; else if (f === 3) add = (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[to + i] = raw[from + i] + add;
    }
  }
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    if (type === 3) { const k = px[i]; data.set([plte[k * 3], plte[k * 3 + 1], plte[k * 3 + 2], trns && k < trns.length ? trns[k] : 255], i * 4); }
    else { data[i * 4] = px[i * bpp]; data[i * 4 + 1] = px[i * bpp + 1]; data[i * 4 + 2] = px[i * bpp + 2]; data[i * 4 + 3] = bpp === 4 ? px[i * 4 + 3] : 255; }
  }
  return { w, h, data };
}

const chunk = (type, body) => {
  const head = Buffer.alloc(4), tail = Buffer.alloc(4), typed = Buffer.concat([Buffer.from(type, 'ascii'), body]);
  head.writeUInt32BE(body.length); tail.writeUInt32BE(crc32(typed) >>> 0);
  return Buffer.concat([head, typed, tail]);
};
/** Each row under the filter that leaves the least in it (the usual guess: the smallest sum of its bytes). */
function filtered(px, row, h, bpp, plain) {
  const out = Buffer.alloc((row + 1) * h);
  for (let y = 0; y < h; y++) {
    let best = null, sum = Infinity, kind = 0;
    for (let f = 0; f <= (plain ? 0 : 4); f++) {
      const line = Buffer.alloc(row); let s = 0;
      for (let i = 0; i < row; i++) {
        const v = px[y * row + i], a = i >= bpp ? px[y * row + i - bpp] : 0, b = y ? px[(y - 1) * row + i] : 0, c = y && i >= bpp ? px[(y - 1) * row + i - bpp] : 0;
        let t = 0;
        if (f === 1) t = a; else if (f === 2) t = b; else if (f === 3) t = (a + b) >> 1;
        else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); t = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
        line[i] = v - t; s += line[i] < 128 ? line[i] : 256 - line[i];
      }
      if (s < sum) { sum = s; best = line; kind = f; }
    }
    out[y * (row + 1)] = kind; best.copy(out, y * (row + 1) + 1);
  }
  return out;
}
/** { w, h, data } (RGBA) as a PNG: a palette when it has 256 colours or fewer, plain RGB when it is opaque throughout
 *  (a sheet of numbers), else RGBA. */
export function writePng({ w, h, data }) {
  const seen = new Map(); let opaque = true;
  for (let i = 0; i < w * h; i++) {
    if (data[i * 4 + 3] !== 255) opaque = false;
    if (seen.size <= 256) { const k = data[i * 4 + 3] ? ((data[i * 4] << 24) | (data[i * 4 + 1] << 16) | (data[i * 4 + 2] << 8) | data[i * 4 + 3]) >>> 0 : 0; if (!seen.has(k)) seen.set(k, seen.size); }
  }
  const small = seen.size <= 256, bpp = small ? 1 : opaque ? 3 : 4, px = Buffer.alloc(w * h * bpp);
  for (let i = 0; i < w * h; i++) {
    if (small) px[i] = seen.get(data[i * 4 + 3] ? ((data[i * 4] << 24) | (data[i * 4 + 1] << 16) | (data[i * 4 + 2] << 8) | data[i * 4 + 3]) >>> 0 : 0);
    else for (let c = 0; c < bpp; c++) px[i * bpp + c] = data[i * 4 + c];
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = small ? 3 : opaque ? 2 : 6;
  const pal = [...seen.keys()], mid = small ? [
    chunk('PLTE', Buffer.from(pal.flatMap((k) => [k >>> 24, (k >>> 16) & 255, (k >>> 8) & 255]))), chunk('tRNS', Buffer.from(pal.map((k) => k & 255))),
  ] : [];
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), ...mid,
    chunk('IDAT', deflateSync(filtered(px, w * bpp, h, bpp, small), { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}
