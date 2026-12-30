/** THE FACTS' PAINTING, in GLSL: solid letters among the solid things (so the ink, the hole's burning edge and the lens act on them), and their
 *  energy as light, laid on after the lens is focused and before the glass glows. Everything is in cells: letters, bolts, rings and sparks. Nothing
 *  in it blinks: what is noise crawls. */
import { MOST_LINES } from './facts-ride';
import { HEAD } from './shaders';

/** a letter's four texels (facts-ride.ts `bones`): three rows of what moves it, then heat, whether it flies, half its width, its line */
const BONES = `uniform sampler2D uBones; mat4x3 bone(int b) { vec4 x = texelFetch(uBones, ivec2(0, b), 0), y = texelFetch(uBones, ivec2(1, b), 0), z = texelFetch(uBones, ivec2(2, b), 0); return mat4x3(vec3(x.x, y.x, z.x), vec3(x.y, y.y, z.y), vec3(x.z, y.z, z.z), vec3(x.w, y.w, z.w)); }`;
const HASH = `float h1(float n) { return fract(sin(n * 91.345 + 7.13) * 47453.55); } float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n1(float x, float s) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i + s * 37.0), h1(i + 1.0 + s * 37.0), f); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`;
/** what a cell is made of, in light */
const STUFF = `vec3 stuff(int m) { return m == 1 ? lin(vec3(1.0, 0.18, 0.388)) * 1.15 : m == 2 ? lin(vec3(0.784, 1.0, 0.0)) * 0.95 : lin(vec3(0.93, 0.93, 0.90)); }`;
const SAYS = `layout(location=0) out vec4 oC; layout(location=1) out vec4 oB; void says(int body, int how) { oB = vec4(float(body & 255), float((body >> 8) & 255), float(how), 255.0) / 255.0; }`;
/** their bodies begin here (shaders.ts INKF keeps the shade off them, and those at rest sharp whatever the lens looks at: they say 8, in flight 2) */
export const BODY = 60000;

