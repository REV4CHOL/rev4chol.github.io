import { Assets, Container, WorkerManager, loadTextures } from 'pixi.js';
import type { Application } from 'pixi.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import cast from '../src/lib/cast.json';
import { USUAL } from '../src/works/life-cast';
import { mountLife } from '../src/works/life';

// WHY THE FLOOR'S CAST NEVER ASKS PIXI FOR A WORKER (the shell review of 2026-12-08). Before Pixi decodes an image on
// a worker, it starts a small blob worker that fetches a data: picture to see whether workers can decode at all. The
// site's policy allows connections to the site only (connect-src 'self', src/lib/csp.ts), so that fetch is refused:
// two errors in the console on every load of the WORK floor, and Pixi falls back to fetching and decoding the sheet
// on the page itself. That fallback is the path the live floor took in Chrome (Safari was not run). The floor now
// asks for it directly, so the check never starts and the policy stays as it is.

/** the WORK page's address on a local preview */
const PAGE = 'http://localhost/works.html';

beforeAll(async () => {
  // Pixi's format checks need a DOM; the sheet's own load does not
  await Assets.init({ skipDetections: true });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the floor's cast and Pixi's image worker", () => {
  it("Pixi's texture loader is set to decode on the page, not on a worker", () => {
    expect(loadTextures.config?.preferWorkers).toBe(false);
  });

  it('the sheet is fetched and decoded on the page, and the worker check never starts', async () => {
    // the check answers what the policy makes it answer in a browser: no
    const check = vi.spyOn(WorkerManager, 'isImageBitmapSupported').mockResolvedValue(false);
    const fetched: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      fetched.push(String(url));
      return new Response(new Blob([new Uint8Array(8)], { type: 'image/png' }));
    }));
    const decode = vi.fn(async () => ({ width: 2048, height: 2058, close() {} }));
    vi.stubGlobal('createImageBitmap', decode);
    // Pixi resolves the sheet's address against the page's own (no DOM in the tests)
    vi.stubGlobal('document', { baseURI: PAGE, documentElement: { classList: { contains: () => false } } });

    const app = { renderer: { resolution: 1 } } as unknown as Application;
    mountLife(app, new Container(), {
      panes: [],
      carpet: { minX: -600, maxX: 600, minY: -400, maxY: 400 },
      world: { minX: -1800, maxX: 1800, minY: -1200, maxY: 1200 },
      seed: 7,
      density: USUAL,
      dot: () => 4,
      light: () => 0.8,
      senses: () => ({ pointer: null, awake: null, view: { x: -960, y: -540, w: 1920, h: 1080 }, avoid: [] }),
    });

    await vi.waitFor(() => expect(decode).toHaveBeenCalled(), { timeout: 2000, interval: 10 });
    expect(check, "Pixi's worker check").not.toHaveBeenCalled();
    expect(fetched).toEqual([new URL(`/content/figures/${cast.file}?v=${cast.v}`, PAGE).href]);
    expect(decode).toHaveBeenCalledTimes(1);
    expect((decode.mock.calls[0] as unknown[])[0]).toBeInstanceOf(Blob);
  });
});
