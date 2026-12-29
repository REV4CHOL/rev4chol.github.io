import { readFileSync } from 'node:fs';
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Mesh, ShaderMaterial, Texture, Vector3, type CanvasTexture } from 'three';
import { describe, expect, it } from 'vitest';
import { FRAME_H, FRAME_W, ISO } from '../src/works/machines';
import { buildFlatbed, Kit, type Ctx, type Rig } from '../src/works/list-machines';

// THE FLATBED'S FILM KEEPS ONE GEOMETRY (the round of 2026-12-29). Twelve times a second the strip was built anew, four
// buffers and all, and the old one thrown away. It is written over in place now; `before` is the strip as it was built.

function before(open: number): BufferGeometry {
  const U = new Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), V = new Vector3(Math.SQRT1_2, 0, Math.SQRT1_2);
  const row = [-23, 0, 23], ys = [-9, -6, -9], boomY = [-4, 2, -2], spread = [-5, 0, 5];
  const centre = (i: number, o: number) => new Vector3().addScaledVector(U, row[i] + spread[i] * o).setY(ys[i] + boomY[i] * o);
  const sAt = new Vector3().addScaledVector(U, -12).setY(13), vAt = new Vector3().addScaledVector(U, 9).addScaledVector(V, -4).setY(18);
  const half = 5, frameLen = 2 * half * ((FRAME_W + 4) / (FRAME_H + 8));
  const fwd = new Vector3(...ISO.forward);
  const s0 = sAt.clone().setY(sAt.y + 6 * open), v0 = vAt.clone().setY(vAt.y + 10 * open);
  const c0 = centre(0, open), c2 = centre(2, open);
  const pts = [
    c0.clone().addScaledVector(U, 3.5).setY(c0.y + 1.2), c0.clone().addScaledVector(U, 10).setY(c0.y + 8),
    s0.clone().setY(s0.y + 2.6), v0.clone().addScaledVector(V, -6).setY(v0.y - 7.5),
    c2.clone().addScaledVector(U, -10).setY(c2.y + 8), c2.clone().addScaledVector(U, -3.5).setY(c2.y + 1.2),
  ];
  const curve = new CatmullRomCurve3(pts, false, 'centripetal');
  const M = 120, pos = new Float32Array(M * 2 * 3), uv = new Float32Array(M * 2 * 2), idx: number[] = [];
  let len = 0, prev = curve.getPointAt(0);
  const tan = new Vector3(), w = new Vector3();
  for (let m = 0; m < M; m++) {
    const u = m / (M - 1), p = curve.getPointAt(u);
    len += p.distanceTo(prev); prev = p;
    curve.getTangentAt(u, tan);
    w.crossVectors(tan, fwd).normalize().multiplyScalar(half);
    pos.set([p.x - w.x, p.y - w.y, p.z - w.z, p.x + w.x, p.y + w.y, p.z + w.z], m * 6);
    uv.set([len / frameLen, 0, len / frameLen, 1], m * 4);
    if (m < M - 1) { const a = m * 2, b = a + 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(M * 2 * 3).fill(0), 3));
  geo.setIndex(idx);
  return geo;
}

const flatbed = (): { rig: Rig; film: Mesh; at: (open: number) => void } => {
  const t = new Texture() as CanvasTexture, strip = new Texture() as CanvasTexture;
  const rig = buildFlatbed(new Kit(t, 256, 256, strip, t, t, t, t, t), 23);
  const film = rig.group.children.find((o): o is Mesh => o instanceof Mesh && o.material instanceof ShaderMaterial && o.geometry.getAttribute('position').count === 240)!;
  return { rig, film, at: (open) => rig.motion({ t: open * 7, f: 9, open, still: false, cue: 0, films: [], look: null, rig } as Ctx) };
};

describe("the flatbed's film", () => {
  it('is the strip it was at every width the machine breathes to, in any order, and always the one geometry', () => {
    const { film, at } = flatbed(), one = film.geometry;
    let gone = 0;
    one.addEventListener('dispose', () => { gone++; });
    for (const open of [1, 0, 0.25, 0.5, 0.5, 0.123456, 0.99, 1, 0]) {
      at(open);
      const was = before(open), now = film.geometry;
      expect(now).toBe(one);
      for (const name of ['position', 'uv', 'normal']) expect(now.getAttribute(name).array).toStrictEqual(was.getAttribute(name).array);
      expect(Array.from(now.index!.array)).toStrictEqual(Array.from(was.index!.array));
      // what the renderer sorts and leaves out by, and the machine is measured by, is the shape it has now
      now.boundingSphere ?? now.computeBoundingSphere(); now.boundingBox ?? now.computeBoundingBox();
      was.computeBoundingSphere(); was.computeBoundingBox();
      expect([now.boundingSphere, now.boundingBox]).toStrictEqual([was.boundingSphere, was.boundingBox]);
    }
    expect(gone).toBe(0);
  });

  it('is sent to the card again only when the machine has moved', () => {
    const { film, at } = flatbed(), pos = film.geometry.getAttribute('position') as BufferAttribute;
    at(0.4);
    const sent = pos.version;
    at(0.4);
    expect(pos.version).toBe(sent);
    at(0.41);
    expect(pos.version).toBe(sent + 1);
  });
});

describe("the machines' screens with motion off", () => {
  // (every machine's screen kept its NO SIGNAL bars, the films' frames in hand, until a film was pointed at)
  it("a film's frame that comes in is drawn, though nothing else moves", () => {
    const text = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
    expect(text('src/works/list-deco.ts')).toContain('createMachines(gl, films, session, () => { if (still()) kick(); })');
    expect(text('src/works/list-machines.ts')).toMatch(/strip\.needsUpdate = true;\n\s+onFrame\(\);/);
  });
});
