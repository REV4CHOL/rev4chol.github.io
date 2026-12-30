/** THE PHOTO AS LIGHT, in GLSL: what falls and hangs in the film's own picture (SPILLF, AIRF, CONEF: holo-light.ts draws them), and the sheet
 *  itself, in its own small canvas (SHEETV, SHEETF: holo.ts). All of them take their unrest from one small tile of chance (`tile`), so that a
 *  px costs a look at a picture and no arithmetic. */
import { HEAD } from './shaders';

/** The tile of chance: 128 x 128 even numbers 0..255, looked at with its neighbours melted together. It goes on for ever. */
export const TILE = 128;
export function tile(): Uint8Array {
  const out = new Uint8Array(TILE * TILE);
  for (let i = 0, s = 0x2f6e2b1; i < out.length; i++) { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0; out[i] = ((s ^ (s >>> 13)) >>> 11) & 255; }
  return out;
}
const CHANCE = `uniform sampler2D uTile;
float h1(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); } float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float no(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(uTile, (i + f * f * (3.0 - 2.0 * f) + 0.5) / ${TILE}.0, 0.0).r; }`;
/** the projector's own light: paler than the site's lime */
const PALE = 'const vec3 PALE = vec3(0.80, 1.0, 0.52), LIME = vec3(0.58, 1.0, 0.03);';

/* ------------------------------------------------------------------------------------- in the film's picture -- */

/** `uAt`: its middle, px, and the width that all of it is measured by, px; `uFrom` the projector, `q` the px, both from that middle and in that width. */
const FILM = `${HEAD}uniform vec2 uNF; float far_(float z) { return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)); }
in vec2 vQ; out vec4 oC; uniform sampler2D uDepth, uCloud, uCloudZ; uniform int uSS; uniform vec2 uSize; uniform vec3 uAt; uniform float uPow, uPx, uT;
${PALE}
/** how far away the first thing is that this px sees */
float first(out vec4 k, out bool cloud) { float z = texelFetch(uDepth, ivec2(gl_FragCoord.xy) * uSS, 0).x, d = z >= 1.0 ? 1e5 : far_(z); k = texture(uCloud, vQ); float c = k.a > 0.3 ? texture(uCloudZ, vQ).x * 3000.0 : 1e5; cloud = c < d; return min(d, c); }
`;

/** How far its light falls, widths of the photo: past that nothing is asked for. */
export const FALLS = 2.05;
/** WHAT FALLS on the roof, the sign, the cubes and the clouds near it: the photo's own light, a sheet of it in the air, and the projector's at its foot. */
export const SPILLF = `${FILM}uniform sampler2D uC; uniform vec3 uEye, uFwd, uRight, uUp, uLit, uThrow; uniform vec2 uLens;
void main() {
  vec2 q = (vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) - uAt.xy) / uAt.z; vec4 k; bool cloud; float D = first(k, cloud); vec2 r = (vQ * 2.0 - 1.0) * uLens; vec3 at = uEye + (uFwd + uRight * r.x + uUp * r.y) * D, N = cross(dFdx(at), dFdy(at));
  float near = smoothstep(${FALLS.toFixed(2)}, 1.55, length(q)); vec3 to = uLit - at, by = uThrow - at; float f2 = dot(to, to) / 1156.0, g2 = dot(by, by);
  if (D > 9e4 || near <= 0.0 || (f2 > 4.6 && g2 > 420.0)) { oC = vec4(0.0); return; }
  float n = cloud ? 0.75 : clamp(dot(normalize(N + 1e-9), normalize(to)) * 0.75 + 0.35, 0.0, 1.0), f = n / (1.0 + f2 / 0.55) * smoothstep(4.6, 1.0, f2), g = smoothstep(420.0, 60.0, g2) / (1.0 + g2 / 34.0);
  vec3 c = cloud ? k.rgb : texelFetch(uC, ivec2(gl_FragCoord.xy) * uSS, 0).rgb; float own = 1.0 - smoothstep(0.18, 0.55, max(c.r, max(c.g, c.b))); // (what burns by itself takes none of it)
  oC = vec4((min(c, vec3(0.9)) * 8.0 + 0.10) * own * (vec3(0.92, 1.0, 0.66) * f + PALE * g * 2.4) * 1.2 * near * uPow, 0.0);
}`;

