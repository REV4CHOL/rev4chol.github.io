/** THE WORDS PAINTED ON THE BUILDING, from the owner's own files (site.json, about.json; owner, 2026-12-30: "ensure this entire
 *  animation has editable text in our files"): the name as a sign of standing letters on the roof, the statement under it, the two
 *  banks' boards, the name of each skill on the edge of its room's floor. Drawn once, as the film opens, in the site's own faces.
 *
 *  Places, sizes and colours are the building's own drawing's: a word that fits stands exactly as it was drawn there, a longer one
 *  is made smaller until it fits its place, and nothing ever stands over an edge. Units are the house's (x out, y back along the
 *  train, z up). */
import type { AboutContent } from '../../lib/content';
import { BELT, makePieces, PLANE, SMOOTH, Writer, type Pieces } from './life/pieces';
import { aToZ } from './words';
import type { Head } from './world';

/* ------------------------------------------------------------------------------------------ which room a skill gets -- */

export type SkillRoom = 'cinema' | 'coding' | 'color' | 'directing' | 'effects' | 'layers' | 'claude' | 'resolve';
type Bank = 'creative' | 'technical';
/** Each bank's four rooms, left to right and from the top, as the names of today read A to Z. `u` and `z`: where the room begins
 *  along its wall and up; `group`: its light (the house's fourteen rooms from 10 on). */
export const SKILL_ROOMS: readonly { id: SkillRoom; bank: Bank; skill: string; u: number; z: number; group: number }[] = [
  { id: 'cinema', bank: 'creative', skill: 'Cinematography', u: 2, z: 102, group: 16 },
  { id: 'coding', bank: 'creative', skill: 'Coding', u: 109, z: 102, group: 17 },
  { id: 'color', bank: 'creative', skill: 'Colorist', u: 2, z: 0, group: 18 },
  { id: 'directing', bank: 'creative', skill: 'Directing', u: 109, z: 0, group: 19 },
  { id: 'effects', bank: 'technical', skill: 'Adobe After Effects', u: 109, z: 102, group: 20 },
  { id: 'layers', bank: 'technical', skill: 'Adobe Photoshop', u: 2, z: 102, group: 21 },
  { id: 'claude', bank: 'technical', skill: 'Claude', u: 109, z: 0, group: 22 },
  { id: 'resolve', bank: 'technical', skill: 'DaVinci Resolve', u: 2, z: 0, group: 23 },
];
const plain = (s: string): string => s.normalize('NFC').trim(), same = (a: string, b: string): boolean => plain(a).toLowerCase() === b.toLowerCase();

/** The name over each room. A skill the house was built for has its own room, any other a room of its bank that is left over (both
 *  A to Z). A bank has four rooms: the first four of the file have them, and a room without a name keeps a bare floor edge. */
export function roomsOf(creative: readonly string[], technical: readonly string[]): Partial<Record<SkillRoom, string>> {
  const out: Partial<Record<SkillRoom, string>> = {};
  for (const [bank, all] of [['creative', creative], ['technical', technical]] as const) {
    const rooms = SKILL_ROOMS.filter((r) => r.bank === bank), names = all.map(plain).filter(Boolean).slice(0, rooms.length), others: string[] = [];
    for (const n of names) {
      const own = rooms.find((r) => same(n, r.skill) && !out[r.id]);
      if (own) out[own.id] = n; else others.push(n);
    }
    const free = rooms.filter((r) => !out[r.id]);
    aToZ(others).forEach((n, i) => { out[free[i].id] = n; });
  }
  return out;
}

/** `small`: ON A PHONE the rooms' names would be 4 px high as they are painted elsewhere. For one evening's hour they were the page's own words under the picture
 *  instead (owner, 2026-12-31: "why my creative skills and technical skills are not on the building?"): they stand ON THE BUILDING on every screen. On a phone each has
 *  a plate of its own, as long as its room, before the floor's edge, its capitals over twice as high (PLATE); and the two boards' letters stand higher on their boards. */
export interface PaintedWords { name: string; statement: string; banks: Record<Bank, string>; rooms: Partial<Record<SkillRoom, string>>; small?: true }
export const paintedWords = (name: string, about: AboutContent, small = false): PaintedWords => ({
  name: plain(name).toUpperCase(),
  statement: plain(about.statement),
  banks: { creative: plain(about.film.banks.creative).toUpperCase(), technical: plain(about.film.banks.technical).toUpperCase() },
  rooms: roomsOf(about.skills.creative, about.skills.technical),
  ...(small ? { small } : {}),
});
/** How much higher than wide a board's letters are drawn on a phone: seen from over the roof all that stands is a third lower than it is wide, and the board has the room. */
export const TALLER = 1.7;
/** A room's plate on a phone, units: how high it and the capitals on it are, whatever the name's length, how far before the wall it hangs and where its middle is, from the floor. */
export const PLATE = { high: 17.6, caps: 12, out: 268.6, mid: -0.4 } as const;

