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
/** His dots by their numbers: 0 is nothing, 1 the black line, the others his colours. Four looks a px where a dot is not much larger than one, or his eyes glitter. */
export const BEARF = `${HEAD}${AIR}${SAYS}
in vec2 vT; in vec2 vD; in vec3 vP; uniform sampler2D uSheet, uInks; uniform vec4 uPic, uDark; uniform vec3 uEye, uFwd, uLit; uniform float uFlip;
int dotAt(ivec2 q) { ivec2 a = ivec2(uPic.xy); return any(lessThan(q, a)) || any(greaterThanEqual(q, a + ivec2(uPic.zw))) ? 0 : int(texelFetch(uSheet, q, 0).r * 255.0 + 0.5) >> 2; }
vec4 look(vec2 t) {
  ivec2 q = ivec2(floor(t)); int i = dotAt(q); if (i == 0) return vec4(0.0); vec3 c = lin(texelFetch(uInks, ivec2(i - 1, 0), 0).rgb);
  // (the hole's light: his round front takes it, the far side of him goes down into the violet of the place, never into the dark)
  vec2 u = vec2(vD.x / 40.0, -(vD.y + 54.0) / 58.0); vec3 n = normalize(vec3(u, sqrt(max(0.12, 1.0 - dot(u, u))))); float key = smoothstep(-0.55, 0.75, dot(n, uLit));
  c *= mix(vec3(0.70, 0.62, 0.72), vec3(1.04, 0.98, 0.92), key);
  // (its own line burns where it is open towards the hole, as the head's edges do)
  if (i == 1) { vec2 to = uLit.xy / max(length(uLit.xy), 0.001) * vec2(uFlip > 0.5 ? -1.0 : 1.0, -1.0); float open = 0.0; if (dotAt(q + ivec2(round(to))) == 0 && dotAt(q + ivec2(round(to * 2.2))) == 0) open = 1.0;
    c += open * smoothstep(0.12, 0.55, length(uLit.xy)) * vec3(0.78, 0.68, 1.12) * 0.8; }
  return vec4(c, 1.0);
}
void main() {
  vec2 w = vec2(length(vec2(dFdx(vT.x), dFdy(vT.x))), length(vec2(dFdx(vT.y), dFdy(vT.y)))); vec4 s = vec4(0.0);
  if (max(w.x, w.y) < 0.3) s = look(vT); else for (int i = 0; i < 4; i++) s += 0.25 * look(vT + w * 0.25 * vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0));
  if (s.a < 0.45) discard; vec3 c = s.rgb / s.a;
  // (as the god is painted: the film's own dark curve is undone first; little of the haze lies over him)
  c = pow(c, vec3(1.0 / 1.34)) * uDark.x; vec3 ray = vP - uEye; oC = vec4(air(c, dot(ray, uFwd), normalize(ray), 0.35), 1.0); says(5002, 6);
}`;

/** The shadow he stands in, flat on the roof: whole under him, gone in dots at its rim. */
export const BEARSHADEV = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uVP; uniform vec3 uEye, uAt, uX, uY; uniform vec2 uBox; out vec2 vQ;
void main() { vQ = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; vec3 p = uAt + uX * vQ.x * uBox.x + uY * vQ.y * uBox.y; gl_Position = uVP * vec4(p, 1.0); vec4 g = uVP * vec4(p - normalize(p - uEye) * 1.5, 1.0); gl_Position.z = g.z / g.w * gl_Position.w; }`;
export const BEARSHADEF = `${HEAD}
in vec2 vQ; uniform vec2 uBox; uniform float uK; out vec4 oC;
void main() { vec2 q = floor(vQ * uBox / (uK * 1.5)); float r = length(vQ), a = 1.0 - smoothstep(0.55, 1.0, r); if (a <= bayer(q + 64.0)) discard; oC = vec4(vec3(0.0015, 0.001, 0.006), 0.72); }`;