/** THE CONE from the projector to what it shows, as wide as that is from where it is thrown, with its rays, its smoke and the dust in it. `carries`: the colour a ray has. */
const cone = (carries: string): string => `${CHANCE}
uniform vec2 uFrom, uHalf; uniform vec3 uFan; uniform vec2 uDeep;
vec3 thrown(vec2 q, float D) {
  vec2 v = q - uFrom; float far = length(v), ang = atan(v.x * uFan.x + v.y * uFan.y, v.x * uFan.y - v.y * uFan.x), t = ang / uFan.z; if (abs(t) > 1.2 && far > 0.45) return vec3(0.0); // (from the cone's own middle)
  float here = clamp(far / max(length(uFrom), 0.01), 0.0, 1.0), cd = mix(uDeep.x, uDeep.y, here), open = smoothstep(-1.6, 1.6, D - cd), edge = 1.0 - smoothstep(0.93, 1.03, abs(t)); vec3 s = vec3(0.0); if (open <= 0.0) return s;
  // (behind what it shows there is little of it: from where the ray leaves the sheet it goes out)
  vec2 dir = v / max(far, 1e-4), way = mix(vec2(1e-4), dir, step(1e-4, abs(dir))), leaves = max((-uHalf - uFrom) / way, (uHalf - uFrom) / way); float past = dot(v, normalize(-uFrom)) - length(uFrom), after = exp(-max(max(0.0, past + 0.45) * 4.2, (far - min(leaves.x, leaves.y)) * 3.4)), body = 0.17 / (0.14 + far) * after;
  if (edge > 0.0) {
    vec2 hit = uFrom + dir * max(0.0, dot(-uFrom, dir)); vec3 c = ${carries};
    float rays = 0.45 + 0.75 * smoothstep(0.25, 0.85, no(vec2(ang * 34.0, uT * 0.17))) + 0.35 * smoothstep(0.45, 0.9, no(vec2(ang * 95.0 + 5.0, uT * -0.23))), smoke = 0.45 + 1.1 * no(q * 4.3 + vec2(uT * 0.06, uT * 0.13));
    s += edge * body * rays * smoke * 3.2 * (PALE * 0.30 + c * 0.9);
    // dust in it: squares, going up slowly
    for (int i = 0; i < 2; i++) { float n = i == 0 ? 15.0 : 27.0; vec2 g = q * n + vec2(sin(uT * 0.21 + float(i)) * 0.6, uT * (i == 0 ? 0.55 : 0.8)), id = floor(g), f = fract(g); if (h2(id + 23.0) < 0.62) continue;
      vec2 e = abs(f - 0.18 - 0.64 * vec2(h2(id + 3.0), h2(id + 11.0))); s += step(max(e.x, e.y), max(0.9 * uPx / uAt.z * n, 0.055)) * (0.35 + 0.65 * h2(id + 31.0)) * edge * after * 1.95 * (PALE * 0.5 + c * 0.8) * (0.25 + 0.5 / (0.3 + far)); }
  }
  { float l = (abs(t) - 0.97) * 30.0; s += PALE * body * exp(-l * l) * 1.76; }
  return open * (s + (PALE * exp(-far * far * 1500.0) * 5.0 + PALE * exp(-far * 16.0) * 0.35) * 1.79);
}`;