/* ------------------------------------------------------------------------------------------------- the faces -- */

/** The two voices as the site's own sheet has them (styles/tokens.css), their Vietnamese companions with them. */
export const DISPLAY = "'RVL Viet Display First', 'Clash Display', 'RVL Viet Display', system-ui, sans-serif";
export const MICRO = "'RVL Viet Micro First', 'Martian Mono', 'Geist Mono', ui-monospace, monospace";
const FACES = { sign: [700, DISPLAY], board: [700, DISPLAY], room: [700, MICRO], line: [600, MICRO] } as const;
type Face = keyof typeof FACES;
const font = (face: Face, px: number): string => `${FACES[face][0]} ${px}px ${FACES[face][1]}`;

/** Brings the faces these very words need (a companion only comes for its own letters). Never holds the film up for long: a face
 *  that does not come is drawn by the next of its voice. */
export async function facesFor(w: PaintedWords, most = 3000): Promise<void> {
  const want: [Face, string][] = [['sign', w.name], ['board', w.banks.creative + w.banks.technical], ['room', Object.values(w.rooms).join('').toUpperCase()], ['line', w.statement]];
  await Promise.race([Promise.allSettled(want.map(([f, text]) => document.fonts.load(font(f, 32), text || ' '))), new Promise((r) => setTimeout(r, most))]);
  // (a browser's first letter on a canvas takes most of what the whole painting does: here, in a moment of its own)
  const g = canvas(8, 8);
  g.font = font('sign', 8); g.fillText('A', 0, 8);
}

/* ------------------------------------------------------------------------------------------ how a word is fitted -- */

/** What a word takes at its full size, units: along its line, over it and under it; and what its place has. */
export interface Room { long: number; over: number; under: number }
/** How much smaller a word is made for its place, and how far it is let down there: capitals stand where they were drawn, letters
 *  with accents over them use the room under the line first. */
export function fitted(word: Room, place: Room): { k: number; down: number } {
  const k = Math.min(1, place.long / Math.max(1e-6, word.long), (place.over + place.under) / Math.max(1e-6, word.over + word.under));
  return { k, down: Math.max(0, word.over * k - place.over) };
}

/** The sign's board: its left end, its foot, how long it is, how tall its capitals are and how far an accent may stand over them. */
export const SIGN = { X: 100, Y: 334, Z: 546, len: 380, cap: 46, accent: 24 } as const;
/** between two letters: never closer, never farther than this, in letter heights */
const CLOSE = 0.005, APART = 0.3;
/** The sign's letters across its board: the size they are cut at (of the one asked for) and where each begins. They reach from end
 *  to end as long as the air between them allows it; a short name stands in the middle. */
export function acrossSign(widths: readonly number[], len: number = SIGN.len, cap: number = SIGN.cap): { k: number; at: number[] } {
  const n = widths.length, sum = widths.reduce((p, q) => p + q, 0), k = Math.min(1, len / Math.max(1e-6, sum + (n - 1) * CLOSE * cap));
  const gap = n > 1 ? Math.min((len - sum * k) / (n - 1), APART * cap) : 0;
  let x = (len - sum * k - gap * (n - 1)) / 2;
  return { k, at: widths.map((w) => { const at = x; x += w * k + gap; return at; }) };
}

export interface Tile { w: number; h: number; x: number; y: number }
/** The widest a sheet may be, and the air between two pictures on it (it is read smoothly, and from afar). */
export const WIDEST = 2048;
const AIR = 4;
/** Lays the pictures on shelves, the tallest first, and answers how large a sheet they need. */
export function pack(tiles: Tile[], widest: number = WIDEST): { w: number; h: number } {
  const shelves: { x: number; y: number; h: number }[] = [];
  let w = 1, h = 0;
  for (const t of [...tiles].sort((a, b) => b.h - a.h || b.w - a.w)) {
    let s = shelves.find((e) => e.x + t.w <= widest);
    if (!s) { shelves.push((s = { x: 0, y: h, h: t.h })); h += t.h + AIR; }
    t.x = s.x; t.y = s.y; s.x += t.w + AIR; w = Math.max(w, t.x + t.w);
  }
  return { w, h: Math.max(1, h - AIR) };
}

/* ------------------------------------------------------------------------------------------------ the painting -- */

