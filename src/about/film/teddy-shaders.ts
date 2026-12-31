/** THE BEAR'S PAINTING, in GLSL (teddy.ts). */
import { AIR, HEAD, SAYS } from './shaders';

/** An upright picture: `uAt` his feet, `uX` and `uY` its two ways, `uK` how large a dot of his is, `uBox` where the picture lies from his feet (dots, y down). `uPush`: so
 *  much nearer to us than it stands, for what of him is on this side of the mast. */
export const BEARV = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uVP; uniform vec3 uEye, uAt, uX, uY; uniform vec4 uBox, uPic; uniform float uK, uPush, uFlip; out vec2 vT; out vec2 vD; out vec3 vP;
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); vD = uBox.xy + q * uBox.zw; vT = uPic.xy + vec2(uFlip > 0.5 ? 1.0 - q.x : q.x, q.y) * uPic.zw;
  vP = uAt + (uX * vD.x - uY * vD.y) * uK; gl_Position = uVP * vec4(vP, 1.0);
  if (uPush > 0.0) { vec4 g = uVP * vec4(vP - normalize(vP - uEye) * uPush, 1.0); gl_Position.z = g.z / g.w * gl_Position.w; }
}`;
/** His dots by their numbers: 0 is nothing, 1 the black line, the others his colours.
 *  HE IS SMALL (owner, 2026-12-31: "A: Small"): two of his dots and more share a px, and which one is met changes with every sway of the head. So a px takes all
 *  the dots that lie under it and a little beside it, each by how much of it is there: nothing glitters, and larger he is as sharp as his own dots. His line, eyes and nose count for more
 *  than their share there, or they would be washed out of so small a face. A px is his where he has `uLeast` of it: half; of what he holds and what flies about him on the roof less will
 *  do, or a string one dot thick would break up, elsewhere with every sway. */
export const BEARF = `${HEAD}${AIR}${SAYS}
in vec2 vT; in vec2 vD; in vec3 vP; uniform sampler2D uSheet, uInks; uniform vec4 uPic, uDark; uniform vec3 uEye, uFwd, uLit; uniform float uFlip, uLeast;
int dotAt(ivec2 q) { ivec2 a = ivec2(uPic.xy); return any(lessThan(q, a)) || any(greaterThanEqual(q, a + ivec2(uPic.zw))) ? 0 : int(texelFetch(uSheet, q, 0).r * 255.0 + 0.5) >> 2; }
float none(ivec2 q) { return dotAt(q) == 0 ? 1.0 : 0.0; }
void main() {
  vec2 w = clamp(vec2(length(vec2(dFdx(vT.x), dFdy(vT.x))), length(vec2(dFdx(vT.y), dFdy(vT.y)))), 0.02, 3.5) * 1.35, lo = vT - 0.5 * w, hi = vT + 0.5 * w; ivec2 a = ivec2(floor(lo)), b = ivec2(floor(hi));
  float whole = 0.0, sum = 0.0, small = smoothstep(0.6, 1.5, max(w.x, w.y)); vec3 c = vec3(0.0);
  for (int y = a.y; y <= b.y; y++) for (int x = a.x; x <= b.x; x++) {
    ivec2 q = ivec2(x, y); int i = dotAt(q); if (i == 0) continue; vec2 part = min(hi, vec2(q + 1)) - max(lo, vec2(q)); float k = part.x * part.y; whole += k;
    vec3 t = lin(texelFetch(uInks, ivec2(i - 1, 0), 0).rgb); k *= 1.0 + 0.9 * small * (1.0 - smoothstep(0.01, 0.10, dot(t, LUMA)));
    // (the hole's light: where he is open towards it his line burns, as the edges of the head do; with the hole behind him, all round)
    if (i == 1) { vec2 o = vec2(none(q + ivec2(1, 0)) - none(q - ivec2(1, 0)), none(q - ivec2(0, 1)) - none(q + ivec2(0, 1))); if (dot(o, o) > 0.0) { o = normalize(o); if (uFlip > 0.5) o.x = -o.x; t += clamp(dot(o, uLit.xy) + 0.42 * max(0.0, -uLit.z), 0.0, 1.0) * vec3(0.78, 0.68, 1.12); } }
    c += t * k; sum += k;
  }
  if (whole < uLeast * w.x * w.y) discard; c /= sum;
  // (his round front takes the hole's light, the far side of him goes down into the violet of the place, never into the dark)
  vec2 u = vec2(vD.x / 40.0, -(vD.y + 54.0) / 58.0); vec3 n = normalize(vec3(u, sqrt(max(0.12, 1.0 - dot(u, u))))); c *= mix(vec3(0.74, 0.67, 0.76), vec3(1.06, 1.0, 0.94), smoothstep(-0.55, 0.75, dot(n, uLit)));
  // (as the god is painted: the film's own dark curve is undone first; less of the haze lies over him than over the god)
  c = pow(c, vec3(1.0 / 1.34)) * uDark.x; vec3 ray = vP - uEye; oC = vec4(air(c, dot(ray, uFwd), normalize(ray), 0.2), 1.0); says(5002, 6);
}`;

/** The shadow he stands in, flat on the roof: whole under him, gone in dots at its rim. */
export const BEARSHADEV = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uVP; uniform vec3 uEye, uAt, uX, uY; uniform vec2 uBox; out vec2 vQ;
void main() { vQ = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; vec3 p = uAt + uX * vQ.x * uBox.x + uY * vQ.y * uBox.y; gl_Position = uVP * vec4(p, 1.0); vec4 g = uVP * vec4(p - normalize(p - uEye) * 1.5, 1.0); gl_Position.z = g.z / g.w * gl_Position.w; }`;
export const BEARSHADEF = `${HEAD}
in vec2 vQ; uniform vec2 uBox; uniform float uK; out vec4 oC;
void main() { vec2 q = floor(vQ * uBox / (uK * 1.5)); float r = length(vQ), a = 1.0 - smoothstep(0.55, 1.0, r); if (a <= bayer(q + 64.0)) discard; oC = vec4(vec3(0.0015, 0.001, 0.006), 0.72); }`;