/** How far what hangs in the air reaches, widths of the photo. */
export const AIRS = 1.8;
/** WHAT HANGS IN THE AIR round the photo: its cone, its halo, its own light for the lens to bloom with, the smoke the hole lights, and the hole's burn on its edge. */
export const AIRF = `${FILM}uniform sampler2D uSmall;
${cone('lin(textureLod(uSmall, clamp(vec2(hit.x, hit.y * 0.8) + 0.5, 0.04, 0.96), 0.0).rgb) + lin(textureLod(uSmall, clamp(vec2(hit.x, hit.y * 0.8) + 0.5 + dir * vec2(0.18, 0.14), 0.04, 0.96), 0.0).rgb)')}
uniform vec3 uEyeAt, uSheetR, uSheetD, uSheetN; uniform vec2 uHoleAt; uniform float uHoleK, uDisc;
/** where the ray through a px meets the sheet, which stands a little turned (holo.ts) */
vec2 sheet(vec2 q) { vec3 r = vec3(q + uEyeAt.xy, uEyeAt.z), p = r * dot(uEyeAt, uSheetN) / dot(r, uSheetN) - uEyeAt; return vec2(dot(p, uSheetR), dot(p, uSheetD)); }
void main() {
  vec2 q = (vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) - uAt.xy) / uAt.z; vec4 k; bool cloud; float D = first(k, cloud), openF = smoothstep(-2.0, 3.0, D - uDeep.y), rim = smoothstep(${AIRS.toFixed(2)}, 1.35, max(abs(q.x), abs(q.y))); vec3 s = thrown(q, D);
  if (openF > 0.0) {
    vec3 o = vec3(0.0); vec2 a = sheet(q), back = abs(a) - vec2(0.5, 0.625); float over = max(back.x, back.y), dr = length(max(back, 0.0));
    if (dr < 1.1) o += 0.75 * (0.6 + 0.8 * no(q * 2.6 + vec2(uT * 0.04, uT * 0.07) + 3.0)) * (PALE * exp(-dr * 14.0) * 0.040 + vec3(0.30, 0.27, 0.80) * exp(-dr * 3.2) * 0.060);
    if (over <= 0.0) { vec3 c = lin(textureLod(uSmall, vec2(a.x, a.y * 0.8) + 0.5, 0.0).rgb); o += c * c * 1.95 * smoothstep(0.0, 0.10, -over); }
    if (uHoleK > 0.0) {
      // the smoke that stands over the roof: the hole lights it, in shafts, most on the side it comes from (none out of the black of it); behind the photo is the photo's shade
      vec2 w = q + vec2(0.0, 0.1), hd = normalize(uHoleAt), rel = q - uHoleAt; w *= vec2(0.92, 0.78); float lee = dot(q, hd), ra = atan(rel.y, rel.x);
      o += uHoleK * exp(-dot(w, w) * 1.15) * smoothstep(0.98, 1.6, length(rel) / uDisc) * (0.35 + 0.9 * smoothstep(0.35, 0.85, no(vec2(ra * 21.0, uT * 0.05))) + 0.5 * smoothstep(0.45, 0.9, no(vec2(ra * 57.0, 3.0 - uT * 0.07))))
        * (0.25 + 1.5 * no(q * 1.7 + vec2(uT * 0.05, uT * 0.09)) * no(q * 4.1 + vec2(-uT * 0.06, uT * 0.12) + 4.0)) * (1.0 - 0.75 * smoothstep(-0.25, -0.7, lee) * smoothstep(0.75, 0.45, abs(dot(q, vec2(-hd.y, hd.x))))) * (0.55 + 0.45 * clamp(lee + 0.4, 0.0, 1.0)) * vec3(0.0468, 0.0351, 0.1342);
      // its light on the side that is turned to it: brighter than white, so that it burns in the lens
      vec4 e = vec4(a.x + 0.5, 0.5 - a.x, a.y + 0.625, 0.625 - a.y); if (min(min(abs(e.x), abs(e.y)), min(abs(e.z), abs(e.w))) < 0.03) { vec2 gd = a - hd / max(max(abs(hd.x) / 0.5, abs(hd.y) / 0.625), 0.05); float iy = step(0.0, min(e.z, e.w)), ix = step(0.0, min(e.x, e.y));
        o += uHoleK * vec3(0.80, 0.66, 1.35) * dot(exp(-e * e * 9000.0) * max(vec4(-hd.x, hd.x, -hd.y, hd.y), 0.0) * vec4(iy, iy, ix, ix), vec4(1.0)) * 0.69 * (0.10 + 0.90 * exp(-dot(gd, gd) * 6.0)) * (0.30 + 1.0 * smoothstep(0.2, 0.75, no(vec2(dot(a, vec2(7.0, 6.0)) + uT * 0.25, uT * 0.4)))); }
    }
    s += openF * o;
  }
  oC = vec4(max(s, vec3(0.0)) * rim * uPow, 0.0);
}`;

