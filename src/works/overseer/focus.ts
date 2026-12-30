/** THE FOCUS, the part that is drawn (overseer/focus-plan.ts says what two looks have to add up to be Pixi's blur). Where it is too wide for
 *  that, a film awake as a rule, and on a card without WebGL 2, it is Pixi's own; from the one to the other nothing changes. */
import { BlurFilter, Filter, GlProgram, RendererType, TexturePool, type Application, type FilterSystem, type RenderSurface, type Texture, type WebGLRenderer } from 'pixi.js';
import { halfOf, lastOf, looksOf, PAIRS, REACH, type Looks } from './focus-plan';

/** What is blurred reaches this far past the window, px. Pixi's own hem grows with the blur, and each px of it moved the whole picture:
 *  he shook 3 px to and fro as a film woke (owner 2026-12-29). So it is one of these two and nothing between, whole px of the picture both. */
const HEM = { near: REACH, far: 64 } as const;

const vertex = `#version 300 es
in vec2 aPosition;
out vec2 vAt;
uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;
void main() {
  vec2 at = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  gl_Position = vec4(at.x * (2.0 / uOutputTexture.x) - 1.0, at.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z, 0.0, 1.0);
  vAt = aPosition * (uOutputFrame.zw * uInputSize.zw);
}`;
const fragment = `#version 300 es
in vec2 vAt;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform vec2 uWay; // one px of the picture, along or down
uniform float uOwn;
uniform vec2 uPairs[${PAIRS}];
uniform float uMany;
void main() {
  vec4 sum = texture(uTexture, vAt) * uOwn;
  for (int i = 0; i < ${PAIRS}; i++) {
    if (float(i) >= uMany) break;
    vec2 off = uWay * uPairs[i].x;
    sum += (texture(uTexture, vAt + off) + texture(uTexture, vAt - off)) * uPairs[i].y;
  }
  finalColor = sum;
}`;

/** A half picture is a multiple of this many px of the page, so that it is whole px of its own: a part of one would stretch it. */
const WHOLE = 8;
/** The picture as it is. */
const ONE: Looks = { own: 1, pairs: [] };

class TwoLooks extends Filter {
  /** what it was worked out for, px of its picture, and the looks: along; down; and down on a coarser picture than the window's, in two */
  private strong = -1;
  private whole: Looks | null = null;
  private first: Looks | null = null;
  private last: Looks | null = null;
  /** ...or along and down on a picture half as fine */
  private halved: Looks | null = null;
  constructor() {
    super({
      glProgram: GlProgram.from({ vertex, fragment, name: 'focus', preferredVertexPrecision: 'highp', preferredFragmentPrecision: 'highp' }),
      resources: { looks: { uWay: { value: new Float32Array(2), type: 'vec2<f32>' }, uOwn: { value: 1, type: 'f32' }, uPairs: { value: new Float32Array(2 * PAIRS), type: 'vec2<f32>', size: PAIRS }, uMany: { value: 0, type: 'f32' } } },
    });
  }
  /** does it reach that far? */
  takes(strong: number): boolean {
    if (strong !== this.strong) {
      this.strong = strong;
      this.whole = looksOf(strong);
      this.first = this.whole && looksOf(strong, 2);
      this.last = lastOf(strong);
      this.halved = halfOf(strong);
    }
    return this.whole !== null;
  }
  private look(system: FilterSystem, from: Texture, to: RenderSurface, clear: boolean, down: boolean, looks: Looks): void {
    const { uniforms: u } = this.resources.looks, way = u.uWay as Float32Array, pairs = u.uPairs as Float32Array;
    way[0] = down ? 0 : 1 / from.source.pixelWidth;
    way[1] = down ? 1 / from.source.pixelHeight : 0;
    u.uOwn = looks.own;
    u.uMany = looks.pairs.length;
    looks.pairs.forEach((p, i) => pairs.set(p, 2 * i));
    system.applyFilter(this, from, to, clear);
  }
  override apply(system: FilterSystem, input: Texture, output: RenderSurface, clear: boolean): void {
    const state = (this as unknown as { _state: { blend: boolean } })._state, fine = input.source._resolution, coarse = fine < system.renderer.resolution;
    state.blend = false;
    if (this.halved && !coarse && Number.isInteger(WHOLE * (fine / 2))) {
      const up = (v: number): number => WHOLE * Math.ceil(v / WHOLE), small = (): Texture => TexturePool.getOptimalTexture(up(input.width), up(input.height), fine / 2, false), a = small(), b = small();
      this.look(system, input, a, true, false, ONE); // (a px of it falls on the middle of four: the card mixes them)
      this.look(system, a, b, true, false, this.halved);
      this.look(system, b, a, true, true, this.halved);
      state.blend = true;
      this.look(system, a, output, clear, true, ONE);
      TexturePool.returnTexture(a);
      TexturePool.returnTexture(b);
      return;
    }
    const half = TexturePool.getSameSizeTexture(input);
    this.look(system, input, half, true, false, this.whole!);
    // (nobody asks for the picture itself again, so it takes the next look)
    if (coarse) this.look(system, half, input, true, true, this.first!);
    state.blend = true;
    this.look(system, coarse ? input : half, output, clear, true, coarse ? this.last! : this.whole!);
    TexturePool.returnTexture(half);
  }
}

/** One for the visit, on whichever floor stands. */
let wide: BlurFilter | null = null, slight: TwoLooks | null = null;
/** The filter for a blur `strength` px of the page strong, worked out on `resolution` px a px of the page. */
export function focusFor(app: Application, strength: number, resolution: number): Filter {
  const can = app.renderer.type === RendererType.WEBGL && (app.renderer as WebGLRenderer).context.webGLVersion === 2;
  if (can && (slight ??= new TwoLooks()).takes(strength * resolution)) {
    slight.resolution = resolution;
    slight.padding = Number.isInteger(HEM.near * resolution) ? HEM.near : HEM.far;
    return slight;
  }
  wide ??= new BlurFilter({ strength: 0, quality: 3 });
  wide.resolution = resolution;
  wide.strength = strength;
  wide.padding = HEM.far; // (after the strength, which sets its own)
  return wide;
}
