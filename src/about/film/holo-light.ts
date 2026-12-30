/** WHAT THE TWO HOLOGRAMS DO TO THE FILM'S OWN PICTURE: the photo's light on the roof, the clouds and the air (holo.ts draws the photo itself), and the cone of the board that
 *  says INITIATE CONTACT?. The stage (stage.ts) asks `aim` once a picture, then draws `before` and `after` its lens. Only the px round them are ever asked for. */
import type { Glow, Mark, Sky, Throw } from './contract';
import { AIRF, AIRS, CONEF, FALLS, SPILLF, TILE, tile } from './holo-shaders';
import { QUAD } from './shaders';

type Values = Record<string, number | ArrayLike<number> | WebGLTexture>;
/** What the stage knows of the picture it is drawing. */
export interface Scene {
  /** its size, px, and how many of them a css px is; dots of the painted width */ w: number; h: number; k: number; px: number;
  /** the lens: half of what it sees each way, its place and its three ways; the train's own light on the roof */ lens: readonly [number, number]; eye: ArrayLike<number>; fwd: ArrayLike<number>; right: ArrayLike<number>; up: ArrayLike<number>; thrower: ArrayLike<number>;
  /** how soft a thing so many dots off is, px of the painted width */ soft(z: number): number;
  /** the solids' light and depth, the clouds' */ seen: { uC: WebGLTexture; uDepth: WebGLTexture; uCloud: WebGLTexture; uCloudZ: WebGLTexture; uNF: ArrayLike<number>; uSS: number };
  /** how much of the hole's light is in the air */ hole: number; sky: Sky; marks: Record<'roofFace' | 'signal' | 'roofSignal', Mark>;
}
export const lightPrograms = { spill: [QUAD, SPILLF], air: [QUAD, AIRF], cone: [QUAD, CONEF] };
const ease = (t: number): number => { const q = Math.min(1, Math.max(0, t)); return q * q * (3 - 2 * q); };