// ---------------------------------------------------------------- the letters
/** a corner: cells about its letter's middle, how deep; its sides run `uDeep` cells back along its own axis */
export const LETTERV = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aN; layout(location=2) in vec2 aT; layout(location=3) in float aI;
uniform mat4 uVP, uL; uniform float uDeep; ${BONES}
out vec3 vN; out vec2 vT; out float vZ; out float vY; flat out int vI; flat out vec2 vHot;
void main() { int b = int(aI + 0.5); mat4x3 M = bone(b); vec3 deep = M[2] * uDeep, l = M * vec4(aP.xy, 0.0, 1.0) + deep * aP.z;
  vec3 along = M[0] * -aN.y + M[1] * aN.x, n = dot(aN, aN) > 0.0 ? cross(normalize(along), normalize(deep)) : -normalize(M[2]); if (dot(aN, aN) > 0.0 && dot(n, M[0] * aN.x + M[1] * aN.y) < 0.0) n = -n;
  vN = n; vT = aT; vZ = aP.z; vY = aP.y; vI = b; vHot = texelFetch(uBones, ivec2(3, b), 0).xy; gl_Position = uVP * (uL * vec4(l, 1.0)); }`;
export const LETTERF = `${HEAD}${HASH}${STUFF}${SAYS}
in vec3 vN; in vec2 vT; in float vZ; in float vY; flat in int vI; flat in vec2 vHot; uniform sampler2D uSheet; uniform float uT, uCap, uFoot; uniform vec3 uSide[4]; bool none(vec2 p) { return texelFetch(uSheet, ivec2(p), 0).a < 0.5; }
void main() {
  vec4 s = texelFetch(uSheet, ivec2(vT), 0); if (s.a < 0.5) discard; int m = int(s.g * 6.375 + 0.5), e = int(s.r * 6.375 + 0.5); vec2 cell = floor(vT); float heat = vHot.x, up = clamp(vY / uCap + 0.5, 0.0, 1.0); vec3 c;
  // the crawl: a charge runs along the edges, cell by cell
  float run = n2(cell * vec2(0.16, 0.13) + vec2(-uT * 1.7, uT * 0.9) + float(vI) * 3.1), charge = smoothstep(0.66, 0.80, run);
  if (vZ < 0.0005) {
    // (a face cut as the roof's sign is: light on its upper and left edges, shade on the others)
    c = stuff(m) * 1.10; bool hi = none(cell + vec2(0.0, 1.0)) || none(cell - vec2(1.0, 0.0)), lo = none(cell - vec2(0.0, 1.0)) || none(cell + vec2(1.0, 0.0));
    c *= 0.86 + 0.14 * floor(up * 4.0 + bayer(cell)) / 4.0; if (hi) c = c * 1.06 + vec3(0.20, 0.17, 0.30); else if (lo) c *= vec3(0.50, 0.44, 0.82);
    // (their feet stand in the fire)
    float lick = uFoot * smoothstep(0.42, 0.0, up + 0.24 * (n2(vec2(cell.x * 0.33 + uT * 1.6, cell.y * 0.22 - uT * 3.0)) - 0.5)); c = mix(c, vec3(1.05, 0.78, 1.9), floor(lick * 4.0 + bayer(cell)) / 4.0 * 0.85);
    if (e == 1) c = mix(c, vec3(0.62, 0.80, 1.9), charge * 0.8);
    c = mix(c, vec3(1.15, 0.92, 2.1), heat * 0.62);
  } else {
    float z = vZ, k = floor(z * 9.0 + bayer(cell + floor(vec2(z * 40.0, 0.0)))) / 9.0, face = 0.62 + 0.46 * clamp(dot(normalize(vN), normalize(vec3(0.35, 0.80, -0.30))), -1.0, 1.0);
    c = k < 0.12 ? uSide[0] : k < 0.45 ? mix(uSide[0], uSide[1], (k - 0.12) / 0.33) : k < 0.8 ? mix(uSide[1], uSide[2], (k - 0.45) / 0.35) : mix(uSide[2], uSide[3], (k - 0.8) / 0.2); if (m == 1) c = mix(c, vec3(1.0, 0.03, 0.13) * (0.14 + 0.9 * k), 0.75); if (m == 2) c = mix(c, vec3(0.30, 0.72, 0.0) * (0.05 + 0.8 * k), 0.92);
    // (their light comes from the hole behind: hot at the back, dark where the face begins; streaks of it run forward)
    c *= face; if (m != 2) c += vec3(0.42, 0.30, 1.5) * step(0.78, n2(vec2(cell.x * 0.7 + cell.y * 0.9, z * 6.0 + uT * 2.4))) * z * 0.8 + vec3(0.5, 0.7, 1.8) * charge * smoothstep(0.22, 0.0, z); c = mix(c, vec3(0.75, 0.50, 2.0), heat * 0.5);
  }
  oC = vec4(c, 1.0); says(${BODY} + vI, vHot.y > 0.0 ? 2 : 8);
}`;

// ---------------------------------------------------------------- light: what comes after the focus
/** Something solid may stand before it. Where HE stands behind it, light is kept off him (owner, 2026-12-30: "full focus on GOD"): what is some way off
 *  is not seen on him at all, and what is near only so much (`uOnHim`). `quiet`: the small words stand in a stillness of their own, no light passes there. */
const DEEP = `uniform sampler2D uDepth; uniform vec2 uNF; uniform float uSS, uOnHim; uniform vec4 uHush[${MOST_LINES}]; uniform int uLines;
float seen(float d) { float z = texelFetch(uDepth, ivec2(gl_FragCoord.xy * uSS), 0).x; if (z >= 1.0) return 1.0; float there = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)); return there < d - 0.4 ? 0.0 : there < 200.0 ? 1.0 : (1.0 - smoothstep(98.0, 150.0, d)) * uOnHim; }
float quiet() { float k = 1.0; for (int i = 0; i < uLines; i++) { vec2 q = max(abs(gl_FragCoord.xy - uHush[i].xy) - uHush[i].zw, 0.0); k *= smoothstep(0.0, 1.0, length(q) / 9.0); } return k; }`;

/** BOLTS: ribbons between two places, bent towards a third, drawn on the picture's cells. `uA`.w how strong, `uB`.w how wild, `uW` its width in cells and
 *  its colour. A bolt keeps its shape for as long as it lives and only creeps. */
export const BOLTS = 10, SEGS = 26;
export const BOLTV = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uVP, uL; uniform vec4 uA[${BOLTS}], uB[${BOLTS}]; uniform vec3 uC[${BOLTS}]; uniform vec2 uW[${BOLTS}]; uniform vec2 uSize; uniform float uT, uCell, uSeed; ${HASH}
flat out vec4 vS; flat out vec3 vW; out float vD;
vec3 at(int i, float t) { vec3 a = uA[i].xyz, b = uB[i].xyz, d = b - a, r = normalize(cross(d, vec3(0.13, 0.31, 0.94))), u = normalize(cross(r, d)); float l = length(d), w = min(uB[i].w, l * 0.30), s = float(i) * 13.7 + uSeed * 3.1, c = uT * 1.7, env = pow(max(0.0, 4.0 * t * (1.0 - t)), 0.6);
  float x = (n1(t * 4.0 + c, s) - 0.5) + (n1(t * 9.0 - c, s + 5.0) - 0.5) * 0.7 + (n1(t * 22.0 + c, s + 9.0) - 0.5) * 0.42, y = (n1(t * 5.0 - c, s + 21.0) - 0.5) + (n1(t * 13.0 + c, s + 25.0) - 0.5) * 0.5;
  return mix(mix(a, uC[i], t), mix(uC[i], b, t), t) + (r * x + u * y) * w * env; }
void main() { int id = gl_VertexID / 6, i = id / ${SEGS}, s = id % ${SEGS}, k = gl_VertexID % 6; vS = vec4(0.0); vW = vec3(0.0); vD = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (uA[i].w <= 0.0) return;
  vec3 p = at(i, float(s) / float(${SEGS})), q = at(i, float(s + 1) / float(${SEGS})); vec4 P = uVP * (uL * vec4(p, 1.0)), Q = uVP * (uL * vec4(q, 1.0)); if (P.w < 3.0 || Q.w < 3.0) return; vec2 a = (P.xy / P.w * 0.5 + 0.5) * uSize, b = (Q.xy / Q.w * 0.5 + 0.5) * uSize, d = b - a; float l = max(length(d), 0.001), reach = uCell * (uW[i].x * 4.0 + 2.0); d /= l; vec2 n = vec2(-d.y, d.x);
  bool far = k == 1 || k == 2 || k == 4, side = k == 2 || k == 4 || k == 5; vec2 g = (far ? b + d * reach : a - d * reach) + n * (side ? reach : -reach); float w = far ? Q.w : P.w; vS = vec4(a, b); vW = vec3(uW[i], uA[i].w); vD = w; gl_Position = vec4((g / uSize * 2.0 - 1.0), 0.0, 1.0); }`;
