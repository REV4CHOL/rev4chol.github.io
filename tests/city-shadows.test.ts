import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PCFShadowMap, PCFSoftShadowMap, PerspectiveCamera, Scene } from 'three';
import type { Camera, Light, ShadowMapType, WebGLCapabilities, WebGLObjects, WebGLRenderer } from 'three';
import { WebGLShadowMap } from 'three/src/renderers/webgl/WebGLShadowMap.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

// WHY STORY NAMES PCFShadowMap ITSELF (the runtime sweep of 2026-12-08 read "THREE.WebGLShadowMap: PCFSoftShadowMap
// has been deprecated. Using PCFShadowMap instead." in the console on every visit). three 0.185 retired the soft type:
// the first shadow pass that meets it logs that line and draws PCFShadowMap in its place. So the city asks for
// PCFShadowMap by name, which is what it was already drawn with, and the warning goes. These tests run three's own
// shadow map on the type the city sets, so an upgrade of three that retires or swaps that type too is seen here.

const city = readFileSync('src/about/city3d.ts', 'utf8');

/** The name of the shadow type the city gives its renderer, read off city3d.ts (it is set in one place). */
function cityShadowName(): string {
  const sets = [...city.matchAll(/renderer\.shadowMap\.type\s*=\s*(\w+)/g)].map((m) => m[1]);
  expect(sets, 'renderer.shadowMap.type is set once in city3d.ts').toHaveLength(1);
  return sets[0];
}

/** Enough of a renderer for one shadow pass that draws nothing: the pass saves and restores the target and sets the
 *  depth state, and the one light below asks for no new map. */
function stubRenderer(): WebGLRenderer {
  const state = {
    setBlending() {},
    setScissorTest() {},
    buffers: { depth: { getReversed: () => false, setTest() {} }, color: { setClear() {} } },
  };
  return {
    state,
    getRenderTarget: () => null,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    setRenderTarget() {},
  } as unknown as WebGLRenderer;
}

/** One shadow pass of three's own shadow map at this type: what three draws after it, and what it said. */
function onePass(type: ShadowMapType): { drawn: ShadowMapType; warnings: string[] } {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const map = new WebGLShadowMap(stubRenderer(), {} as WebGLObjects, { maxTextureSize: 4096 } as WebGLCapabilities);
  map.enabled = true;
  map.type = type;
  // a light whose map is up to date: the pass reaches the type check and then draws nothing
  const light = { shadow: { autoUpdate: false, needsUpdate: false } } as unknown as Light;
  map.render([light], new Scene(), new PerspectiveCamera() as Camera);
  const warnings = warn.mock.calls.map((c) => c.map(String).join(' '));
  return { drawn: map.type, warnings };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("STORY's shadow type", () => {
  it('is one three 0.185 draws as asked, with no warning in the console', () => {
    const name = cityShadowName();
    const type = (THREE as unknown as Record<string, ShadowMapType>)[name];
    expect(type, `${name} is one of three's shadow types`).toBeTypeOf('number');
    const { drawn, warnings } = onePass(type);
    expect(warnings, `three's console on the city's ${name}`).toEqual([]);
    expect(drawn, `three draws the city's ${name} as it is`).toBe(type);
  });

  it("is PCFShadowMap, the type three drew in place of the retired soft one, so the picture is the same", () => {
    // the fact the change stands on: given the soft type, three warns once and draws PCFShadowMap
    const soft = onePass(PCFSoftShadowMap);
    expect(soft.drawn).toBe(PCFShadowMap);
    expect(soft.warnings).toHaveLength(1);
    expect(soft.warnings[0]).toContain('PCFSoftShadowMap has been deprecated');
    expect(cityShadowName()).toBe('PCFShadowMap');
  });
});
