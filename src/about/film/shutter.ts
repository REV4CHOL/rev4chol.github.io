/** THE SHUTTER (owner, 2026-12-31: "ALso include motion blur in our camera movements for all scenes"): what moves on the glass because the CAMERA goes from one place to another is
 *  drawn as long as a film camera's shutter stands open. Nothing else is: the train that rides for ever, the hand's sway, the clouds and he are as sharp as they are, and while the
 *  camera stands none of it is worked out.
 *   - BY TIME, NOT BY PICTURE: as long on a machine of 30 pictures a second as on one of 120.
 *   - BY HOW FAR EACH THING IS: what is near streams past, what is far hardly moves, the sky only as the lens turns.
 *   - OVER THEIR EDGES: a wall that streams past streams over what stands behind it (the fastest thing near each px is found first, in tiles). */
import type { V3 } from './story';

/** how long it stands open, s: a whole picture of a film, twice the usual (their pick of three, "B: Strong": the camera's ways are slow, and at 1/48 most of them showed nothing) */
export const OPEN = 1 / 24;
/** the longest it ever draws a thing, of the picture's width; and what is under this many px is not worth a look */
export const LONGEST = 0.07, LEAST = 0.6;

/** Where the camera is, by the place alone: in the space that rides with the train, without the hand's sway. */
export interface Stand { eye: V3 | readonly number[]; yaw: number; pitch: number; hold: number; lean: number; focal: number; t: number }
const turn = (from: number, to: number): number => ((((to - from + 180) % 360) + 360) % 360) - 180;
/** Where it was when the shutter opened, if it goes on as it did since the last picture; null while it stands, at a cut, and when too long ago to say. */
export function opened(now: Stand, last: Stand | null, open = OPEN): Stand | null {
  const dt = last ? now.t - last.t : 0;
  if (!last || !(dt > 0.002) || dt > 0.12) return null;
  const far = Math.hypot(now.eye[0] - last.eye[0], now.eye[1] - last.eye[1], now.eye[2] - last.eye[2]), yaw = turn(now.yaw, last.yaw), pitch = last.pitch - now.pitch;
  // (so far in one picture is a cut)
  if (far / dt > 1500 || Math.abs(yaw) / dt > 720) return null;
  if (far < 1e-4 && Math.abs(yaw) < 1e-4 && Math.abs(pitch) < 1e-4 && Math.abs(last.focal / now.focal - 1) < 1e-6 && last.hold === now.hold) return null;
  const k = open / dt;
  return { eye: now.eye.map((v, i) => v + (last.eye[i] - v) * k), yaw: now.yaw + yaw * k, pitch: now.pitch + pitch * k, hold: now.hold + (last.hold - now.hold) * k, lean: now.lean + (last.lean - now.lean) * k, focal: now.focal * Math.pow(last.focal / now.focal, k), t: now.t - open };
}

const HEAD = `#version 300 es
precision highp float; precision highp int;
in vec2 vQ; out vec4 oC; uniform sampler2D uA, uDepth, uCloud, uCloudZ, uMost; uniform vec2 uNF, uLens, uWas, uSize; uniform mat3 uTurn; uniform vec3 uGone; uniform float uLongest; uniform int uN;
/** how near: 1 / how far, 0 for the sky */
float near_(vec2 q) { float z = textureLod(uDepth, q, 0.0).x, n = z >= 1.0 ? 0.0 : (uNF.y - z * (uNF.y - uNF.x)) / (uNF.x * uNF.y); if (textureLod(uCloud, q, 0.0).a > 0.45) n = max(n, 1.0 / max(1.0, textureLod(uCloudZ, q, 0.0).x * 3000.0)); return n; }
/** how far a thing there has gone while the shutter stood open, px */
vec2 went(vec2 q, float n) { vec2 p = q * 2.0 - 1.0; vec3 w = uTurn * vec3(p * uLens, 1.0) + uGone * n; vec2 v = (p - w.xy / (max(w.z, 0.05) * uWas)) * 0.5 * uSize; float l = length(v); return l > uLongest ? v * uLongest / l : v; }
`;
/** the farthest that anything goes in reach of each 32 px; and how unlike each other (px) the things there go */
export const FASTF = `${HEAD}void main() { vec2 best = vec2(0.0); float most = 0.0, apart = 0.0; vec2 mid = gl_FragCoord.xy * 32.0, here = clamp(mid / uSize, 0.0, 1.0), one = went(here, near_(here)); for (int y = 0; y < 7; y++) for (int x = 0; x < 7; x++) { vec2 q = clamp((mid + (vec2(x, y) - 3.0) * 13.0) / uSize, 0.0, 1.0), v = went(q, near_(q)); float l = dot(v, v); apart = max(apart, distance(v, one)); if (l > most) { most = l; best = v; } } oC = vec4(best, apart, 1.0); }`;
/** half of the looks go the way of the px itself, half the way of the fastest thing near it: what streams past streams over its own edges, and what stands stays whole */
export const SWEEPF = `${HEAD}float bayer(vec2 p) { ivec2 q = ivec2(p) & 3; int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(m[q.y * 4 + q.x]) + 0.5) / 16.0; }
void main() { vec3 me = textureLod(uA, vQ, 0.0).rgb; vec3 all = textureLod(uMost, gl_FragCoord.xy / (32.0 * vec2(textureSize(uMost, 0))), 0.0).xyz; vec2 px = 1.0 / uSize, big = all.xy; float bigL = length(big); if (bigL < ${LEAST}) { oC = vec4(me, 1.0); return; }
  float n = near_(vQ); vec2 own = went(vQ, n); float ownL = length(own), many = ceil(clamp(bigL * 0.4, 4.0, float(uN))); int N = int(many); vec3 s = me * (1.0 / many); float w = 1.0 / many, j = bayer(gl_FragCoord.xy) - 0.5;
  // (where all there goes alike no thing can lie over another: the plain way, a fourth of the work)
  if (all.z < max(1.5, 0.12 * bigL)) { s = vec3(0.0); for (int i = 0; i < N; i++) s += textureLod(uA, clamp(vQ + own * ((float(i) + 0.5 + j) / many - 0.5) * px, 0.0, 1.0), 0.0).rgb; oC = vec4(s / many, 1.0); return; }
  // (the looks along the fastest thing's way count only for what is really that fast, or for what is seen past me)
  for (int i = 0; i < N; i++) { bool mine = (i & 1) == 1 && ownL > ${LEAST}; float t = (float(i) + 0.5 + j) / many - 0.5; vec2 at = vQ + (mine ? own : big) * t * px; if (at.x < 0.0 || at.y < 0.0 || at.x > 1.0 || at.y > 1.0) continue;
    float o = near_(at), d = abs(t) * (mine ? ownL : bigL), l = length(went(at, o)), before = clamp((o - n) / max(0.04 * max(o, n), 1e-6) + 0.5, 0.0, 1.0), k = before * clamp(l * 0.5 - d + 1.0, 0.0, 1.0) + (1.0 - before) * clamp(ownL * 0.5 - d + 1.0, 0.0, 1.0);
    s += textureLod(uA, at, 0.0).rgb * k; w += k; }
  oC = vec4(s / w, 1.0); }`;
