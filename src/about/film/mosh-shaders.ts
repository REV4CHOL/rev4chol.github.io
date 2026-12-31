/** THE BREAK-THROUGH IN GLSL (mosh-plan.ts says what and when, mosh-draw.ts draws it): the feedback that drags the old picture, what lies under the splats, and the splats. */
import { FADE, LANDS, LAST_LOOK, LENS, LIFTS, TEARS } from './mosh-plan';

const f = (n: number): string => n.toFixed(4);

export const FULL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.), 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uIs, uTo, uBlocks, uCells, uSnap, uMade; uniform vec2 uSize, uMid; uniform float uBlock, uDot, uT, uTear;
float dice(vec2 p, float s) { p = fract(p * vec2(.1031, .1130) + s * .0173); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }`;

/** THE TEARING: whole rows slip to a side, on a video's own clock of 24 steps a second; how far (px) at a height of the picture, and how far red and blue part there.
 *  The splats that still lie in the picture slip with it. */
const SLIPS = `
vec2 slips(float y) {
  float left = 1. - smoothstep(.5, ${f(TEARS)}, uT); if (left <= 0. || uTear <= 0.) return vec2(0.);
  float tick = floor(uT * 24.), u = uSize.y / 1080., band = floor(y / (u * 118.) + dice(vec2(tick, 1.), 5.)), row = floor(y / (u * 12.)), k = uTear * left * (.35 + .65 * dice(vec2(floor(tick / 2.), 2.), 9.));
  float a = dice(vec2(band, floor(tick / 3.)), 3.), b = dice(vec2(row, floor(tick / 2.)), 4.), d = 0.;
  if (a > .58) d += (a - .79) * 1.9 * 150.;
  if (b > .82) d += (dice(vec2(row, tick), 6.) - .5) * 210.;
  return vec2(floor(d * k) * u, (a > .58 || b > .82 ? 9. : 2.5) * k * u);
}`;

/** THE NEW PAGE AS SQUARES: a square's colour is the page's own there, its mean drawn towards its lightest part, so that a thin letter still lights its square; and at
 *  first the light of the splat it was made of glows in it, going out in each square and each part of it at its own pace. (Most of the page is black: without it
 *  nobody would see it land.) */
const SQUARE = `
vec3 lightest(vec2 p, float r) { vec2 uv = vec2(p.x, uSize.y - p.y) / uSize, e = r * .7 / uSize; vec3 c = textureLod(uSnap, uv, 1.).rgb; for (int k = 0; k < 4; k++) { vec3 x = textureLod(uSnap, uv + e * (vec2(k & 1, k >> 1) * 2. - 1.), 1.).rgb; if (dot(x, vec3(1.)) > dot(c, vec3(1.))) c = x; } return c; }
vec3 square(vec2 m, float c, float age) {
  vec2 uv = vec2(m.x, uSize.y - m.y) / uSize, q = c * .25 / uSize; float lod = max(0., log2(c * float(textureSize(uTo, 0).x) / uSize.x) - 1.); vec3 s = vec3(0.), top = vec3(0.);
  for (int i = 0; i < 4; i++) { vec3 x = textureLod(uTo, uv + q * (vec2(i & 1, i >> 1) * 2. - 1.), lod).rgb; s += x * .25; if (dot(x, vec3(.3, .55, .15)) > dot(top, vec3(.3, .55, .15))) top = x; }
  vec3 page = mix(s, top, .55 * smoothstep(1., 6., c / uDot + .5)); ivec2 k = ivec2(m / (uDot * 8.)); float life = .30 + .42 * dice(vec2(k), 21.), own = c > uDot * 6. ? 1. : .35 + 1.1 * dice(floor(m / c), 23.), glow = own * (1. - smoothstep(.04, life, age));
  if (glow <= 0.) return page;
  vec4 of = texelFetch(uMade, clamp(k, ivec2(0), textureSize(uMade, 0) - 1), 0); return page + (1. - page) * min(vec3(1.), lightest(of.xy, of.z) * glow);
}`;

/** the old picture as it was grabbed, stretched over the glass */
export const TAKE = `${HEAD}
out vec4 o; void main() { o = vec4(texture(uTo, gl_FragCoord.xy / uSize).rgb, 1.); }`;

/** one step of the drag: every block takes what stood where its movement comes from */
export const STEP = `${HEAD}
uniform float uGone, uGo; out vec4 o;
void main() {
  vec4 b = texelFetch(uBlocks, ivec2(gl_FragCoord.x / uBlock, (uSize.y - gl_FragCoord.y) / uBlock), 0);
  vec2 d = floor(b.xy * uGo + .5) - floor(b.xy * uGone + .5);
  o = vec4(texelFetch(uIs, ivec2(clamp(floor(gl_FragCoord.xy) - vec2(d.x, -d.y), vec2(0.), uSize - 1.)), 0).rgb, 1.);
}`;

/** WHAT LIES UNDER THE SPLATS, whole at every moment: the page at rest (clear: it shows by itself), its squares, or the old picture, that goes dark where its splats have left */
export const GROUND = `${HEAD}${SLIPS}${SQUARE}
out vec4 o;
vec3 old(vec2 p) { return texelFetch(uIs, ivec2(clamp(vec2(p.x, uSize.y - p.y), vec2(0.), uSize - 1.)), 0).rgb; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec4 t = texelFetch(uCells, ivec2(p / uDot), 0);
  if (uT >= t.w + ${f(LAST_LOOK)}) { o = vec4(0.); return; }
  if (uT >= t.x) { float c = uDot * (uT < t.y ? 8. : uT < t.z ? 4. : uT < t.w ? 2. : 1.); o = vec4(square((floor(p / c) + .5) * c, c, uT - t.x), 1.); return; }
  vec2 s = slips(p.y); p.x -= s.x;
  vec4 b = texelFetch(uBlocks, clamp(ivec2(p / uBlock), ivec2(0), textureSize(uBlocks, 0) - 1), 0);
  vec3 c = s.y == 0. ? old(p) : vec3(old(p + vec2(s.y, 0.)).r, old(p).g, old(p - vec2(s.y, 0.)).b);
  if (b.w > 0.) { vec2 m = (floor(p / uBlock) + .5) * uBlock, q = vec2(uBlock * .25, 0.); c = mix(c, (old(m + q) + old(m - q) + old(m + q.yx) + old(m - q.yx)) * .25, b.w * min(1., uT * 6.)); }
  float gone = smoothstep(b.z + .02, b.z + .34, uT);
  o = vec4(mix(c, c * .10 + vec3(.012, .009, .030), gone), 1.);
}`;

/** THE SPLATS: a soft ellipse each, worked out from three texels of the plan. Its way is one of turning about the hole's middle while it dives and comes out; the
 *  spread it has by itself and the way it goes while the picture is taken are added as such spreads are (a sum of two covariances), and the ellipse is that sum's own
 *  two axes. At the end of its way it is a square of the page's grid, exactly. */
export const SPLATV = `${HEAD}${SLIPS}${SQUARE}
uniform sampler2D uPlan; uniform float uStretch, uPixels;
layout(location = 0) in uint aId; out vec2 vQ; out vec4 vC; flat out float vHard;
float bump(float u, float a, float b) { float s = sin(3.14159265 * clamp((u - a) / (b - a), 0., 1.)); return s * s; }
float ease(float u) { u = clamp(u, 0., 1.); return u * u * u * (u * (u * 6. - 15.) + 10.); }
vec4 A, B, C;
vec3 way(float u) {
  vec2 a = A.xy - uMid, b = A.zw - uMid; float e = ease(u), w = atan(a.y, a.x) + C.x * e, r = mix(length(a), length(b), e), z = C.z * bump(u, .42, 1.) - C.y * bump(u, 0., .72);
  float s = ${f(LENS)} / (${f(LENS)} - z); return vec3(uMid + r * s * vec2(cos(w), sin(w)), s);
}
void main() {
  int i = int(aId) * 3, W = textureSize(uPlan, 0).x; A = texelFetch(uPlan, ivec2(i % W, i / W), 0); B = texelFetch(uPlan, ivec2((i + 1) % W, i / W), 0); C = texelFetch(uPlan, ivec2((i + 2) % W, i / W), 0);
  float u = (uT - B.x) / (B.y - B.x), up = fract(C.w * 13.7) < uPixels ? smoothstep(.02, .16, u) : 0., lands = max(up, smoothstep(.70, .86, u)), sharp = max(up, smoothstep(.82, .97, u)), v = clamp(u, .015, .985);
  vec3 p = way(clamp(u, 0., 1.)); p.x += slips(p.y).x * (1. - smoothstep(0., .2, u));
  // (its own shape: longer than wide, at any slant)
  float own = 6.2831853 * fract(C.w * 7.31), R = B.z * p.z, thin = mix(.55, .95, fract(C.w * 3.7)); vec2 l = vec2(cos(own), sin(own)) * R / thin, n = vec2(-sin(own), cos(own)) * R * thin;
  // (and what its way adds in a 48th of a second)
  vec2 m = (way(v + .012).xy - way(v - .012).xy) / (.024 * (B.y - B.x)) * uStretch * .5 / 48. * (1. - lands); float far = length(m), cap = uSize.y * .13; if (far > cap) m *= cap / far;
  mat2 S = mat2(l.x * l.x + n.x * n.x + m.x * m.x, l.x * l.y + n.x * n.y + m.x * m.y, 0., l.y * l.y + n.y * n.y + m.y * m.y); float half_ = (S[0][0] + S[1][1]) * .5, d = sqrt(max(0., half_ * half_ - (S[0][0] * S[1][1] - S[0][1] * S[0][1])));
  float big = sqrt(half_ + d), small = sqrt(max(half_ - d, .25)); vec2 along = abs(S[0][1]) > 1e-4 ? normalize(vec2(half_ + d - S[1][1], S[0][1])) : S[0][0] >= S[1][1] ? vec2(1., 0.) : vec2(0., 1.); if (along.x < 0.) along = -along;
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., side = vec2(mix(min(B.z * .62, uDot * 3.) * p.z, B.w, smoothstep(.72, .97, u)), 0.), X = mix(along * big, side, lands), Y = mix(vec2(-along.y, along.x) * small, side.yx, lands), at = p.xy + X * q.x + Y * q.y;
  gl_Position = vec4(at.x / uSize.x * 2. - 1., 1. - at.y / uSize.y * 2., 0., 1.);
  // ---- its colour: the lightest part of its own place in the picture, and on the way the page's where it goes
  vec3 c = lightest(A.xy, B.z); float light = max(c.r, max(c.g, c.b)); c = mix(c, square(A.zw, B.w * 2., B.y - texelFetch(uCells, ivec2(A.zw / uDot), 0).x), smoothstep(.55, 1., u));
  c *= mix(.55, 1., smoothstep(.25, .9, p.z));
  // (dark ones are thin, or the bright ones would drown in them; one close by the lens is a wide soft blur; what has shrunk to nothing far down is let go)
  float thick = mix(mix(.30, .93, smoothstep(.03, .30, light)), .95, smoothstep(.5, .9, u)) * mix(1., .30, smoothstep(1.35, 3., p.z)); thick = mix(thick, 1., smoothstep(.82, .97, u)) * smoothstep(-${f(FADE)}, 0., uT - B.x);
  vC = vec4(c, thick); vQ = q; vHard = sharp;
}`;
export const SPLATF = `#version 300 es
precision highp float; in vec2 vQ; in vec4 vC; flat in float vHard; out vec4 o;
void main() { float d = dot(vQ, vQ), a = vC.a * mix(max(0., (exp(-d * 2.6) - .0743) / .9257) * step(d, 1.), 1., vHard); o = vec4(vC.rgb * a, a); }`;
/** (told apart for the tests: the first splat may leave only after the first picture has been seen whole, and nothing lands before its time) */
export const WHEN = { lifts: LIFTS[0], lands: LANDS } as const;