export const BOLTF = `${HEAD}${HASH}${DEEP}
flat in vec4 vS; flat in vec3 vW; in float vD; out vec4 oC; uniform float uCell, uT;
void main() { float s = seen(vD) * quiet(); if (s <= 0.0) discard; vec2 p = (floor(gl_FragCoord.xy / uCell) + 0.5) * uCell, d = vS.zw - vS.xy, q = p - vS.xy; float t = dot(q, d) / max(dot(d, d), 1e-4); if (t < 0.0 || t >= 1.0) { t = clamp(t, 0.0, 1.0); if (length(q - d * t) > uCell * 0.75) discard; } float r = length(q - d * t) / uCell, w = vW.x, core = step(r, w * 0.5 + 0.16), glow = exp(-max(0.0, r - w * 0.5) * 1.15);
  int c = int(vW.y + 0.5); vec3 tint = c == 1 ? vec3(0.40, 0.95, 0.05) : c == 2 ? vec3(0.16, 0.42, 1.6) : vec3(0.46, 0.24, 1.5); oC = vec4((core * mix(tint, vec3(1.25, 1.15, 1.7), 0.72) * 1.25 + floor(glow * 5.0 + bayer(floor(gl_FragCoord.xy / uCell))) / 5.0 * tint * 0.42) * vW.z * s, 0.0); }`;