/** Texels a unit of a painted word (the sign's letters have one: they are cut from the building's own pixels). */
const FINE = 8;
const LIME = '#C8FF00', BONE = '#EDEDE6', INK = 'rgba(9, 7, 26, 0.94)';
/** the sign's own limes from dark to bright, and its face */
const px = (hex: string): number => (0xff000000 | (parseInt(hex.slice(4), 16) << 16) | (parseInt(hex.slice(2, 4), 16) << 8) | parseInt(hex.slice(0, 2), 16)) >>> 0;
const DEEP = px('456000'), SIDE = px('749800'), TOP = px('a2d000'), RIM = px('c8ff00'), EDGE = px('e8ff94'), FACE = px('ededE6');
/** the letters' depth, and the slices a unit of it (side on they must close) */
const DEPTH = 9, SLICES = 5;
/** twice the sign's middle: what is turned about it stands at this less its own place */
const MID = { x: 2 * SIGN.X - DEPTH, y: 2 * SIGN.Y - SIGN.len } as const;

/** How long a room is along its wall, and the air a name keeps from either end of its place. */
const ROOM = 105, KEEP = 4;
/** THE PLACE OF A ROOM'S NAME on the edge of its floor, from and to, along the wall: inside its own room, and it ends before whatever hangs
 *  before that wall (owner, 2026-12-30, of ADOBE AFTER EFFECTS, its first letter lost in the film's holes: "This text is clipping on left.
 *  Fix. Ensure this never happen again"). A name longer than that is made smaller, never cut. */
export const namePlace = (r: { u: number }): { from: number; to: number } => ({ from: r.u + KEEP, to: Math.min(r.u + ROOM, r.u < BELT.at ? BELT.at : Infinity) - KEEP });

/** A word on a plane: the middle of its line, whether it stands on the side wall (its line then runs towards the train's head), its size and what its place has. */
export interface Word { text: string; at: readonly [number, number, number]; side: boolean; size: number; /** its height, times */ tall?: number; /** on a plate so long */ plate?: number; gap: number; face: Face; colour: string; cls: number; body: number; place: Room }
export function wordsOf(w: PaintedWords): Word[] {
  const out: Word[] = [], put = (text: string | undefined, rest: Omit<Word, 'text' | 'cls'>): void => { if (text) out.push({ text, cls: 2, ...rest }); };
  for (const r of SKILL_ROOMS) {
    if (w.small) {
      const { from, to } = namePlace(r), mid = (from + to) / 2, side = r.bank === 'technical', z = r.z + PLATE.mid;
      put(w.rooms[r.id]?.toUpperCase(), { at: side ? [PLATE.out, mid, z] : [mid, PLATE.out, z], side, size: 9.4, plate: to - from + 2 * KEEP, gap: 0.05, face: 'room', colour: BONE, body: 5000 + r.group, place: { long: to - from, over: 9.4, under: 2.5 } });
      continue;
    }
    // (half-way out under the floor's ledge: farther in, the ledge hides their tops from above, farther out they leave the floor's edge behind them)
    const wall = 264, { from, to } = namePlace(r), mid = (from + to) / 2, side = r.bank === 'technical', z = r.z + 4.6;
    put(w.rooms[r.id]?.toUpperCase(), { at: side ? [wall, mid, z] : [mid, wall, z], side, size: 6.6, gap: 0.05, face: 'room', colour: BONE, body: 5000 + r.group, place: { long: to - from, over: 5.5, under: 2.5 } });
  }
  const tall = w.small ? { tall: TALLER } : {};
  put(w.banks.creative, { at: [52, 268, 215.4], side: false, size: 13, ...tall, gap: 0.1, face: 'board', colour: LIME, body: 5006, place: { long: 88, over: 11.3, under: 3.6 } });
  put(w.banks.technical, { at: [268, 59, 215.4], side: true, size: 13, ...tall, gap: 0.1, face: 'board', colour: LIME, body: 5006, place: { long: 102, over: 11.3, under: 3.6 } });
  put(w.statement, { at: [SIGN.X + 6, SIGN.Y - SIGN.len / 2, SIGN.Z - 11.6], side: true, size: 8.6, gap: 0.28, face: 'line', colour: BONE, body: 5007, place: { long: SIGN.len, over: 10, under: 5.5 } });
  return out;
}

/** letter by letter, a loose accent with the letter it belongs to */
const lettersOf = (s: string): string[] => s.match(/\P{M}\p{M}*/gu) ?? [];
const canvas = (w: number, h: number): CanvasRenderingContext2D => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c.getContext('2d', { willReadFrequently: true })!;
};

