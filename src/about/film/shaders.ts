/** THE FILM'S PAINTING, in GLSL. The solid things are drawn once, twice as fine as the picture where the machine can; the clouds at half its
 *  size; one pass inks them and puts sky, solids and clouds together, and says how soft each px is; the lens does the rest. The light is
 *  WORK's own (overseer/light.ts): the black hole is the one light, what stands high takes its colour, the streets stay dark. */
import { CORE, FADES, SPEED, SWELL } from './rig';

/** Every program begins with it. */
export const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
vec3 lin(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }
float bayer(vec2 p) { ivec2 q = ivec2(floor(p)) & 3; int B[16] = int[](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(B[q.y * 4 + q.x]) + 0.5) / 16.0; }
const vec3 LUMA = vec3(0.3, 0.55, 0.15), LAMP = vec3(300.0, 550.0, 130.0);
`;
export const AIR = `
uniform vec3 uHoleDir;
const vec4 FOG = vec4(80.0, 520.0, 0.36, 7.0);
vec3 air(vec3 c, float d, vec3 ray, float k) {
  float f = (1.0 - exp(-max(0.0, d - FOG.x) / FOG.y)) * FOG.z * k, t = max(0.0, dot(ray, uHoleDir));
  vec3 h = mix(vec3(0.002, 0.002, 0.013), vec3(0.15, 0.11, 0.42), clamp(pow(t, FOG.w) + 0.35 * pow(t, FOG.w * 5.0), 0.0, 1.35));
  return mix(mix(c, vec3(dot(c, LUMA)), f * 0.35), h, f);
}`;

export const QUAD = `#version 300 es
out vec2 vQ; void main() { vec2 q = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vQ = q * 0.5 + 0.5; gl_Position = vec4(q, 0.0, 1.0); }`;

// ---------------------------------------------------------------- the solid things
/** `HOUSE`: the building, as baked; its loose pictures turn to the lens. The others: every vertex has a bone. */
export const solidV = (house: boolean): string => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aT; layout(location=3) in vec3 aA; layout(location=4) in uvec2 aB;
uniform mat4 uVP; uniform vec3 uEye, uRight, uUp, uFwd; uniform sampler2D uBones; uniform int uBone0;${house ? ' uniform mat4 uRide;' : ''}
out vec3 vP; out vec3 vN; out vec2 vT; flat out ivec3 vB;${house ? ' flat out ivec4 vOwn;' : ''}
void main() {
${house ? `
  vec3 p = (uRide * vec4(aP, 1.0)).xyz, n = mat3(uRide) * aN.xyz; int type = int(aN.w * 127.0 + 0.5) & 3; float push = 0.0;
  if (type > 0) { if (type == 1) p += uRight * aA.x + uUp * aA.y; else p += normalize(cross(n, p - uEye)) * aA.x; push = aA.z; n = -uFwd; }
  vB = ivec3(int(aB.x), int(aB.y), int(aN.w * 127.0 + 0.5) >> 2);
  // (a face that does not turn says where its picture lies on the sheet: stage.ts, own())
  ivec2 own = ivec2(aA.xy); vOwn = type == 0 && own.x + own.y > 0 ? ivec4(own >> 11, (own >> 11) + (own & 2047) - 1) : ivec4(type == 2 ? -1 : 0, 0, 16383, 16383);` : `
  int b = uBone0 + int(aB.x); vec4 x = texelFetch(uBones, ivec2(0, b), 0), y = texelFetch(uBones, ivec2(1, b), 0), z = texelFetch(uBones, ivec2(2, b), 0), P = vec4(aP, 1.0); float push = 0.0;
  vec3 p = vec3(dot(x, P), dot(y, P), dot(z, P)), n = vec3(dot(x.xyz, aN.xyz), dot(y.xyz, aN.xyz), dot(z.xyz, aN.xyz)); vB = ivec3(0, int(aB.y), 0);`}
  vP = p; vN = n; vT = aT; gl_Position = uVP * vec4(p, 1.0);
  if (push > 0.0) { vec4 g = uVP * vec4(p - normalize(p - uEye) * push, 1.0); gl_Position.z = g.z / g.w * gl_Position.w; }
}`;
/** What a px of a solid says of itself: its body, how the ink takes it (1 the building, 2 a thing, 3 the rails, 4 him, 5 a light, 6 a light of his, 7 of the rails), whole. */
export const SAYS = `
layout(location=0) out vec4 oC; layout(location=1) out vec4 oB;
void says(int body, int how) { oB = vec4(float(body & 255), float((body >> 8) & 255), float(how), 255.0) / 255.0; }`;
const SURFACE = `
in vec3 vP; in vec3 vN; in vec2 vT; flat in ivec3 vB; uniform sampler2D uSheet; uniform vec3 uEye, uFwd, uFoot, uUpW; uniform vec4 uDark; uniform float uWash; uniform vec3 uSun;
/** works/overseer/light.ts, CITYLIGHT.wash */
vec3 washed(vec3 c, float k) { float h = smoothstep(4.0, 58.0, dot(vP - uFoot, uUpW)), l = dot(c, LUMA); return mix(c, l * vec3(1.05, 0.86, 2.3), k * uWash * h) * mix(1.0 - 0.45 * uWash, 1.0 + 0.35 * uWash, h); }
/** a texel, or the mean of a few where many of them share a px */
vec4 texels(bool some) { vec2 w = vec2(length(vec2(dFdx(vT.x), dFdy(vT.x))), length(vec2(dFdx(vT.y), dFdy(vT.y)))); if (!some || max(w.x, w.y) < 1.4) return texelFetch(uSheet, ivec2(vT), 0);
  vec2 o = min(w, 12.0) * 0.25; return 0.25 * (texelFetch(uSheet, ivec2(vT + o), 0) + texelFetch(uSheet, ivec2(vT - o), 0) + texelFetch(uSheet, ivec2(vT + vec2(o.x, -o.y)), 0) + texelFetch(uSheet, ivec2(vT + vec2(-o.x, o.y)), 0)); }`;