/** SHOCK RINGS, one a landing and one that goes out for ever: a hot front of cells and what it leaves behind it. `uRing`: middle and radius; `uRingK`: how strong, how thick; `uRingX`, `uRingY`: its plane */
export const RINGS = MOST_LINES + 1;
export const RINGV = `#version 300 es
precision highp float; uniform mat4 uVP, uL; uniform vec4 uRing[${RINGS}]; uniform vec2 uRingK[${RINGS}]; uniform vec3 uRingX[${RINGS}], uRingY[${RINGS}]; out vec2 vQ; out float vD; flat out vec3 vR;
void main() { int i = gl_VertexID / 6, k = gl_VertexID % 6; vec2 q = vec2(k == 1 || k == 2 || k == 4 ? 1.0 : -1.0, k == 2 || k == 4 || k == 5 ? 1.0 : -1.0) * 1.12; vR = vec3(uRingK[i], uRing[i].w); vQ = q; vec3 l = uRing[i].xyz + (uRingX[i] * q.x + uRingY[i] * q.y) * uRing[i].w; vec4 p = uVP * (uL * vec4(l, 1.0)); vD = p.w; gl_Position = vR.x <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : p; }`;
export const RINGF = `${HEAD}${HASH}${DEEP}
in vec2 vQ; in float vD; flat in vec3 vR; out vec4 oC; uniform float uT, uFarCut;
void main() { float s = seen(vD) * quiet() * (1.0 - smoothstep(uFarCut * 0.86, uFarCut, vD)); if (s <= 0.0) discard; float n = 1.0 / (0.36 / vR.z); vec2 q = (floor(vQ * n) + 0.5) / n; float r = length(q), a = atan(q.y, q.x), w = vR.y / vR.z, rough = (n1(a * 7.0 + 40.0, 3.0) - 0.5) * w * 0.7, d = (1.0 - r + rough) / w; float front = smoothstep(-0.35, 0.0, d) * exp(-max(0.0, d) * 2.2), tail = step(0.0, d) * exp(-d * 0.8) * 0.16;
  float k = (front + tail) * (0.78 + 0.22 * n1(a * 5.0 + 20.0, 6.0)) * vR.x; k = floor(max(0.0, k - 0.11) * 6.0 + bayer(floor(vQ * n) + 200.0) * 0.8) / 6.0; if (k <= 0.0) discard; oC = vec4(mix(vec3(0.34, 0.20, 1.5), vec3(1.0, 0.92, 1.7), clamp(k * 1.1 - 0.25, 0.0, 1.0)) * k * s, 0.0); }`;