interface Letter { /** from the sign's left end */ x: number; w: number; h: number; /** its highest px over the picture's foot */ top: number; tiles: Tile[]; px: Uint32Array[] }
/** The sign's letters, each cut out in whole px: its two sides' pictures and its face. */
function cutSign(g: CanvasRenderingContext2D, name: string): Letter[] {
  const all = lettersOf(name);
  if (!all.length) return [];
  let size = 64;
  const set = (s: number): void => { g.font = font('sign', s); }, rises = (t: string): number => g.measureText(t).actualBoundingBoxAscent, falls = (t: string): number => g.measureText(t).actualBoundingBoxDescent;
  for (set(size); rises('H') > SIGN.cap; set(size)) size -= 0.5;
  size *= Math.min(1, (SIGN.cap + SIGN.accent) / Math.max(1, rises(name) + falls(name)));
  set(size);
  size *= acrossSign(all.map((c) => g.measureText(c).width)).k;
  set(size);
  const wide = all.map((c) => g.measureText(c).width), { at } = acrossSign(wide);
  // (what hangs under the line, a Vietnamese dot or a comma, lifts the whole name: it would stand behind the board)
  const under = Math.max(4, Math.ceil(falls(name)) + 1), over = Math.max(Math.round(rises('H')) + 4, Math.ceil(rises(name)) + 1), h = under + over;
  // (all of them on one strip, each with air enough for what leans out of it, and read back once)
  const cells = wide.map((v) => Math.ceil(v) + 8), from: number[] = [];
  let long = 0;
  for (const w of cells) { from.push(long); long += w + 24; }
  g.canvas.width = long; g.canvas.height = h; set(size); g.fillStyle = '#fff';
  all.forEach((c, i) => g.fillText(c, from[i] + 4, over));
  const d = g.getImageData(0, 0, long, h).data, out: Letter[] = [];
  cells.forEach((w, i) => {
    const back = new Uint32Array(w * h), side = new Uint32Array(w * h), face = new Uint32Array(w * h), near = new Uint8Array(w * h), run = new Uint8Array(w);
    // how far each px is from the letter's edge, the four ways: down and right first, then up and left
    let top = 0;
    for (let j = 0, o = 0; j < h; j++) for (let q = 0, r = 0; q < w; q++, o++) {
      const on = d[(j * long + from[i] + q) * 4 + 3] > 118;
      r = on ? r + 1 : 0; run[q] = on ? run[q] + 1 : 0; near[o] = Math.min(r, run[q], 5);
      if (!on) continue;
      top ||= h - j;
      back[o] = run[q] === 1 ? TOP : DEEP; side[o] = run[q] === 1 ? TOP : SIDE;
    }
    if (!top) return;
    run.fill(0);
    for (let j = h - 1, o = w * h - 1; j >= 0; j--) for (let q = w - 1, r = 0; q >= 0; q--, o--) {
      if (!near[o]) { r = run[q] = 0; continue; }
      const e = Math.min(near[o], ++r, ++run[q]);
      face[o] = e === 1 ? EDGE : e === 2 ? RIM : e < 5 ? TOP : FACE;
    }
    out.push({ x: Math.round(at[i]) - 4, w, h, top, px: [back, side, face], tiles: [0, 1, 2].map(() => ({ w, h, x: 0, y: 0 })) });
  });
  return out;
}

/** Draws them all. `solid`: so many of the pieces, the first ones, are the sign's letters, hard-edged like the building itself; the
 *  rest are words with soft edges and belong with what is drawn as glass, the statement the last of them. `behind`: from this piece on the
 *  sign's letters and the statement once more, turned about their middle, for a camera behind the roof: the name reads from both sides.
 *  `tops`: the middle of each letter's top, for who stands on them. */