/** THE BOARD'S CONE (INITIATE CONTACT?): the same light from the same roof, in the colour of its words, and a breath of it round its edge. */
export const CONEF = `${FILM}${cone('vec3(0.42, 0.72, 0.05)')}
void main() { vec2 q = (vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) - uAt.xy) / uAt.z; vec4 k; bool cloud; float D = first(k, cloud), dr = length(max(abs(q) - uHalf, 0.0)); oC = vec4((thrown(q, D) + smoothstep(-2.0, 3.0, D - uDeep.y) * PALE * (exp(-dr * 14.0) * 0.05 + exp(-dr * 4.0) * 0.022)) * uPow, 0.0); }`;

/* -------------------------------------------------------------------------------------------- the sheet itself -- */

/** how far its planes stand apart, widths, and how wide its edge goes to pieces */
const SPREAD = 0.12, DEEP = 0.15;
export const SHEETV = `#version 300 es
precision highp float; uniform vec2 uLean; flat out vec3 R, D, N;
void main() { float cy = cos(uLean.x), sy = sin(uLean.x), cp = cos(uLean.y), sp = sin(uLean.y); R = vec3(cy, 0.0, sy); N = vec3(-sy * cp, sp, cy * cp); D = cross(N, R); gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`;
/** uG: rows that slip, red and blue apart, blocks that lag, the line that rolls up it (-1 none); uH: rows that fall out, a flash, squares that come loose, how much of it is up;
 *  uFace: where the face is in the photo and how large (0..1): there the photo has its own colours, all of its drawing, and nothing that breaks the picture. */