export const HOUSEF = `${HEAD}${AIR}${SAYS}${SURFACE}
uniform float uRoom[14], uGlass, uSign, uEyeK, uGlow, uFrom, uHis; uniform vec3 uS0, uS1, uLampC; uniform vec4 uLamp; flat in ivec4 vOwn;
vec4 means() {
  vec2 w = vec2(length(vec2(dFdx(vT.x), dFdy(vT.x))), length(vec2(dFdx(vT.y), dFdy(vT.y)))); if (vOwn.x < 0) return texelFetch(uSheet, ivec2(vT), 0); if (max(w.x, w.y) < uFrom) return texelFetch(uSheet, clamp(ivec2(vT), vOwn.xy, vOwn.zw), 0);
  vec2 o = min(w, 12.0) * 0.25; vec4 sum = vec4(0.0); for (int i = 0; i < 4; i++) { vec4 q = texelFetch(uSheet, clamp(ivec2(vT + o * vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0)), vOwn.xy, vOwn.zw), 0); sum += vec4(q.rgb * q.a, q.a) * 0.25; } return vec4(sum.rgb / max(sum.a, 0.004), sum.a);
}
void main() {
  float dist = dot(vP - uEye, uFwd); vec3 ray = normalize(vP - uEye), N = length(vN) < 0.1 ? vec3(0.0) : normalize(vN);
  // (where a dot is not much larger than a px its edges jump from px to px as the lens sways, and the whole house sparkles: four looks, not one)
  vec4 t = vB.z > 0 ? texture(uSheet, vT / vec2(textureSize(uSheet, 0))) : means(); if (t.a < 0.02 || (uGlass < 0.5 && t.a < 0.3)) discard;
  vec3 c = lin(t.rgb); float lum = dot(c, LUMA), sat = max(c.r, max(c.g, c.b));
  if (vB.x == 0) { // the outside, by the hole's light and its own sign's
    float key = clamp((dot(N, normalize(uSun - vP)) + 0.18) / 1.18, 0.0, 1.0); c *= (vec3(0.30, 0.31, 0.52) * (0.70 + 0.25 * N.y) + vec3(1.10, 0.98, 1.34) * key * key * 2.6) * uDark.z; c = washed(c, 0.8);
    vec3 ab = uS1 - uS0; float h = clamp(dot(vP - uS0, ab) / dot(ab, ab), 0.0, 1.0); vec3 q = uS0 + ab * h - vP; c += (c * 1.6 + 0.012) * vec3(0.62, 1.0, 0.03) * clamp(dot(N, normalize(q)) * 0.7 + 0.3, 0.0, 1.0) * 26.0 / (26.0 + dot(q, q));
  } else c *= vB.x > 1 ? 1.0 + uGlow * smoothstep(0.16, 0.75, sat) : 1.06 + 0.5 * uGlow * smoothstep(0.35, 0.95, sat);
  if (uLamp.w > 0.0) { vec3 to = uLamp.xyz - vP; float f = clamp(dot(N, normalize(to)) * 0.75 + 0.45, 0.0, 1.0) / (1.0 + dot(to, to) / (uLamp.w * uLamp.w)); c += (vec3(dot(c, vec3(0.34, 0.46, 0.20))) * 1.5 + c * 0.7 + 0.004) * uLampC * f; }
  if (vB.y > 5080) { float w = min(c.r, min(c.g, c.b)); c = mix(c, vec3(0.42, 0.36, 0.72) * w, 0.55 * smoothstep(0.15, 0.7, w)) * uEyeK; }
  else if (vB.y > 5009) c *= uRoom[vB.y - 5010];
  else if (vB.x > 0) c *= uSign;
  oC = vec4(air(c, dist, ray, 0.6) * t.a, t.a); says(vB.x == 0 ? 5000 : 5001, uHis > 0.5 ? 6 : 1); // (his eyes are painted here too, and are his)
}`;