export function paintWords(head: Pick<Head, 'base' | 'fr'>, words: PaintedWords): { sheet: HTMLCanvasElement; pieces: Pieces; solid: number; behind: number; tops: { y: number; z: number }[] } {
  const m = canvas(64, 64), letters = cutSign(m, words.name), slices = DEPTH * SLICES + 1;
  const list = wordsOf(words).map((w) => {
    const chars = lettersOf(w.text), at1 = w.size * FINE;
    m.font = font(w.face, at1);
    const along = (t: string, n: number, size: number): number => m.measureText(t).width + n * w.gap * size;
    const as = m.measureText(w.text), wide = along(w.text, chars.length, at1) / FINE, { k, down } = fitted({ long: wide, over: as.actualBoundingBoxAscent / FINE, under: as.actualBoundingBoxDescent / FINE }, w.place);
    // (a word longer than the sheet is wide has fewer texels a unit)
    const res = Math.min(FINE, (WIDEST - 10) / (wide * k)), size = w.size * k * res, tall = w.plate ? PLATE.caps / ((m.measureText('H').actualBoundingBoxAscent / FINE) * k) : w.tall;
    m.font = font(w.face, size);
    const xs = chars.map((_, i) => 4 + along(chars.slice(0, i).join(''), i, size)), h0 = Math.ceil(size * 1.4), line = h0 * 0.76, more = Math.max(0, Math.ceil(m.measureText(w.text).actualBoundingBoxAscent + 2 - line));
    return { ...w, tall, chars, xs, res, size, h0, down, line: line + more, tile: { w: Math.ceil(along(w.text, chars.length, size)) + 8, h: h0 + more, x: 0, y: 0 } as Tile };
  });

  const plates = list.filter((w) => w.plate).length, dark: Tile = { w: 8, h: 8, x: 0, y: 0 };
  const { w: W, h: H } = pack([...letters.flatMap((l) => l.tiles), ...list.map((w) => w.tile), ...(plates ? [dark] : [])]), g = canvas(W, H);
  const pieces = makePieces(letters.length * slices * 2 + list.length + plates + 1), to = new Writer(pieces, head);
  const letter = (l: Letter, turned: boolean): void => {
    to.cls = 2; to.body = 5007;
    for (let s = 0; s < slices; s++) {
      const deep = Math.floor(s / SLICES), t = l.tiles[deep === DEPTH ? 2 : deep > DEPTH - 3 ? 1 : 0], x = SIGN.X - DEPTH + s / SLICES, y = SIGN.Y - l.x, d = turned ? -1 : 1;
      to.plane(turned ? MID.x - x : x, turned ? MID.y - y : y, SIGN.Z - 4, 0, -l.w * d, 0, 0, 0, l.h, d, 0, 0, t.x, t.y + t.h, t.x + t.w, t.y, PLANE);
    }
  };
  for (const l of letters) {
    l.px.forEach((d, i) => { const t = l.tiles[i]; g.putImageData(new ImageData(new Uint8ClampedArray(d.buffer as ArrayBuffer), l.w, l.h), t.x, t.y); });
    letter(l, false);
  }
  const solid = pieces.quads;
  if (plates) { g.fillStyle = INK; g.fillRect(dark.x, dark.y, dark.w, dark.h); }
  for (const w of list) {
    const { tile: t, res, tall = 1 } = w, long = t.w / res, high = (t.h / res) * tall, [x, y, z] = w.at, foot = w.plate ? z - PLATE.caps / 2 - ((t.h - w.line) / res) * tall : z - ((w.h0 / res) * 0.42 + w.down) * tall;
    g.font = font(w.face, w.size); g.fillStyle = w.colour;
    w.chars.forEach((c, i) => g.fillText(c, t.x + w.xs[i], t.y + w.line));
    to.cls = w.cls; to.body = w.body;
    if (w.plate) {
      const h = PLATE.high, l = w.plate, [a, b, c, d] = [dark.x + 3, dark.y + 5, dark.x + 5, dark.y + 3];
      if (w.side) to.plane(x, y + l / 2, z - h / 2, 0, -l, 0, 0, 0, h, 1, 0, 0, a, b, c, d, SMOOTH);
      else to.plane(x - l / 2, y, z - h / 2, l, 0, 0, 0, 0, h, 0, 1, 0, a, b, c, d, SMOOTH);
    }
    if (w.side) to.plane(x + 0.25, y + long / 2, foot, 0, -long, 0, 0, 0, high, 1, 0, 0, t.x, t.y + t.h, t.x + t.w, t.y, SMOOTH);
    else to.plane(x - long / 2, y + 0.25, foot, long, 0, 0, 0, 0, high, 0, 1, 0, t.x, t.y + t.h, t.x + t.w, t.y, SMOOTH);
  }
  // the roof's own once more, turned about their middle
  const behind = pieces.quads, said = list.at(-1);
  for (const l of letters) letter(l, true);
  if (said?.at[0] === SIGN.X + 6) {
    const { tile: t, res } = said, long = t.w / res, foot = said.at[2] - (said.h0 / res) * 0.42 - said.down;
    to.plane(MID.x - said.at[0] - 0.25, MID.y - said.at[1] - long / 2, foot, 0, long, 0, 0, 0, t.h / res, -1, 0, 0, t.x, t.y + t.h, t.x + t.w, t.y, SMOOTH);
  }
  return { sheet: g.canvas, pieces, solid, behind, tops: letters.map((l) => ({ y: SIGN.Y - l.x - l.w / 2, z: SIGN.Z - 4 + l.top })) };
}