export const SHEETF = `#version 300 es
precision highp float; precision highp int; flat in vec3 R, D, N; out vec4 oC;
uniform sampler2D uPhoto, uWho; uniform vec2 uCan, uFrom; uniform vec4 uAt, uHole, uG, uH, uFace; uniform vec3 uLens, uHaze, uDark, uLight; uniform float uT, uPow, uOwn, uVig, uBack, uSeed, uCell, uRow, uDrawn;
${CHANCE}
${PALE}
const vec3 LUMA = vec3(0.3, 0.55, 0.15), RIM = vec3(0.80, 0.68, 1.28); const float SPREAD = ${SPREAD}, DEEP = ${DEEP};
vec3 lin(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }
/** 0 on the face, 1 well away from it: nothing that breaks the picture ever breaks it there */
float away(vec2 uv) { vec2 e = abs(uv - uFace.xy) / uFace.zw; return smoothstep(1.16, 1.55, max(e.x, e.y)); }
/** ... 1 on the face and the head: their own colours. The room round them has the scene's light, and the neck goes over into the shoulders' without a line to be seen */
float mine(vec2 uv, float w) { return w * (1.0 - smoothstep(1.08, 1.85, length((uv - uFace.xy) / uFace.zw))); }
/** ... and the same, wider, for the air that lies before it */
float quiet(vec2 uv) { vec2 e = (uv - uFace.xy) / (uFace.zw * 1.75); return exp(-dot(e, e) * 1.6); }
/** the sheet stands in the film's own space, a little turned: where the ray through this px meets the plane \`z\` widths behind it */
vec3 ray; vec2 plane(float z) { vec3 p = ray * ((dot(uLens, N) + z) / dot(ray, N)) - uLens; return vec2(dot(p, R), dot(p, D)); }
vec2 uvOf(vec2 a) { return vec2(a.x, a.y * 0.8) + 0.5; }
vec3 crisp(vec2 uv) { vec2 o = vec2(1.0, 0.8) / uAt.z; return 0.25 * (textureLod(uPhoto, uv + o * vec2(0.125, 0.375), 0.0).rgb + textureLod(uPhoto, uv + o * vec2(-0.375, 0.125), 0.0).rgb + textureLod(uPhoto, uv + o * vec2(-0.125, -0.375), 0.0).rgb + textureLod(uPhoto, uv + o * vec2(0.375, -0.125), 0.0).rgb); }
float inside(vec2 a) { vec2 e = vec2(0.5, 0.625) - abs(a); return min(e.x, e.y); }
float who(vec2 uv, float soft) { return textureLod(uWho, uv, soft).r; }
/** the film's own print, but for its deepening curve: the photo keeps its own light (FINALF of shaders.ts) */
vec3 print(vec3 x) { x *= uVig; float l = dot(x, LUMA); x = mix(vec3(l), x, 1.03) * mix(uDark, uLight, smoothstep(0.0, 0.34, l)); x = mix(x, 0.70 + 0.30 * (1.0 - exp(-(x - 0.70) / 0.30)), step(0.70, x)); return pow(clamp(x, 0.0, 1.0), vec3(1.0 / 2.2)); }
void main() {
  vec2 P = vec2(gl_FragCoord.x, uCan.y - gl_FragCoord.y), q = (P - uAt.xy) / uAt.z; float px = 1.0 / uAt.z, lw = max(px, 0.0043); ray = vec3(q + uLens.xy, uLens.z);
  vec2 a = plane(0.0), uv0 = uvOf(a), dir = uHole.xy; float hole = uHole.w, side = length(dir), free = away(uv0);

  // ---- a glitch moves what is there, and its edge with it; never the face
  float go = 0.0, band = floor(uv0.y * 26.0 + 3.0 * h1(uSeed)), fine_ = floor(uv0.y * 71.0), roll = uG.w < 0.0 ? 9.0 : uv0.y - (1.02 - 1.06 * uG.w); // (below 0 over the line, 0 on it)
  if (uG.x > 0.0) go += step(0.80 - 0.10 * uG.x, h1(band + uSeed * 1.7)) * (h1(band * 3.1 + uSeed) - 0.5) * 0.20 * uG.x + step(0.93, h1(fine_ + uSeed * 2.3)) * (h1(fine_ * 1.7 + uSeed) - 0.5) * 0.30 * uG.x;
  if (abs(roll) < 0.055) go += (1.0 - smoothstep(0.0, 0.055, abs(roll))) * 0.055 * sin(uv0.y * 160.0);
  go *= free; a.x -= go; uv0.x -= go;

  // ---- how much of it is there: its edge goes to pieces in the world's own squares (the side turned to the hole holds, held by its light; the top and the far side go first),
  // rows of its foot fall out in a glitch, and as it is turned on it is written from its foot up
  float e = inside(a), hold = clamp(dot(normalize(a / vec2(0.5, 0.625) + 1e-4), dir), 0.0, 1.0), deep = DEEP * (1.0 + 0.9 * uH.z) * (1.0 - 0.96 * sqrt(hold)) * mix(1.0, 0.35, smoothstep(0.2, 0.62, a.y)), col = floor(P.x / uCell), sq = h2(vec2(col, floor(P.y / uCell) + floor(uT * 2.0 * (0.5 + h1(col)))));
  float there = smoothstep(-0.5 * px, 0.5 * px, e) * step(sq, smoothstep(0.0, 1.0, e / max(deep, 1e-3)) + 0.02), up = mix(0.70, -0.86, uH.w); there *= step(h2(floor(P / uCell) + 41.0), smoothstep(up, up + 0.2, a.y) * 1.01 - 0.005); // (all of them or none at either end)
  if (uH.x > 0.0 && uv0.y > 0.80) there *= 1.0 - uH.x * step(0.50, h1(floor(uv0.y * 64.0) + uSeed)) * step(0.30, h2(vec2(floor(uv0.x * 5.0), floor(uv0.y * 64.0)) + uSeed));

  float A = 0.0; vec3 body = vec3(0.0);
  if (there > 0.0) {
    // blocks that come late: they still show where it was a moment ago, in the coarse squares it is sent in
    vec2 grid = vec2(9.0, 11.0), cell = floor(uv0 * grid); float late = uG.z > 0.0 ? step(1.0 - 0.36 * uG.z, h2(cell + uSeed * 0.37)) * step(0.99, away((cell + 0.5) / grid)) : 0.0;
    // the person stands a little before the room behind
    vec2 at = plane(mix(0.6, -0.5, who(uv0, 3.5)) * SPREAD); at.x -= go; vec2 uv = uvOf(at); if (late > 0.0) uv += (vec2(h2(cell + 7.0 + uSeed), h2(cell + 13.0 + uSeed)) - 0.5) * vec2(0.13, 0.05);
    vec3 c = late > 0.0 ? textureLod(uPhoto, (floor(uv * vec2(72.0, 90.0)) + 0.5) / vec2(72.0, 90.0), 2.0).rgb : crisp(uv); float split = 0.016 * uG.y * free; if (split > 0.0006) { c.r = crisp(uv + vec2(split, 0.0)).r; c.b = crisp(uv - vec2(split, 0.0)).b; }
    vec3 x = lin(c), his = x; float lum = dot(x, LUMA), w = who(uv, 0.0), own = mine(uv, who(uv, 1.2)), hush = quiet(uv); if (late > 0.0) x = x * 1.25 + 0.012 * PALE;

    if (own < 1.0) {
      // the room behind, in points of light
      float some = (1.0 - w) * (1.0 - hush) * smoothstep(0.16, 0.42, length((uv - vec2(0.54, 0.42)) * vec2(1.0, 1.2))) * 0.85;
      if (some > 0.0) { vec2 g = vec2(uAt.z / uCell) * vec2(1.0, 1.25), id = floor(uv * g), f = abs(fract(uv * g) - 0.5); x = mix(x, lin(textureLod(uPhoto, (id + 0.5) / g, 1.6).rgb) * 1.5 * smoothstep(0.56, 0.40, max(f.x, f.y)), some); lum = dot(x, LUMA); }
      x *= mix(1.34, 1.02, smoothstep(0.08, 0.50, lum)); // (its middle tones burn brighter, its lights stay its own)
    }
    // ---- the one light: the hole's, on the side of the person that is turned to it, and round the whole of them where it stands behind
    vec3 rim = vec3(0.0);
    if (uDrawn > 0.0 && w > 0.02) {
      vec2 to = dir * vec2(1.0, 0.8); float t1 = clamp(w - who(uv + to * 0.007, 0.0), 0.0, 1.0), t2 = clamp(w - who(uv + to * 0.017, 0.0), 0.0, 1.0), t3 = clamp(w - who(uv + to * 0.036, 1.5), 0.0, 1.0), front = smoothstep(0.44, 0.56, uv.x) * smoothstep(0.27, 0.33, uv.y) * smoothstep(0.51, 0.47, uv.y), thin = (0.50 * t1 + 0.24 * t2 + 0.10 * t3) * (1.0 - 0.93 * front), wide = clamp(w - who(uv + to * 0.055, 2.5), 0.0, 1.0), round_ = clamp(w - who(uv, 2.6), 0.0, 1.0) * 1.3;
      float rough = (0.35 + 1.1 * no(uv * vec2(70.0, 88.0))) * (0.25 + 0.95 * smoothstep(0.25, 0.7, no(uv * vec2(9.0, 11.0) + 3.0))) * smoothstep(0.86, 0.50, uv.y);
      rim = RIM * hole * 0.7 * (rough * (0.95 * thin + 0.30 * (1.0 - side) * round_ * (1.0 - front)) + 0.09 * (1.0 - own) * wide * wide * (0.12 * (1.0 - front) + 5.0 * lum) * smoothstep(0.95, 0.45, uv.y)); x += rim;
    }
    if (own < 1.0) {
      // ---- its own glow, the lens's halation in it
      vec3 g2 = lin(textureLod(uPhoto, uv, 4.6).rgb); x += lin(textureLod(uPhoto, uv, 3.0).rgb) * 0.04 + g2 * vec3(0.136, 0.0923, 0.0856);
      // ---- the air it stands in: haze between it and the lens, thickest towards the hole, the hole's shafts; and the projector's light on its way through
      float toward = clamp(dot(a / vec2(0.5, 0.625), dir) * 0.5 + 0.5, 0.0, 1.0), smoke = 0.55 * no(a * 3.1 + vec2(uT * 0.05, uT * 0.11)) + 0.45 * no(a * 7.3 + vec2(-uT * 0.07, uT * 0.17) + 9.0), hushed = 1.0 - 0.75 * hush, across = dot(a, vec2(-dir.y, dir.x)) / (1.0 - 0.16 * dot(a, dir));
      vec3 veil = uHaze * hushed * (0.75 * (0.035 + 0.62 * toward * toward * toward * side + 0.10 * (1.0 - side)) * (0.25 + 1.5 * smoke) * (1.0 - 0.45 * w)
        + 0.25 * hole * side * (smoothstep(0.42, 0.85, no(vec2(across * 5.0 + 3.0, uT * 0.05))) * 0.7 + 0.5 * smoothstep(0.5, 0.9, no(vec2(across * 17.0, 7.0 - uT * 0.08)))) * (0.10 + 0.26 * toward) * (1.0 - 0.35 * w));
      vec2 v = a - uFrom; float ang = atan(v.x, -v.y), shaft = smoothstep(0.35, 0.9, no(vec2(ang * 26.0, uT * 0.12))) * 0.6 + 0.4 * smoothstep(0.4, 0.95, no(vec2(ang * 71.0, 4.0 - uT * 0.2)));
      x += PALE * hushed * shaft * 0.040 * exp(-length(v) * 0.9) * (1.0 - 0.6 * w) * (1.0 - smoothstep(0.2, 0.7, lum));
      // ---- its rows, in whole px of the screen; a band that goes up through it slowly, and the line of a glitch fast
      float open = 1.0 - own, bandy = uv0.y - 1.35 + fract(uT * 0.13) * 1.7; x *= (1.0 - 0.16 * mix(0.35, 1.0, away(uv)) * open * step(0.5, mod(floor(P.y + floor(uT * 9.0)), uRow) / uRow) * (1.0 + uG.y)) * (1.0 + 0.016 * open * (step(0.5, fract(P.x / uRow)) - 0.5)) * (1.0 + 0.42 * open * exp(-bandy * bandy * 260.0));
      x = (x + PALE * exp(-roll * roll * 26000.0) * 0.55 * free) * (1.0 - 0.35 * free * smoothstep(0.0, 0.004, roll) * (1.0 - smoothstep(0.004, 0.11, roll))) + veil;
    }
    body = mix(print(x * uPow * (1.0 + 0.4 * uH.y)), pow(clamp(his * mix(1.0, uOwn, 0.5) + rim * 0.8, 0.0, 1.0), vec3(1.0 / 2.2)), own); // (uOwn: the light's strength without a glitch's dip and flash)
    A = there * mix(mix(mix(0.74 + 0.20 * smoothstep(0.0, 0.22, lum), 0.95, w), 0.985, max(uBack, hush)), 1.0, own);
  }

  vec3 add = vec3(0.0);
  // ---- behind it the same light again, softer and a little farther off: it has a thickness
  if (there < 1.0) { vec2 b = plane(SPREAD * 1.5); b.x -= go * 1.4; float ib = inside(b); if (ib > 0.0) add += lin(textureLod(uPhoto, uvOf(b), 2.6).rgb) * smoothstep(0.0, 0.02, ib) * (1.0 - there) * mix(vec3(1.0), PALE, 0.35) * smoothstep(up, up + 0.2, b.y); }

  // ---- the edge of the sheet: the hole burns on the side that is turned to it (most where the way to the hole leaves the sheet, less and less from there on, torn by the smoke), the
  // projector's own pale light on the rest; more of its planes, each its own outline, the farther the fainter
  if (e < 0.36) { // (each of its glows has run out where nothing asks for it any more: the least light left there would be a line)
    vec4 ed = vec4(a.x + 0.5, 0.5 - a.x, a.y + 0.625, 0.625 - a.y); float inY = smoothstep(-0.02, 0.01, min(ed.z, ed.w)), inX = smoothstep(-0.02, 0.01, min(ed.x, ed.y)), drawn = smoothstep(up - 0.02, up + 0.04, a.y); vec4 within_ = vec4(inY, inY, inX, inX), line = exp(-abs(ed) / (1.1 * lw)), soft = exp(-max(ed, 0.0) * 15.0) * step(vec4(0.0), ed) * 0.8 * smoothstep(0.36, 0.18, e), lit = max(vec4(-dir.x, dir.x, -dir.y, dir.y), 0.0) + (1.0 - side) * 0.55;
    vec2 gd = a - dir / max(max(abs(dir.x) / 0.5, abs(dir.y) / 0.625), 0.05), out_ = max(abs(a) - vec2(0.5, 0.625), 0.0) * sign(a); float broken = (0.16 + 0.84 * exp(-dot(gd, gd) * 5.0)) * (0.35 + 0.95 * smoothstep(0.2, 0.75, no(vec2(dot(a, vec2(7.0, 6.0)) + uT * 0.25, uT * 0.4)))), dr = length(out_);
    vec3 edge = RIM * hole * (0.5175 * broken * dot(line * lit, within_) + (0.35 + 0.65 * broken) * dot(soft * lit, within_) * 0.20) + PALE * dot(line, within_) * 0.20 * (0.4 + 0.6 * smoothstep(-0.7, 0.7, a.y)) * (1.0 - 0.6 * smoothstep(0.4, -0.4, a.y));
    if (dr > 0.0) edge += RIM * hole * (0.35 + 0.65 * broken) * exp(-dr * 22.0) * smoothstep(0.19, 0.09, dr) * 0.20 * (max(dot(out_ / dr, dir), 0.0) + (1.0 - side) * 0.55);
    if (e > -0.2) for (int i = 0; i < 3; i++) { vec2 f = plane((i == 0 ? -0.9 : float(i) * 1.5) * SPREAD); f.x -= go * (1.0 + 0.4 * float(i)); vec4 m = vec4(f.x + 0.5, 0.5 - f.x, f.y + 0.625, 0.625 - f.y); if (min(min(abs(m.x), abs(m.y)), min(abs(m.z), abs(m.w))) > 6.0 * lw) continue; float iny = step(0.0, min(m.z, m.w)), inx = step(0.0, min(m.x, m.y)); edge += (i == 0 ? PALE * 0.26 : LIME * (0.24 - 0.07 * float(i))) * dot(exp(-abs(m) / (0.9 * lw)), vec4(iny, iny, inx, inx)) * mix(1.0, 0.5, there) * (0.55 + 0.45 * no(f * 9.0 + uT)); }
    add += edge * drawn;
  }
  // the corner marks stand before it
  if (e < 0.03) { vec2 f = plane(-0.9 * SPREAD); f.x -= go * 0.5; vec2 k = abs(f) - vec2(0.555, 0.68); float w = max(1.6 * lw, 0.010), l = 0.085, mark = max(step(-w, k.x) * step(k.x, 0.0) * step(-l, k.y) * step(k.y, 0.0), step(-w, k.y) * step(k.y, 0.0) * step(-l, k.x) * step(k.x, 0.0)); vec2 mm = max(abs(k + 0.5 * vec2(l, w)) - 0.5 * vec2(l, w), 0.0), nn = max(abs(k + 0.5 * vec2(w, l)) - 0.5 * vec2(w, l), 0.0);
    add += LIME * (mark * 1.05 + exp(-min(length(mm), length(nn)) * 60.0) * 0.12) * (1.0 - 0.8 * uG.x * step(0.6, h1(uSeed + sign(f.x) + 3.0 * sign(f.y)))) * smoothstep(0.0, 0.25, uH.w); }

  // ---- what has come off it goes up: squares in the colours of where they were; as it is written, off the line that writes it
  float top = max(-0.625, up + 0.1), climb = top - a.y; if (climb > -DEEP * 1.3 && climb < 0.75) { vec2 id = floor(P / uCell); float rise = floor(id.y + uT * mix(7.0, 19.0, h1(id.x * 1.3 + 0.7))), thick = (0.16 + 0.22 * uH.z) * exp(-max(climb, 0.0) * 7.5) * exp(-max(abs(a.x) - 0.5, 0.0) * 26.0) * (1.0 - there);
    if (h2(vec2(id.x, rise)) >= 1.0 - thick) add += lin(textureLod(uPhoto, vec2(clamp(uv0.x, 0.02, 0.98), 0.05 + 0.10 * h1(rise)), 3.0).rgb) * 2.2 + PALE * 0.10 + RIM * 0.10 * hole; }
  if (uH.w < 1.0) { float l = (a.y - up - 0.1) * 46.0; add += PALE * exp(-l * l) * 0.5 * step(abs(a.x), 0.5) * step(abs(a.y), 0.625); }

  vec3 more = pow(clamp(add * uPow * mix(uVig, 1.0, 0.3), 0.0, 1.0), vec3(1.0 / 2.2)); oC = vec4(body * A + more * (1.0 - body * A), A);
}`;
