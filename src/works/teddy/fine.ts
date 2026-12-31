/** THE TEDDY'S OUTLINES DRAWN FINER (owner, 2026-12-31: "the teddy bear on Tablet also looks not HD enough. Fix"; since he is as small beside the films on their PC,
 *  the same day, there too, and so on every screen). A dot of his is about two
 *  of the screen's pixels and never quite two: laid down as squares and drawn to his size he came out soft, his curves in steps. Here every dot is cut in
 *  four each way and its corners are filled in from its neighbours where an outline runs across them (twice the old rule for doubling pixel art): the same
 *  picture, his own colours and no others, with the curves as fine as the glass can show. Drawn onto his desk (view.ts, `big`) when his picture changes, twelve times a
 *  second at the most, and from there to his size. No sheet more. WebGL 2 only; elsewhere he is drawn dot by dot. */
import { Container, Geometry, GlProgram, Mesh, RendererType, Shader, Texture, UniformGroup, type Renderer, type WebGLRenderer } from 'pixi.js';

const vertex = `#version 300 es
in vec2 aPosition;
out vec2 vDot;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform vec4 uCut;
void main() {
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vDot = aPosition * uCut.zw;
}`;
const fragment = `#version 300 es
in vec2 vDot;
out vec4 finalColor;
uniform sampler2D uSheet;
uniform vec4 uCut; // his frame on the sheet: its corner, its size
vec4 dot_(ivec2 q) { return q.x < 0 || q.y < 0 || q.x >= int(uCut.z) || q.y >= int(uCut.w) ? vec4(0.0) : texelFetch(uSheet, ivec2(uCut.xy) + q, 0); }
// a quarter of a dot takes its two outer neighbours' colour where they are of one, and the other two are not
vec4 pick(vec4 own, vec4 v, vec4 h, vec4 v2, vec4 h2) { return v == h && v != h2 && h != v2 ? v : own; }
vec4 half_(ivec2 q) {
  ivec2 p = q >> 1, s = (q & 1) * 2 - 1;
  return pick(dot_(p), dot_(p + ivec2(0, s.y)), dot_(p + ivec2(s.x, 0)), dot_(p - ivec2(0, s.y)), dot_(p - ivec2(s.x, 0)));
}
void main() {
  ivec2 q = ivec2(floor(vDot * 4.0)), p = q >> 1, s = (q & 1) * 2 - 1;
  finalColor = pick(half_(p), half_(p + ivec2(0, s.y)), half_(p + ivec2(s.x, 0)), half_(p - ivec2(0, s.y)), half_(p - ivec2(s.x, 0)));
}`;

/** Can this machine draw him so? */
export const canFine = (r: Renderer): boolean => r.type === RendererType.WEBGL && (r as WebGLRenderer).context.webGLVersion === 2;

/** A pen that draws a frame of his so. */
export class FinePen extends Container {
  private readonly cut = new UniformGroup({ uCut: { value: new Float32Array(4), type: 'vec4<f32>' } });
  private mesh: Mesh<Geometry, Shader> | null = null;
  /** frame `f` of `t`'s sheet, its corner at `x`, `y`, `n` px a dot */
  ink(t: Texture, x: number, y: number, n: number): void {
    const { x: u, y: v, width, height } = t.frame;
    if (!this.mesh) {
      const shader = new Shader({ glProgram: GlProgram.from({ vertex, fragment, name: 'teddy-fine', preferredVertexPrecision: 'highp', preferredFragmentPrecision: 'highp' }), resources: { uSheet: t.source, teddy: this.cut } });
      const geometry = new Geometry({ attributes: { aPosition: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]) }, indexBuffer: new Uint32Array([0, 1, 2, 0, 2, 3]) });
      this.addChild((this.mesh = new Mesh({ geometry, shader })));
    } else this.mesh.shader!.resources.uSheet = t.source;
    (this.cut.uniforms.uCut as Float32Array).set([u, v, width, height]);
    this.cut.update();
    this.mesh.position.set(x, y);
    this.mesh.scale.set(width * n, height * n);
  }
  /** lets go of the sheet */
  rest(): void { if (this.mesh) this.mesh.shader!.resources.uSheet = Texture.EMPTY.source; }
}