/** SPARKS: square, born on a letter's edge, drawn back to the hole. `uSpark`: how many there are, how hard they are drawn, how far they jump */
export const SPARKV = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform mat4 uVP, uL; uniform vec3 uFrom; uniform vec2 uSize; uniform float uT, uCell, uCap; uniform int uLetters; uniform vec3 uSpark; ${BONES}${HASH} flat out vec3 vC; out float vD;
void main() { int i = gl_VertexID / 6, k = gl_VertexID % 6; float f = float(i), life = 1.3 + 2.2 * h1(f + 0.5), t = uT / life + h1(f + 9.0), round_ = floor(t), g = f + round_ * 131.0; t = fract(t); int b = int(h1(g + 1.0) * float(uLetters)); mat4x3 M = bone(b); float half_ = texelFetch(uBones, ivec2(3, b), 0).z;
  vec3 a = M * vec4((h1(g + 2.0) - 0.5) * 2.0 * half_, (h1(g + 3.0) - 0.5) * uCap * 1.1, 0.0, 1.0), way = uFrom - a, side = vec3(h1(g + 4.0) - 0.5, h1(g + 5.0) - 0.35, h1(g + 6.0) - 0.5); float back = t * t * uSpark.y; vec3 p = a + side * uSpark.z * (1.0 - exp(-t * 3.0)) + way * back, p2 = a + side * uSpark.z * (1.0 - exp(-(t - 0.02) * 3.0)) + way * max(0.0, t - 0.02) * max(0.0, t - 0.02) * uSpark.y;
  vec4 P = uVP * (uL * vec4(p, 1.0)), Q = uVP * (uL * vec4(p2, 1.0)); float on = uSpark.x * smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.55, 1.0, t)) * (0.35 + 0.65 * h1(g + 7.0)) * step(0.0001, dot(M[0], M[0])); if (on <= 0.01 || P.w < 4.0 || Q.w < 4.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 A = (P.xy / P.w * 0.5 + 0.5) * uSize, B = (Q.xy / Q.w * 0.5 + 0.5) * uSize, d = A - B; float l = length(d); d = l > uCell * 1.5 ? d / l : vec2(1.0, 0.0); vec2 n = vec2(-d.y, d.x), mid = l > uCell * 1.5 ? (A + B) * 0.5 : (floor(A / uCell) + 0.5) * uCell; float w = uCell * (h1(g + 8.0) > 0.86 ? 1.0 : 0.5), h = l > uCell * 1.5 ? min(l, uCell * 14.0) * 0.5 : w; vec2 c = vec2(k == 1 || k == 2 || k == 4 ? 1.0 : -1.0, k == 2 || k == 4 || k == 5 ? 1.0 : -1.0);
  float lot = h1(g + 10.0); vC = (lot < 0.16 ? vec3(0.55, 1.0, 0.02) : lot < 0.42 ? vec3(0.22, 0.45, 1.8) : lot < 0.8 ? vec3(0.62, 0.40, 1.7) : vec3(1.2, 1.1, 1.6)) * on; vD = P.w; gl_Position = vec4((mid + d * c.x * h + n * c.y * w) / uSize * 2.0 - 1.0, 0.0, 1.0); }`;
export const SPARKF = `${HEAD}${DEEP} flat in vec3 vC; in float vD; out vec4 oC; void main() { oC = vec4(vC * seen(vD) * quiet(), 0.0); }`;

/** THE DISC'S FIRE, come out to us: a flat ring round the hole, rows of light that run along it. Once all of it (`uArc`.w = 0), and once for each line the
 *  part it stands on, parted by its feet and burning there; `uArc`: a line's radius, half its reach, the middle of that, how much of it is there */
export const FIREV = `#version 300 es
precision highp float; uniform mat4 uVP, uL; uniform vec3 uMid, uE1, uE2; uniform vec4 uSpan; out vec2 vR; out float vD; const int N = 72;
void main() { int s = gl_VertexID / 6, k = gl_VertexID % 6; float t = (float(s) + (k == 1 || k == 2 || k == 4 ? 1.0 : 0.0)) / float(N), a = mix(uSpan.z, uSpan.w, t), r = k == 2 || k == 4 || k == 5 ? uSpan.y : uSpan.x; vR = vec2(a, r); vec4 p = uVP * (uL * vec4(uMid + (uE1 * cos(a) + uE2 * sin(a)) * r, 1.0)); vD = p.w; gl_Position = p; }`;
export const FIREF = `${HEAD}${HASH}${DEEP}
in vec2 vR; in float vD; out vec4 oC; uniform float uT, uFireK; uniform vec4 uSpan, uArc;
void main() { float s = seen(vD + 0.8) * quiet(); if (s <= 0.0) discard; float r = vR.y, a = vR.x, feet = 0.0; bool part = uArc.w > 0.0;
  if (part) { float over = smoothstep(uArc.y + 0.10, uArc.y - 0.02, abs(a - uArc.z)) * uArc.w, d = r - uArc.x; feet = over * exp(-d * d / 9.0); r += over * 2.6 * sign(d) * exp(-abs(d) / 5.0); }
  float row = floor(r / 0.95), len = 0.030 + 0.10 * h1(row), v = 1.1 * pow(44.0 / max(r, 44.0), 0.7), x = a / len + uT * v / len * 0.55 + h1(row + 5.0) * 40.0, n = 0.6 * n1(floor(x * 5.0) / 5.0, row) + 0.4 * n1(floor(x * 11.0) / 11.0, row + 71.0), k;
  if (part) k = feet * (0.25 + smoothstep(0.35, 0.8, n) * 0.85); else { float band = n1(r * 0.17 + 3.0, 2.0) * 0.6 + n1(r * 0.62, 5.0) * 0.4, q = (r - uSpan.x) / (uSpan.y - uSpan.x); k = smoothstep(0.42, 0.95, n * 0.72 + band * 0.42) * smoothstep(0.0, 0.10, q) * pow(max(0.0, 1.0 - q), 0.8) * smoothstep(uSpan.w, uSpan.w - 0.65, a) * smoothstep(uSpan.z, uSpan.z + 0.65, a); }
  k *= uFireK; k = floor(k * 7.0 + bayer(vec2(floor(a * row * 0.95 / 1.5) + 400.0, row)) * 0.8 - 0.1) / 7.0; if (k <= 0.0) discard;
  vec3 c = k < 0.40 ? mix(vec3(0.05, 0.03, 0.62), vec3(0.34, 0.20, 1.30), k / 0.40) : mix(vec3(0.34, 0.20, 1.30), vec3(1.25, 1.08, 1.7), min(1.0, (k - 0.40) / 0.50)); oC = vec4(c * min(k, 1.15) * s, 0.0); }`;

/** THE SMALL WORDS: paper-flat, always sharp, on a dark of their own */
export const LABELV = `#version 300 es
precision highp float; uniform mat4 uVP, uL; uniform vec4 uTile[${MOST_LINES}]; uniform vec3 uAt[${MOST_LINES}], uLx[${MOST_LINES}], uLy[${MOST_LINES}]; uniform vec2 uSheetSize; uniform float uLabelK[${MOST_LINES}]; out vec2 vT; out float vD; flat out float vK;
void main() { int i = gl_VertexID / 6, k = gl_VertexID % 6; vec2 q = vec2(k == 1 || k == 2 || k == 4 ? 1.0 : 0.0, k == 2 || k == 4 || k == 5 ? 1.0 : 0.0); vec3 l = uAt[i] + uLx[i] * q.x * uTile[i].z + uLy[i] * q.y * uTile[i].w; vT = vec2(uTile[i].x + q.x * uTile[i].z, uTile[i].y + (1.0 - q.y) * uTile[i].w) / uSheetSize; vK = uLabelK[i]; vec4 p = uVP * (uL * vec4(l, 1.0)); vD = p.w; gl_Position = vK <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : p; }`;
export const LABELF = `${HEAD}${DEEP} in vec2 vT; in float vD; flat in float vK; out vec4 oC; uniform sampler2D uSheet; void main() { float z = texelFetch(uDepth, ivec2(gl_FragCoord.xy * uSS), 0).x; if (z < 1.0 && uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)) < vD - 2.4) discard; vec4 t = texture(uSheet, vT); float white = clamp((t.r - 0.12) / 0.80, 0.0, 1.0); oC = vec4(vec3(0.62, 1.0, 0.0) * 1.05 * white * vK, t.a * vK); }`;