const TONES = `uniform sampler2D uPal; vec3 tone(int row, int i) { return texelFetch(uPal, ivec2(i, row), 0).rgb; }
uniform vec2 uFront; uniform float uFrontK, uCut, uGlow; float before(float d) { return mix(uFrontK, 1.0, smoothstep(uFront.x, uFront.y, d)); }`;
export const CITYF = `${HEAD}${AIR}${SAYS}${SURFACE}${TONES}
uniform mat4 uHome;
/** (how much of it: as at the train's first place) */
float comes(vec3 q) { vec3 p = (uHome * vec4(q, 1.0)).xyz; float l = distance(LAMP, p), b = smoothstep(-40.0, 200.0, p.z); l /= 900.0; return 1.82 / (1.0 + 3.0 * l * l) * (1.0 - 0.62 * b * (1.0 - smoothstep(-260.0, 190.0, p.x))); }
void main() {
  float dist = dot(vP - uEye, uFwd); if (dist < uCut) discard; vec4 s = texelFetch(uSheet, ivec2(vT), 0); if (s.g > 0.99) discard;
  vec3 ray = normalize(vP - uEye), N = normalize(vN); int k = int(s.g * 255.0 + 0.5), m = k & 15; bool glow = (k & 16) != 0, edge = (k & 32) != 0; float T = texels(true).r * 1.5 - 0.3, near = comes(vP);
  if (glow) T = clamp(T + dot(N, vec3(-0.14142, 0.2227, 0.01427)), 0.6, 0.97);
  else { T += -0.26 + 0.10 * N.y + 0.9 * (near + (max(near, 0.95) - near) * 0.75) * max(0.0, (dot(N, normalize(uSun - vP)) + 0.18) / 1.18); if (edge) T += 0.06; T = 0.5 + (T - 0.5) * 0.85; if (m == 4) T -= 0.14; if (m == 5 || m == 6) T -= 0.1; }
  vec3 c = !glow && m == 8 && edge ? vec3(0.114, 0.216, 0.431) : lin(tone(m, clamp(int(floor(T * 12.0)), 1, 11))); if (glow) c *= 1.0 + uGlow * 1.4; else c = washed(c, 1.0) * uDark.y;
  c *= before(dist); if (glow) c *= uDark.w; oC = vec4(air(c, dist, ray, 0.7), 1.0); says(vB.y, glow ? 5 : 2);
}`;
/** The rails: his six lamps and his shadow on them, which stands still while they go by. */
export const RAILF = `${HEAD}${AIR}${SAYS}${SURFACE}${TONES}
uniform sampler2D uShadow; uniform vec4 uLamps[6]; uniform vec3 uMid, uAcross, uOut;
void main() {
  float dist = dot(vP - uEye, uFwd); if (dist < uCut) discard; vec4 s = texelFetch(uSheet, ivec2(vT), 0);
  vec3 ray = normalize(vP - uEye), N = normalize(vN); int k = int(s.g * 255.0 + 0.5), m = k & 15; bool glow = (k & 16) != 0, edge = (k & 32) != 0; float T = texels(true).r * 1.5 - 0.3;
  vec3 r = vP - uMid; float a = atan(dot(r, uOut), dot(r, uAcross)) / 6.2831853, sum = 0.0; vec4 v0 = texture(uShadow, vec2(a, 0.25)), v1 = texture(uShadow, vec2(a, 0.75));
  for (int i = 0; i < 6; i++) { vec3 d = vec3(uLamps[i].x, uLamps[i].y + 170.0, 130.0) - vP; float l = max(length(d), 1.0), on = clamp((dot(N, d / l) + 0.26) / 1.26, 0.0, 1.0) * (i < 4 ? v0[i] : v1[i - 4]); l /= 900.0; sum += uLamps[i].z * on * 4.0 / (1.0 + 3.0 * l * l); }
  float E = 0.34 * (0.86 + 0.34 * N.y) + sum * 1.15 / 2.2; T = glow ? clamp(T + 0.16 * (N.y - N.x), 0.60, 0.97) : (T + 0.10) * E * 1.22 + (edge ? 0.05 : 0.0); vec3 dim = vec3(0.455, 0.502, 0.612), c = tone(9 + m, clamp(int(floor(clamp(T, 0.0, 0.999) * 12.0)), 1, 11));
  if (!glow && m == 1 && edge) c = tone(14, clamp(int(E * 0.62 * 6.0), 0, 5)); c = glow ? lin(c) * (1.0 + uGlow * 2.2) : lin(c * dim) * uDark.y;
  c *= before(dist); if (glow) c *= uDark.w; oC = vec4(air(c, dist, ray, 0.7), 1.0); says(vB.y, glow ? 7 : 3);
}`;
/** HIM (rig.ts): every block hangs on its bone; a block of the black mass (`aC.w`) swells about its own middle (`aC`) as a front of energy passes. */
const FRONTS_ = `uniform vec2 uFronts[4]; const vec3 CORE = vec3(${CORE.map((v) => v.toFixed(1)).join(', ')}); const float SPEED = ${SPEED.toFixed(1)}, FADES = ${FADES.toFixed(2)};
/** how much of the energy is at a place so far from the core, and how much of a front's very edge */
vec2 energy(float far) { vec2 e = vec2(0.0); for (int i = 0; i < 4; i++) { float x = uFronts[i].x - far / SPEED; if (uFronts[i].y > 0.0 && x > 0.0) { float q = (x - 0.16) / 0.13; e += uFronts[i].y * vec2(smoothstep(0.0, 0.3, x) * exp(-FADES * max(0.0, x - 0.3)), exp(-q * q)); } } return min(e, vec2(1.2)); }`;
export const GODV = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 aC; layout(location=4) in uvec2 aB;
uniform mat4 uVP; uniform sampler2D uBones; uniform int uBone0; ${FRONTS_}
out vec3 vP; out vec3 vN; out vec2 vT; flat out ivec3 vB; out float vFar;
void main() {
  vec4 P = vec4(aC.xyz + (aP - aC.xyz) * (1.0 + ${SWELL.toFixed(3)} * aC.w * energy(length(aC.xyz - CORE)).x), 1.0);
  int b = uBone0 + int(aB.x); vec4 x = texelFetch(uBones, ivec2(0, b), 0), y = texelFetch(uBones, ivec2(1, b), 0), z = texelFetch(uBones, ivec2(2, b), 0);
  vP = vec3(dot(x, P), dot(y, P), dot(z, P)); vN = vec3(dot(x.xyz, aN.xyz), dot(y.xyz, aN.xyz), dot(z.xyz, aN.xyz)); vB = ivec3(0, int(aB.y), int(aC.w)); vT = aT; vFar = length(aP - CORE); gl_Position = uVP * vec4(vP, 1.0);
}`;
/** His light and the shadows of his own blocks were worked out once, texel by texel; lime is what glows by itself. The black mass has the energy's
 *  light too: a front goes over it as a band of violet sparks, the edges and the stars in it burn up behind the band and go out slowly. */
export const GODF = `${HEAD}${AIR}${SAYS}${SURFACE}
in float vFar; uniform float uGlow, uT; ${FRONTS_}
void main() {
  vec3 s = texels(true).rgb, c = lin(s); bool glow = s.g > 0.45 && s.b < s.g * 0.72 && s.r < s.g * 1.02; float dist = dot(vP - uEye, uFwd);
  // (as he is lit on WORK: owner, 2026-12-30, "ensure the lighting on GOD looks like the lighting on GOd in the work section". His sheet holds that very
  // light, and the film's own curve, at the end of finalF, would sink it into the dark: here it is laid the other way round first)
  c = glow ? c * (1.0 + uGlow) : pow(c, vec3(1.0 / 1.34)) * uDark.x;
  if (vB.z == 1) {
    // (dots of it as large as his own; the band is torn, its sparks thin out behind it and run on outwards)
    vec2 q = floor(vT / 2.0), e = energy(vFar + 44.0 * (fract(sin(dot(floor(vT / 9.0), vec2(41.3, 289.1))) * 9173.7) - 0.5)); float l = dot(c, LUMA), n = fract(sin(dot(q + mod(floor(uT * 8.0), 256.0) * vec2(17.0, 31.0), vec2(12.9898, 78.233))) * 43758.5453), d = bayer(q), k = 0.45 + 0.55 * uDark.x;
    float band = step(d, e.y * 0.62), sparks = step(1.0 - 0.30 * e.y - 0.07 * e.x, n);
    // (what the hole lights already takes little of it: a front runs through the dark of him, it does not bleach his back)
    k *= 1.0 - 0.85 * smoothstep(0.04, 0.30, l); c *= 1.0 + e.x * 1.1 * (1.0 - smoothstep(0.05, 0.35, l)); c += k * (vec3(0.085, 0.050, 0.37) * band * (0.35 + 0.65 * e.y) + vec3(0.62, 0.44, 1.35) * sparks * (0.25 + 0.75 * e.y) + vec3(0.030, 0.018, 0.15) * e.x + vec3(0.55, 0.42, 1.2) * smoothstep(0.02, 0.16, l) * (0.55 * e.y + 0.12 * e.x));
  } else if (!glow) {
    // (his lit metal goes down in lavender steps from the top, in dots, as his head's roof does on WORK: the bake has it all at its brightest tone)
    float h = clamp((vP.y - 60.0) / 560.0, 0.0, 1.0) * 7.0, g = (floor(h) + step(bayer(floor(vT / 2.0)), fract(h) * 2.0 - 0.5)) / 7.0;
    c *= mix(vec3(1.0), mix(vec3(0.07, 0.045, 0.42), vec3(0.78, 0.70, 1.10), clamp(g, 0.0, 1.0)), smoothstep(0.30, 0.95, dot(c, LUMA)));
  }
  // (little of the haze lies over him: on WORK his darks are deep)
  oC = vec4(air(c, dist, normalize(vP - uEye), 0.35), 1.0); says(vB.y, glow ? 6 : 4);
}`;

// ---------------------------------------------------------------- how far everything stands, laid down before it is painted
/** WHAT STANDS BEHIND ANOTHER THING IS NEVER PAINTED: the building's whole walls, the city, him and the rails first say only how far they are (a hair
 *  farther than they are, so that the painting itself always goes over it), and the painting then leaves out all that is hidden. The picture is the same. */
export const WALLV = `#version 300 es
layout(location=0) in vec3 aP; uniform mat4 uVP, uRide; void main() { gl_Position = uVP * vec4((uRide * vec4(aP, 1.0)).xyz, 1.0); }`;
export const FARF = `#version 300 es
void main() {}`;
/** the city has holes in its pictures, and both leave out what comes too near the lens */
export const CUTF = (holes: boolean): string => `${HEAD}
in vec3 vP; in vec2 vT; uniform sampler2D uSheet; uniform vec3 uEye, uFwd; uniform float uCut;
void main() { if (dot(vP - uEye, uFwd) < uCut) discard;${holes ? ' if (texelFetch(uSheet, ivec2(vT), 0).g > 0.99) discard;' : ''} }`;

// ---------------------------------------------------------------- the clouds, light alone in eight tones of it (works/overseer/ring.ts)
export const CLOUDV = `#version 300 es
precision highp float;
layout(location=0) in vec3 aAt; layout(location=1) in vec2 aSize; layout(location=2) in vec4 aPic; layout(location=3) in vec4 aLit; layout(location=4) in vec2 aPx;
uniform mat4 uVP; uniform vec3 uRight, uUp; out vec2 vT; out vec3 vP; flat out vec4 vPic, vLit; flat out vec2 vPx;
void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vT = vec2(q.x, 1.0 - q.y) * aPic.zw; vPic = aPic; vLit = aLit; vPx = aPx; vP = aAt + uRight * aSize.x * (q.x - 0.5) + uUp * aSize.y * (q.y - 0.28); gl_Position = uVP * vec4(vP, 1.0); }`;
export const CLOUDF = `${HEAD}${AIR}
in vec2 vT; in vec3 vP; flat in vec4 vPic, vLit; flat in vec2 vPx; out vec4 oC; uniform sampler2D uSheet, uDepth, uPal; uniform vec3 uEye, uFwd; uniform vec2 uNF; uniform float uStep;
void main() {
  float dist = dot(vP - uEye, uFwd), z = texelFetch(uDepth, ivec2(gl_FragCoord.xy * uStep), 0).x, there = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)), keep = z >= 1.0 ? 1.0 : clamp((there - dist) / 9.0, 0.0, 1.0); if (keep <= 0.0) discard;
  // (how many texels a px of it takes grows with its distance: patch by patch, each at its own moment, never the whole cloud at once)
  vec2 patch_ = floor(vT / 12.0) + vPic.xy; float n = clamp(floor(vPx.x + fract(sin(dot(patch_, vec2(12.9898, 78.233))) * 43758.5453)), 1.0, 6.0); vec2 cell = floor(vT / n), size = vec2(textureSize(uSheet, 0)), at = min((cell + 0.5) * n, vPic.zw - 0.5); vec4 c = textureLod(uSheet, (vPic.xy + at) / size, log2(n)); float d = bayer(cell), cover = floor(c.a * 4.0 + 0.5 + (d - 0.5) * 0.4) / 4.0; if (cover <= 0.0) discard;
  vec3 t = c.rgb / max(c.a, 0.004) * vLit.xyz; float all = t.r + t.g + t.b, light = clamp(all * 1.12 / (1.0 + 0.36 * all), 0.0, 1.0); int i = clamp(int(floor(light * 7.0 + 0.5 + (d - 0.5) * 0.8)), 0, 7);
  float hole = floor(clamp((t.g + t.b) / max(all, 0.01) * 1.25, 0.0, 1.0) * 6.0 + d) / 6.0; vec3 col = lin(mix(texelFetch(uPal, ivec2(i, 15), 0).rgb, texelFetch(uPal, ivec2(i, 16), 0).rgb, hole)); float l = dot(col, LUMA); col *= 0.80 * mix(1.0, smoothstep(0.02, 0.62, l) * 1.35, 0.9);
  // (two clouds that pass each other change places patch by patch too)
  gl_FragDepth = clamp((dist + 14.0 * fract(sin(dot(patch_, vec2(39.346, 11.135))) * 43758.5453)) / 3000.0, 0.0, 1.0);
  float a = cover * keep * vPx.y; oC = vec4(air(col, dist, normalize(vP - uEye), 0.75) * a, a);
}`;

// ---------------------------------------------------------------- the sky with the black hole
const NOISE = `float h1(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`;
/** its mist, once, on the six sides of a cube */
export const MISTF = `${HEAD}${NOISE}
in vec2 vQ; out vec4 oC; uniform int uSide;
float no(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h1(i), h1(i + vec3(1, 0, 0)), f.x), mix(h1(i + vec3(0, 1, 0)), h1(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h1(i + vec3(0, 0, 1)), h1(i + vec3(1, 0, 1)), f.x), mix(h1(i + vec3(0, 1, 1)), h1(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * no(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
void main() { vec2 q = vQ * 2.0 - 1.0; vec3 r = normalize(uSide == 0 ? vec3(1.0, -q.y, -q.x) : uSide == 1 ? vec3(-1.0, -q.y, q.x) : uSide == 2 ? vec3(q.x, 1.0, q.y) : uSide == 3 ? vec3(q.x, -1.0, -q.y) : uSide == 4 ? vec3(q.x, -q.y, 1.0) : vec3(-q.x, -q.y, -1.0)); 
  // the river of stars all round the sky, broken by its own dust; and where the great clouds lie, one rose, one teal
  vec3 pole = normalize(vec3(0.34, 0.80, -0.50)); float off = dot(r, pole) + 0.16 * (fbm(r * 2.3 + 20.0) - 0.5), river = exp(-off * off * 34.0) * (0.30 + 1.1 * fbm(r * 5.0 + 31.0)) * mix(0.34, 1.0, smoothstep(0.26, 0.66, fbm(r * 9.0 + 2.0) + 2.4 * abs(off)));
  oC = vec4(fbm(r * 3.1 + 4.0), fbm(r * 7.0 + 11.0), clamp(river, 0.0, 1.0), clamp(fbm(r * 4.3 + 47.0) * 1.5 - 0.32, 0.0, 1.0)); }`;
/** THE HOLE'S LIGHT SPREAD OUT (owner, 2026-12-31: "Give it some diffusion ethereal blur too for black hole lighting"): once, small, from its own picture: r close round it, g far out. It covers twice
 *  the picture's width and height, the picture in its middle. */
export const HALOF = `${HEAD}in vec2 vQ; out vec4 oC; uniform sampler2D uHole; void main() { vec2 at = vQ * 2.0 - 0.5, size = vec2(textureSize(uHole, 0)), one = vec2(1.0, size.x / size.y), s = vec2(0.0), w = vec2(0.0);
  for (int y = -20; y <= 20; y++) for (int x = -20; x <= 20; x++) { vec2 o = vec2(x, y) * 0.019, q = at + o * one; float l = dot(o, o); vec2 k = exp(-l / vec2(0.0042, 0.034)); w += k; if (q.x <= 0.0 || q.y <= 0.0 || q.x >= 1.0 || q.y >= 1.0) continue; vec3 h = texelFetch(uHole, ivec2(q * size), 0).rgb; s += k * (h.r + 0.3 * h.g); }
  vec2 e = smoothstep(vec2(0.0), vec2(0.16), min(vQ, 1.0 - vQ)); oC = vec4(s / w * e.x * e.y, 0.0, 1.0); }`;
/** THE DISC, one px a cell of it: many px of the screen share a cell, and it turns ten times a second, so it is worked out apart and kept. `uDiscAt` is the
 *  first cell of the part that can be seen. */
export const DISCF = `${HEAD}
out vec4 oC; uniform sampler2D uHole, uTurnT, uCells; uniform vec2 uDiscAt; uniform float uCell, uTurned, uFine;
float swirl(float o, float w, int n, float rows, float cols) { float a = o * rows, b = fract(w) * cols; vec2 f = vec2(fract(a), fract(b)); f = f * f * (3.0 - 2.0 * f); int i = int(a), j = int(b) % int(cols), k = (j + 1) % int(cols); return mix(mix(texelFetch(uCells, ivec2(j, i), 0)[n], texelFetch(uCells, ivec2(k, i), 0)[n], f.y), mix(texelFetch(uCells, ivec2(j, i + 1), 0)[n], texelFetch(uCells, ivec2(k, i + 1), 0)[n], f.y), f.x); }
/** how light the hole is at a texel, its streaks gone round so far, and what it hides */
vec2 holeAt(ivec2 p) { vec3 h = texelFetch(uHole, p, 0).rgb; float g = h.g * 2.0, v = h.r; if (g > 0.004) { ivec3 q = ivec3(texelFetch(uTurnT, p, 0).rgb * 255.0 + 0.5); float o = float(q.x * 16 + (q.z >> 4)) / 4096.0, w = float(q.y * 16 + (q.z & 15)) / 4096.0 - uTurned; float t = 0.42 * swirl(o, w, 0, 26.0, 7.0) + 0.33 * swirl(o, w, 1, 60.0, 11.0) + 0.25 * swirl(o, w, 2, 120.0, 17.0); v += g * pow(max(t - 0.22, 0.0), 1.35); } return vec2(v, h.b); }
void main() { vec2 at = floor(gl_FragCoord.xy) + uDiscAt, h = vec2(0.0); ivec2 top = textureSize(uHole, 0) - 1;
  if (uFine > 0.5) { for (int i = 0; i < 4; i++) h += 0.25 * holeAt(clamp(ivec2((at + (vec2(i & 1, i >> 1) + 0.5) * 0.5) * uCell), ivec2(0), top)); } else h = holeAt(clamp(ivec2((at + 0.5) * uCell), ivec2(0), top));
  oC = vec4(h, 0.0, 1.0); }`;
export const SKYF = `${HEAD}${NOISE}
in vec2 vQ; out vec4 oC; uniform highp samplerCube uMist; uniform sampler2D uHole, uDisc; uniform vec2 uDiscAt; uniform vec3 uFwd, uRight, uUp, uHoleDir, uHoleX, uHoleY, uTone[10]; uniform sampler2D uDepth; uniform int uSS; uniform vec2 uLens; uniform float uAt[10], uHoleK, uCell, uNight; uniform sampler2D uHalo; uniform vec3 uCloudA, uCloudB; uniform vec4 uFar[5], uWorldAt;
/** nothing of the sky is to be seen here, nor so near that the beams would ask for it */
bool hidden() { ivec2 at = ivec2(gl_FragCoord.xy) * uSS, S = textureSize(uDepth, 0) - 1; int far = 4 * uSS;
  for (int i = 0; i < uSS * uSS; i++) if (texelFetch(uDepth, min(at + ivec2(i % uSS, i / uSS), S), 0).x >= 1.0) return false;
  for (int i = 0; i < 4; i++) if (texelFetch(uDepth, clamp(at + (ivec2(i & 1, i >> 1) * 2 - 1) * far, ivec2(0), S), 0).x >= 1.0) return false;
  return true; }
void main() {
  if (hidden()) { oC = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec2 q = (vQ * 2.0 - 1.0) * uLens; vec3 r = normalize(uFwd + uRight * q.x + uUp * q.y); float toH = max(0.0, dot(r, uHoleDir)); vec3 c = mix(vec3(0.0016, 0.0016, 0.0052), vec3(0.006, 0.005, 0.026), smoothstep(-0.5, 0.5, r.y));
  vec4 m4 = texture(uMist, r); vec2 m = m4.rg; float day = 1.0 - uNight * (1.0 - smoothstep(-0.1, 0.85, dot(r, uHoleDir))); c *= day; c += day * pow(clamp(m.x * 1.7 - 0.52, 0.0, 1.0), 2.0) * vec3(0.05, 0.036, 0.26) + pow(clamp(m.y * 1.6 - 0.62, 0.0, 1.0), 2.0) * vec3(0.16, 0.05, 0.34) * smoothstep(0.35, 0.95, toH); c += pow(toH, 9.0) * vec3(0.06, 0.045, 0.24) + pow(toH, 40.0) * vec3(0.10, 0.08, 0.30);
  // THE UNIVERSE ROUND HIM (owner, 2026-12-30: "the entire universe surrounding us"): behind his back, where the hole does not outshine it
  float away = 1.0 - 0.75 * smoothstep(0.1, 0.8, toH), river = floor(m4.b * 6.0 + bayer(gl_FragCoord.xy / max(1.0, uCell * 0.0 + 2.0))) / 6.0;
  c += away * mix(1.0, day, 0.6) * (river * river * vec3(0.30, 0.26, 0.62) + river * vec3(0.020, 0.018, 0.062));
  for (int i = 0; i < 2; i++) { vec3 at = i == 0 ? uCloudA : uCloudB; float n = smoothstep(0.55, 0.98, dot(r, at) + 0.16 * (m.x - 0.5)), k = floor(n * m4.a * 7.0 + bayer(gl_FragCoord.xy * 0.5)) / 7.0; c += away * k * (i == 0 ? vec3(0.34, 0.050, 0.20) : vec3(0.036, 0.20, 0.28)) * (0.10 + 2.2 * m.y * m.y + 0.9 * smoothstep(0.62, 0.86, m4.a)); }
  vec3 haze = c;
  for (int i = 0; i < 5; i++) { vec4 q4 = uFar[i]; float d3 = dot(r, q4.xyz); if (d3 < 0.985) continue; vec3 a = normalize(cross(q4.xyz, vec3(0.31, 0.9, 0.2 + float(i) * 0.37))), b2 = cross(q4.xyz, a), p3 = r / d3 - q4.xyz; vec2 u = vec2(dot(p3, a), dot(p3, b2) * (2.0 + 0.5 * float(i % 3))) / q4.w; u = floor(u * 34.0 + 0.5) / 34.0; float l = length(u); if (l > 1.0) continue;
    float arm = 0.5 + 0.5 * cos(2.0 * atan(u.y, u.x) - 9.0 * log(l + 0.06) + float(i)), v = pow(1.0 - l, 1.7) * (0.25 + 0.75 * arm) + exp(-l * l * 70.0); c += floor(v * 8.0 + bayer(floor(u * 34.0))) / 8.0 * mix(i % 2 == 0 ? vec3(0.34, 0.30, 0.95) : vec3(0.80, 0.36, 0.62), vec3(1.0, 0.92, 0.86), exp(-l * l * 40.0)) * 0.75; }
  { float d3 = dot(r, uWorldAt.xyz); if (d3 > 0.97) { vec3 a = normalize(cross(uWorldAt.xyz, vec3(0.25, 0.96, 0.1))), b2 = cross(a, uWorldAt.xyz), p3 = r / d3 - uWorldAt.xyz; vec2 u = floor(vec2(dot(p3, a), dot(p3, b2)) / uWorldAt.w * 40.0 + 0.5) / 40.0; float l = length(u); vec2 ring = vec2(u.x * 0.94 + u.y * 0.34, (u.y * 0.94 - u.x * 0.34) * 4.4); float o = length(ring); bool front = ring.y < 0.0;
    if (l < 1.0) { vec3 nn = vec3(u, sqrt(1.0 - l * l)); float lit = clamp(dot(nn, normalize(vec3(-0.72, 0.22, 0.42))), 0.0, 1.0), band = 0.75 + 0.25 * sin(u.y * 19.0 + 1.5 * sin(u.x * 3.0)); c = mix(vec3(0.004, 0.004, 0.014), vec3(0.20, 0.42, 0.52) * band, floor(lit * 6.0 + bayer(floor(u * 40.0))) / 6.0) + vec3(0.10, 0.16, 0.34) * pow(l, 9.0) * lit; }
    if (o > 1.32 && o < 2.25 && (front || l > 1.0)) { float gap = step(0.06, abs(o - 1.82)), k = (0.35 + 0.65 * sin(o * 21.0) * sin(o * 21.0)) * gap; c = mix(c, vec3(0.46, 0.40, 0.72), 0.62 * k); } } }
  vec3 g = r * 190.0, id = floor(g); float s = h1(id + 3.0) + 0.012 * m4.b * away; if (s > 0.9915) { vec3 f = abs(fract(g) - 0.5); c += step(max(f.x, max(f.y, f.z)), 0.22 + 0.2 * h1(id + 9.0)) * (0.25 + 1.4 * pow(h1(id + 5.0), 3.0)) * mix(vec3(0.7, 0.62, 1.0), vec3(0.75, 1.0, 0.92), step(0.8, h1(id + 1.0))); }
  float k = dot(r, uHoleDir); if (k > 0.0) { vec3 p = r / k - uHoleDir; vec2 u = vec2(dot(p, uHoleX) / dot(uHoleX, uHoleX), dot(p, uHoleY) / dot(uHoleY, uHoleY)) + 0.5;
    // (its light spread out round it, as by a veil before the lens: from its own picture, HALOF; in its shadow there is none)
    vec2 z = vec2(u.x - 0.5, (u.y - 0.5) * 0.7539); float shadow = 1.0 - smoothstep(0.180, 0.226, length(z)); vec2 veil = textureLod(uHalo, vec2(u.x, 1.0 - u.y) * 0.5 + 0.25, 0.0).rg; vec3 glow = (veil.x * vec3(0.105, 0.070, 0.44) + veil.y * vec3(0.085, 0.060, 0.40)) * uHoleK * (1.0 - 0.92 * shadow); c += glow; haze += glow;
    if (u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0) {
    vec2 Z = vec2(textureSize(uHole, 0)), at = floor(vec2(u.x, 1.0 - u.y) * Z / uCell), h = texelFetch(uDisc, ivec2(at - uDiscAt), 0).xy;
    // (the side that turns away from us is the dark one: brought up, all its streaks with it; owner, 2026-12-31: "also brighten that black hole's edge from that dark side too")
    float v = h.x, d = bayer(at), t = 0.0; v = mix(v, 0.98 * pow(v, 0.6), smoothstep(0.62, 0.2, u.x) * (1.0 - shadow)); bool own = h.y > 0.3 + 0.5 * (d - 0.5) * smoothstep(0.82, 0.94, u.x); /* (the disc's far end is blunt: it comes apart there, or it stops at a wall) */ for (int i = 0; i < 9; i++) t += clamp((v - uAt[i]) / (uAt[i + 1] - uAt[i]), 0.0, 1.0); t = floor(t + 0.5 + 0.56 * clamp(t - 1.0, 0.0, 1.0) * (d - 0.5));
    vec3 e = lin(uTone[int(clamp(own ? t : max(t, 1.0), 0.0, 9.0))]); e *= (1.0 + 1.5 * smoothstep(0.35, 1.0, v)) * uHoleK;
    // ITS BORDER IS LIGHT THAT DIES AWAY, NEVER AN EDGE (owner, 2026-12-31: "Black hole's border must blend seamlessly into the universe. For example on the left side of black hole, I can literally see a black seam
    // line"): its picture hid the sky as far as its outline, long after its own light had gone. Outside its shadow the disc now lies on the sky as light does, and no star shines through it
    float on = smoothstep(0.0, 0.17, v + 0.05 * (d - 0.5) * step(0.004, v)); vec3 under = mix(c, haze, smoothstep(0.0, 0.45, h.y)), light = under * (1.0 - 0.85 * smoothstep(0.06, 0.42, v)) + e * on;
    c = mix(light, own ? e : light, shadow); } }
  oC = vec4(c, 1.0);
}`;

// ---------------------------------------------------------------- one picture of it all, each px with how soft it is
const DEPTHS = `uniform vec2 uNF; float far_(float z) { return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)); }`;
/** a black line where one body stands before another; an edge with the light behind it burns */
export const INKF = `${HEAD}${DEPTHS}
in vec2 vQ; out vec4 oC; uniform sampler2D uC, uB, uDepth, uSky, uCloud; uniform vec4 uInk; uniform vec3 uFocus; uniform vec2 uHoleAt; uniform float uMaxR, uSkyR, uLensK; uniform int uSS; bool his = false, ours = false; float keep = 1.0; // (how much of the lens's softness: only the building and the city ever have any; he, the rails and the clouds are always sharp)
// (the facts' own dark behind each line, and the light that wavers there as over a fire; only while they stand: facts.ts)
uniform float uAuraOn, uAuraT, uAuraU, uAuraK[6]; uniform int uAuraN; uniform vec4 uAura[6];
vec3 aura(vec2 p) { vec3 o = vec3(0.0, 0.0, 1.0); if (uAuraOn < 0.5) return o; for (int i = 0; i < uAuraN; i++) { vec2 q = abs(p - uAura[i].xy) / max(uAura[i].zw, vec2(1.0)); if (q.x > 1.35 || q.y > 1.8 || uAuraK[i] <= 0.0) continue; float f = exp(-pow(q.x, 5.0) * 0.9 - pow(q.y, 2.6) * 0.9); o.z *= 1.0 - uAuraK[i] * f;
  o.xy += f * uAuraU * vec2(7.0 * sin(p.y / uAuraU * 0.052 + uAuraT * 3.3 + sin(p.x / uAuraU * 0.013)), 4.0 * sin(p.x / uAuraU * 0.031 - uAuraT * 2.6)); } o.xy = floor(o.xy / 3.0 + 0.5) * 3.0; return o; }
float soft(float d) { return min(uMaxR, max(0.0, abs(1.0 / uFocus.x - 1.0 / d) * uFocus.y - uFocus.z)); }
ivec2 S; int body(vec4 b) { return int(b.x * 255.0 + 0.5) + int(b.y * 255.0 + 0.5) * 256 + int(b.z * 255.0 + 0.5) * 65536; }
void look(ivec2 p, out float d, out int b) { p = clamp(p, ivec2(0), S); float z = texelFetch(uDepth, p, 0).x; d = z >= 1.0 ? 1e6 : far_(z); b = z >= 1.0 ? -1 : body(texelFetch(uB, p, 0)); }
/** (whose a px is costs as much to ask as how far it is: it is asked only where the distance leaves the answer open) */
float farAt(ivec2 p) { float z = texelFetch(uDepth, clamp(p, ivec2(0), S), 0).x; return z >= 1.0 ? 1e6 : far_(z); }
bool other(ivec2 p, int b) { return body(texelFetch(uB, clamp(p, ivec2(0), S), 0)) != b; }
bool before(ivec2 p, float d, int b) { return farAt(p) < d && other(p, b); }
// how open it is towards the light: asked a little to either side too, or an edge that runs with the light is lit at each step of its stair and
// reads as a row of dots
float lit(ivec2 p, vec2 to, float d, int b) { ivec2 q = p + ivec2(floor(to + 0.5)); float e = farAt(q), o = e > d + 26.0 ? 1.0 : e > d + uInk.y && other(q, b) ? 0.6 : 0.0;
  if (o > 0.0) for (int i = 0; i < 2; i++) { float s = i == 0 ? 0.42 : -0.42; vec2 t = (to * 0.9 + vec2(-to.y, to.x) * s) * 1.35; q = p + ivec2(floor(t + 0.5)); e = farAt(q); if (e < d + 26.0 && (e < d + uInk.y || !other(q, b))) return 0.0; } return o; }
vec3 one(ivec2 p, out float d) {
  int b; look(p, d, b); if (b < 0) return vec3(0.0); vec3 c = texelFetch(uC, p, 0).rgb; int how = b >> 16; his = how == 4 || how == 6; keep = his || how == 3 || how == 7 ? 0.0 : uLensK;
  // (8: the facts' letters at rest: a thing like any other to the ink, and sharp whatever the lens looks at)
  if (how == 8) { how = 2; keep = 0.0; } ours = how == 2 && (b & 65535) >= 60000; if (ours) keep *= 0.35;
  if (how > 1 && how < 5) { float wide = max(1.0, uInk.x * (how == 4 ? 1.2 : how == 3 ? 0.85 : 1.0)), step_ = (how == 4 ? 2.0 : how == 3 ? mix(0.35, 1.2, smoothstep(200.0, 400.0, d)) : 0.35) * (0.6 + d * 0.004), ink = 0.0, open = 0.0; int w = int(wide + 0.5); vec2 to = normalize(uHoleAt - vec2(p));
    if (before(p + ivec2(w, 0), d - step_, b) || before(p + ivec2(-w, 0), d - step_, b) || before(p + ivec2(0, w), d - step_, b) || before(p + ivec2(0, -w), d - step_, b)) ink = 1.0;
    open = max(lit(p, to * wide * 1.6, d, b), 0.78 * lit(p, vec2(0.0, wide * 1.6), d, b));
    float far = how == 3 ? 1.0 - smoothstep(45.0, 115.0, d) : 1.0; ink *= far; open *= far; c = mix(c, vec3(0.0023) + c * 0.04, ink * uInk.z) + (1.0 - ink) * open * uInk.w * vec3(0.78, 0.68, 1.12);
  } else if (how == 1 && (b & 65535) == 5000) { if (farAt(p + ivec2(normalize(uHoleAt - vec2(p)) * uInk.x * 1.3)) > d + 40.0) c += uInk.w * 0.75 * vec3(0.62, 0.52, 1.0); }
  return c; }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy); S = textureSize(uDepth, 0) - 1; vec3 c = vec3(0.0); float d, w = 0.0, n = 0.0;
  if (uSS == 1) { c = one(at, d); if (d < 1e5) { w = 1.0; n = d; } } else for (int i = 0; i < 4; i++) { c += one(at * 2 + ivec2(i & 1, i >> 1), d) * 0.25; if (d < 1e5) { w += 0.25; n += 0.25 * d; } }
  // (the light wavers behind the facts; where a thing stands there is no sky to take)
  vec3 o = aura(gl_FragCoord.xy), sky = vec3(0.0); if (!ours) c *= o.z; if (w < 1.0) { ivec2 q = clamp(at + ivec2(o.xy), ivec2(0), textureSize(uSky, 0) - 1); if (uAuraOn > 0.5 && texelFetch(uDepth, q * uSS, 0).x < 1.0) q = at; sky = texelFetch(uSky, q, 0).rgb * o.z; }
  c += sky * (1.0 - w); vec4 k = texture(uCloud, vQ); k.rgb *= o.z; float r = w > 0.45 ? soft(n / w) * keep : uSkyR; if (w > 0.45 && n / w < uFocus.x) r = -r;
  c = c * (1.0 - k.a) + k.rgb; oC = vec4(min(c, vec3(24.0)), r * (1.0 - k.a * step(0.2, k.a)));
}`;

// ---------------------------------------------------------------- the lens
/** half the size, the soft of a px beside it: how far a point of it spreads; before the sharp place less than 0 */
export const HALFF = `${HEAD}in vec2 vQ; out vec4 oC; uniform sampler2D uA; void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 2; vec4 s = vec4(0.0); float w = 0.0, r = 0.0; for (int i = 0; i < 4; i++) { vec4 c = texelFetch(uA, min(p + ivec2(i & 1, i >> 1), textureSize(uA, 0) - 1), 0); float k = 1.0 / (1.0 + max(c.r, max(c.g, c.b))); s.rgb += c.rgb * k; w += k; if (abs(c.a) > abs(r)) r = c.a; } oC = vec4(s.rgb / w, r); }`;
/** the softest px in reach of each 16 of them */
export const MOSTF = `${HEAD}out vec4 oC; uniform sampler2D uA; void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 16 - 16, top = textureSize(uA, 0) - 1; float m = 0.0; for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) m = max(m, abs(texelFetch(uA, clamp(p + ivec2(x, y) * 6 + 3, ivec2(0), top), 0).a)); oC = vec4(m); }`;
/** an old anamorphic: the discs of its lights are tall ovals, cut by the barrel towards the picture's edge */
export const BLURF = `${HEAD}in vec2 vQ; out vec4 oC; uniform sampler2D uA; uniform sampler2D uMost; uniform float uCat; uniform int uN;
void main() { vec2 size = vec2(textureSize(uA, 0)), px = 1.0 / size, off = (vQ - 0.5) * vec2(size.x / size.y, 1.0); vec4 me = textureLod(uA, vQ, 0.0); float most = texelFetch(uMost, ivec2(gl_FragCoord.xy) >> 4, 0).x; if (max(most, abs(me.a)) < 0.7) { oC = vec4(me.rgb, abs(me.a)); return; } vec3 s = vec3(0.0); float w = 0.0, over = 0.0, reach = max(0.6, most * 0.5); int many = min(uN, int(12.0 + reach * reach * 2.4)); float n = float(many), spin = bayer(gl_FragCoord.xy) * 6.2831853;
  for (int i = 0; i < many; i++) { float f = sqrt((float(i) + 0.5) / n), a = float(i) * 2.39996323 + spin; vec2 u = f * vec2(cos(a), sin(a)), cut = u + off * uCat; if (dot(cut, cut) > 1.0) continue; vec4 c = textureLod(uA, vQ + vec2(u.x * 0.74, u.y) * reach * px, 0.0); float r = abs(c.a) * 0.5, l = f * reach;
    float k = clamp(r - l + 1.0, 0.0, 1.0) / max(r * r, 0.45); if (c.a >= 0.0 && abs(me.a) < r) k *= clamp(1.0 - (r - abs(me.a)) * 0.6, 0.02, 1.0); k *= 1.0 + 1.6 * smoothstep(0.7, 2.5, max(c.r, max(c.g, c.b))); s += c.rgb * k; w += k; if (c.a < 0.0) over += clamp(r - l + 1.0, 0.0, 1.0) * step(1.0, r); }
  oC = vec4(w > 1e-5 ? s / w : me.rgb, max(abs(me.a), over / n * reach * 2.4)); }`;
/** the grain the turned samples leave, taken out again; and the sharp picture where it is sharp */
export const SETTLEF = `${HEAD}in vec2 vQ; out vec4 oC; uniform sampler2D uA, uB; void main() { vec2 px = 1.0 / vec2(textureSize(uB, 0)); vec4 b = vec4(0.0); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) b += 0.25 * textureLod(uB, vQ + (vec2(x, y) * 2.0 - 1.0) * px, 0.0); vec4 a = texelFetch(uA, ivec2(gl_FragCoord.xy), 0); oC = vec4(mix(a.rgb, b.rgb, smoothstep(0.7, 1.9, max(abs(a.a), b.a))), 1.0); }`;
export const BRIGHTF = `${HEAD}in vec2 vQ; out vec4 oC; uniform sampler2D uA; uniform float uT; void main() { vec2 px = 0.5 / vec2(textureSize(uA, 0)); vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 c = min(textureLod(uA, vQ + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * px * 2.0, 0.0).rgb, vec3(6.0)); s += 0.25 * c * smoothstep(uT, uT + 0.6, max(c.r, max(c.g, c.b))); } oC = vec4(s, 1.0); }`;
export const GAUSSF = `${HEAD}in vec2 vQ; out vec4 oC; uniform sampler2D uA; uniform vec2 uDir; uniform float uR; uniform int uN; void main() { vec4 s = textureLod(uA, vQ, 0.0); float w = 1.0; for (int i = 1; i <= uN; i++) { float x = float(i) * 2.0 - 0.5, k = exp(-0.5 * x * x / (uR * uR)); s += (textureLod(uA, vQ + uDir * x, 0.0) + textureLod(uA, vQ - uDir * x, 0.0)) * k; w += 2.0 * k; } oC = s / w; }`;
/** what of the hole's light is free to stream (rgb), and where something solid stands that it does not wash over (a) */
export const FREEF = `${HEAD}${DEPTHS}in vec2 vQ; out vec4 oC; uniform sampler2D uSky, uCloud, uDepth; void main() { float s = 0.0, h = 0.0; vec2 size = vec2(textureSize(uDepth, 0)), one = 0.25 * vec2(dFdx(vQ.x), dFdy(vQ.y)); for (int i = 0; i < 4; i++) { float z = texelFetch(uDepth, ivec2((vQ + one * (vec2(i & 1, i >> 1) * 2.0 - 1.0)) * size), 0).x; if (z < 1.0) { s += 0.25; if (far_(z) < 640.0) h += 0.25; } } vec3 c = min(textureLod(uSky, vQ, 0.0).rgb, vec3(6.0)); c *= smoothstep(0.30, 0.90, max(c.r, max(c.g, c.b))); oC = vec4(c * (1.0 - s) * (1.0 - textureLod(uCloud, vQ, 0.0).a), h); }`;
/** the beams: whole streams, none inside the disc, drifting and breathing slowly (works/overseer/light.ts). They gather light inside the picture only: past its
 *  edge the edge's own px were read again and again, and one star standing there was drawn right across the screen for a moment */
export const RAYF = `${HEAD}in vec2 vQ; out vec4 oC; uniform sampler2D uA; uniform vec2 uAt; uniform float uAsp, uDisc, uT; uniform int uN;
float h1(float n) { return fract(sin(n * 91.345 + 7.13) * 47453.55); } float ring(float a, float n, float lo, float hi) { float x = a * n, i = floor(x); return smoothstep(lo, hi, mix(h1(mod(i, n) + n), h1(mod(i + 1.0, n) + n), fract(x))); }
void main() { vec3 s = vec3(0.0); float w = 0.0, j = bayer(gl_FragCoord.xy); for (int i = 0; i < uN; i++) { float t = (float(i) + j) / float(uN), k = pow(1.0 - t, 1.3); vec2 q = mix(vQ, uAt, t * 0.96), on = step(abs(q - 0.5), vec2(0.5)); s += textureLod(uA, q, 0.0).rgb * k * on.x * on.y; w += k; } vec2 p = (vQ - uAt) * vec2(uAsp, 1.0); float a = atan(p.y, p.x) / 6.2831853 + 0.5, f = min(length(p), 3.0), g = fract(a + uT * 0.0016), h = fract(a - uT * 0.0011); oC = vec4(s / w * (0.22 + (1.5 + 0.35 * sin(uT * 0.31)) * ring(g, 44.0, 0.30, 0.95) + (1.1 + 0.3 * sin(uT * 0.23 + 2.0)) * ring(h, 120.0, 0.35, 1.0) * ring(g, 26.0, 0.2, 0.8)) * (0.55 + 1.3 * f) * smoothstep(uDisc * 0.98, uDisc * 1.5, f), textureLod(uA, vQ, 0.0).a); }`;
/** dust in the light: a square near the sharp place, a tall oval away from it; the train's own wind takes it back along the ring */
export const DUSTV = `#version 300 es
precision highp float; uniform mat4 uVP; uniform vec3 uEye, uFwd, uDrift, uFocus; uniform vec2 uHoleAt; uniform float uPx, uW, uWarm, uDisc, uAsp; out vec3 vC; flat out float vR;
float h(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
void main() { float i = float(gl_VertexID); vec3 L = vec3(230.0), s = vec3(h(i), h(i + 311.0), h(i + 717.0)), p = (fract(s + (uDrift - uEye) / L) - 0.5) * L; float d = dot(p, uFwd); gl_Position = uVP * vec4(uEye + p, 1.0); if (d < 8.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vC = vec3(0.0); vR = 0.0; return; }
  float c = min(9.0 * uW, max(0.0, abs(1.0 / uFocus.x - 1.0 / d) * uFocus.y - uFocus.z)), z = max(1.6 * uW, (0.055 + 0.10 * h(i + 91.0)) * uPx / d), k = (0.25 + 0.75 * h(i + 57.0)) * 0.6 * min(1.0, 14.0 / pow((z + 2.0 * c) / uW + 1.0, 1.9)) * smoothstep(8.0, 16.0, d) * (1.0 - smoothstep(90.0, 115.0, length(p))); vec2 q = gl_Position.xy / gl_Position.w - uHoleAt; float f = length(q * vec2(uAsp, 1.0)) * 0.5;
  k *= (0.35 + 1.2 * exp(-dot(q, q) * 0.9)) * step(uDisc, f); vC = (h(i + 23.0) < uWarm ? vec3(1.0, 0.62, 0.28) : vec3(0.72, 0.66, 1.0)) * k; gl_PointSize = z + 2.0 * c; vR = c > 1.2 * uW ? 1.0 : 0.0; }`;
export const DUSTF = `${HEAD}in vec3 vC; flat in float vR; out vec4 oC; void main() { vec2 q = (gl_PointCoord - 0.5) * vec2(2.7, 2.0); float a = 1.0; if (vR > 0.5) { float d = length(q); a = (1.0 - smoothstep(0.86, 1.0, d)) * (0.75 + 0.25 * smoothstep(0.6, 0.95, d)); } oC = vec4(vC * a, 0.0); }`;
/** (`torn`: the same on the way into the hole, where the picture comes apart: breaks.ts. A program of its own, so that the film pays nothing for it) */
/** the glass and the print: colours apart and soft towards the edge, halation, the streak, the beams, a dark corner, the grade */
export const finalF = (torn = ''): string => `${HEAD}
in vec2 vQ; out vec4 oC; uniform sampler2D uA, uB1, uB2, uB3, uStreak, uRays; uniform vec2 uGlass; uniform vec4 uGrade; uniform vec3 uShade, uLight; uniform float uAsp, uVeil, uRayK, uDark;${torn}
vec3 at(vec2 q) { vec2 c = q - 0.5; float r = dot(c * vec2(1.0, uAsp), c * vec2(1.0, uAsp)), soft = uGlass.y * smoothstep(0.10, 0.30, r); vec2 dir = c * uGlass.x * r; if (soft < 0.0004 && r < 0.02) return textureLod(uA, q, 0.0).rgb; if (soft <= 0.0) return vec3(textureLod(uA, q + dir, 0.0).r, textureLod(uA, q, 0.0).g, textureLod(uA, q - dir, 0.0).b); vec3 s = vec3(0.0); for (int i = 0; i < 5; i++) { vec2 o = q + c * (float(i) * 0.5 - 1.0) * soft; s += vec3(textureLod(uA, o + dir, 0.0).r, textureLod(uA, o, 0.0).g, textureLod(uA, o - dir, 0.0).b); } return s * 0.2; }
vec3 film(vec3 x) { x = max(x, vec3(0.0)); return mix(x, 0.62 + 0.38 * (1.0 - exp(-(x - 0.62) / 0.38 * 0.72)), step(0.62, x)); }
void main() { vec2 c = (vQ - 0.5) * vec2(1.0, uAsp), p = ${torn ? 'torn(vQ)' : 'vQ'}; float r2 = dot(c, c); vec3 x = at(p), b1 = textureLod(uB1, p, 0.0).rgb, b2 = textureLod(uB2, p, 0.0).rgb, b3 = textureLod(uB3, p, 0.0).rgb; vec4 rays = textureLod(uRays, p, 0.0);${torn && ' if (apart.x != 0.0) { x.r = at(p + apart).r; x.b = at(p - apart).b; }'}
  x += (b1 * 0.30 + b2 * 0.42 + b3 * 0.75) * uGrade.x + b2 * vec3(1.0, 0.22, 0.10) * 0.16 * uGrade.x + textureLod(uStreak, p, 0.0).rgb * vec3(0.42, 0.44, 1.0) * uGrade.y + rays.rgb * vec3(0.62, 0.52, 1.25) * uRayK * (1.0 - uVeil * clamp(rays.a, 0.0, 1.0));
  x *= 1.0 - smoothstep(0.07, 0.36, r2) * 0.61; x = film(x * uGrade.z); float l = dot(x, LUMA); x = mix(vec3(l), x, uGrade.w) * mix(uShade, uLight, smoothstep(0.0, 0.42, l)); x = pow(max(x, vec3(0.0)), vec3(1.34)) + vec3(0.0012, 0.0010, 0.0030); oC = vec4(pow(clamp(x * uDark, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0); }`;
/** past the ring: the hole's light drawn out along the walls, in its own cells; ahead of us nothing. (Measured by the window's shorter side: by its height, an upright tablet had
 *  light in its corners alone, and what the break-through is made of was black) */
export const wallsF = (torn: string): string => `${HEAD}in vec2 vQ; out vec4 oC; uniform float uT, uCell, uK, uSpin; uniform vec2 uSize;${torn}
float r1(float a, float s) { return fract(sin(a * 12.9898 + s * 78.233) * 43758.5453); }
float lane(float tw, float lg, float n, float seed, float lo, float len, float share, float v) { float a = floor(tw * n), on = r1(a, seed), f = fract(lg * len + r1(a, seed + 4.0) * 7.0 - uT * v * (0.6 + 0.8 * r1(a, seed + 9.0))); return clamp((on - lo) / (1.0 - lo), 0.0, 1.0) * clamp(1.0 - (1.0 - f) / share, 0.0, 1.0); }
vec3 light(vec2 p) { vec2 u = (floor(p / uCell) * uCell - uSize * vec2(0.5, 0.53)) / (min(uSize.x, uSize.y) * 0.5); float r = length(u) + 1e-3, lg = log(r), tw = fract(atan(u.y, u.x) / 6.2831853 + 0.055 * log(r + 0.05) + uSpin);
  float L = lane(tw, lg, 260.0, 1.0, 0.45, 1.1, 0.9, 1.5) * 0.75 + lane(tw, lg, 90.0, 2.0, 0.55, 0.8, 0.8, 1.1) * 0.9 + lane(tw, lg, 520.0, 3.0, 0.6, 1.6, 0.6, 2.1) * 0.6; L *= pow(clamp((r - 0.34) / 1.05, 0.0, 1.0), 1.25) * (1.0 + 0.9 * clamp(u.x * 0.8 + u.y * 0.35, -0.4, 1.0)); L = floor(clamp(L * uK, 0.0, 1.35) * 7.0) / 7.0;
  vec3 K[7] = vec3[](vec3(4, 4, 14), vec3(24, 18, 78), vec3(52, 38, 168), vec3(104, 82, 236), vec3(166, 140, 255), vec3(222, 208, 255), vec3(255, 252, 255)); float v = min(L, 1.2) / 1.2 * 6.0; int k = min(int(v), 5); return mix(K[k], K[k + 1], v - float(k)) / 255.0; }
void main() { vec2 p = torn(vQ) * uSize, a = apart * uSize; vec3 c = light(p); if (apart.x != 0.0) { c.r = light(p + a).r; c.b = light(p - a).b; } oC = vec4(c, uK > 0.0 ? smoothstep(0.0, 1.0, uK) : 0.0); }`;