/** `paint` is the stage's own: a program over the whole of a target. */
export function openLight<T>(gl: WebGL2RenderingContext, paint: (to: T, program: string, v: Values) => void): { aim(g: Glow | null, s: Scene): { before(to: T): void; after(to: T): void } } {
  const picture = (from: Uint8Array | HTMLCanvasElement, loops: boolean): WebGLTexture => {
    const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (from instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, TILE, TILE, 0, gl.RED, gl.UNSIGNED_BYTE, from); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, from);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, loops ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return t;
  };
  const chance = picture(tile(), true);
  let small: WebGLTexture | null = null, of: HTMLCanvasElement | null = null;
  /** adds the light of a program to `to`, in the box l, t, r, b (px of the picture, down from its top) */
  function add(to: T, program: string, v: Values, s: Scene, l: number, t: number, r: number, b: number): void {
    const x = Math.max(0, Math.floor(l)), y = Math.max(0, Math.floor(s.h - b)), w = Math.min(s.w, Math.ceil(r)) - x, h = Math.min(s.h, Math.ceil(s.h - t)) - y;
    if (w <= 0 || h <= 0) return;
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h);
    paint(to, program, v);
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
  }
  /** the cone's middle and half its width, seen from the projector: it holds the whole of a sheet hw x hh */
  function fan(fx: number, fy: number, hw: number, hh: number): [number, number, number] {
    const l = Math.hypot(fx, fy) || 1, ax = -fx / l, ay = -fy / l;
    let half = 0;
    for (const x of [-hw, hw]) for (const y of [-hh, hh]) { const vx = x - fx, vy = y - fy; half = Math.max(half, Math.abs(Math.atan2(vx * -ay + vy * ax, vx * ax + vy * ay))); }
    return [-ay, ax, Math.min(1.35, half)];
  }
  /** what a cone needs, in widths `w` of what it shows */
  function throws(q: Throw, w: number, hw: number, hh: number, near: Mark, z: number, s: Scene): Values {
    const fx = (q.fromX - q.x) / w, fy = (q.fromY - q.y) / w;
    return { ...s.seen, uTile: chance, uSize: [s.w, s.h], uAt: [q.x * s.k, q.y * s.k, w * s.k], uPow: q.on * q.power, uPx: Math.max(1, s.px), uT: s.sky.clock, uFrom: [fx, fy], uHalf: [hw, hh], uFan: fan(fx, fy, hw, hh), uDeep: [s.sky.focal / Math.max(0.01, near.k), z] };
  }
  return {
    aim(g, s) {
      const { sky, k } = s;
      /** how much of it hangs in the air after the lens has done its work: it is as sharp as the lens is so far off */
      const crisp = (z: number): number => 1 - ease(s.soft(z) / 3);
      const lamps: { to: 'before' | 'after'; go(to: T): void }[] = [];
      if (g && g.on > 0 && g.small) {
        if (of !== g.small) { of = g.small; gl.deleteTexture(small); small = picture(of, false); }
        const w = g.w, z = sky.focal / Math.max(0.01, w / 30), r = FALLS * w, a = AIRS * w, sharp = crisp(z), cy = Math.cos(g.lean[0]), sy = Math.sin(g.lean[0]), cp = Math.cos(g.lean[1]), sp = Math.sin(g.lean[1]);
        const v = throws(g, w, 0.5, 0.625, s.marks.roofFace, z, s), at = [0, 1, 2].map((i) => s.eye[i] + (s.fwd[i] + s.right[i] * (g.x / sky.w - 0.5) * 2 * s.lens[0] + s.up[i] * (0.5 - g.y / sky.h) * 2 * s.lens[1]) * z);
        const fell = { ...v, uEye: s.eye, uFwd: s.fwd, uRight: s.right, uUp: s.up, uLens: s.lens, uLit: at, uThrow: s.thrower };
        // (the turned sheet's own three ways: across, down, and away from the lens)
        const air: Values = { ...v, uSmall: small!, uEyeAt: [(g.x - sky.w / 2) / w, (g.y - sky.h / 2) / w, sky.focal / w], uSheetR: [cy, 0, sy], uSheetN: [-sy * cp, sp, cy * cp], uSheetD: [sp * sy, cp, -sp * cy], uHoleAt: [(sky.x - g.x) / w, (sky.y - g.y) / w], uDisc: (sky.disc * 1.02) / w, uHoleK: s.hole };
        const airs = (much: number) => (to: T): void => add(to, 'air', { ...air, uPow: (air.uPow as number) * much }, s, (g.x - a) * k, (g.y - a) * k, (g.x + a) * k, (g.y + a) * k);
        lamps.push({ to: 'before', go: (to) => add(to, 'spill', fell, s, (g.x - r) * k, (g.y - r) * k, (g.x + r) * k, (g.y + r) * k) });
        if (sharp < 1) lamps.push({ to: 'before', go: airs(1 - sharp) });
        if (sharp > 0) lamps.push({ to: 'after', go: airs(sharp) });
      }
      const b = g?.board;
      if (b && b.on > 0) {
        const w = b.unit, hw = b.hw / w, hh = b.hh / w, z = sky.focal / Math.max(0.01, s.marks.signal.k), v = throws(b, w, hw, hh, s.marks.roofSignal, z, s), m = 0.45 * w;
        lamps.push({ to: crisp(z) > 0.5 ? 'after' : 'before', go: (to) => add(to, 'cone', v, s, (Math.min(b.x - b.hw, b.fromX) - m) * k, (Math.min(b.y - b.hh, b.fromY) - m) * k, (Math.max(b.x + b.hw, b.fromX) + m) * k, (Math.max(b.y + b.hh, b.fromY) + m) * k) });
      }
      const go = (when: 'before' | 'after') => (to: T): void => { for (const l of lamps) if (l.to === when) l.go(to); };
      return { before: go('before'), after: go('after') };
    },
  };
}
