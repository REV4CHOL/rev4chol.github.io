import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// THE FLOOR OPENED WITHOUT ITS DESIGNS (owner, 2026-12-29, with a picture of WORK as films, bare furniture and the blue
// plate: "It took some long time before our current work section designs spring up"): they were asked for only once the
// floor stood, in the same moment as fifteen film loops.

const load = vi.fn<(address: string, options?: unknown) => Promise<unknown>>();
vi.mock('pixi.js', () => ({ Assets: { load: (a: string, o?: unknown) => load(a, o), setPreferences: vi.fn() } }));
const saver = vi.hoisted(() => ({ on: false }));
const calm = vi.hoisted(() => ({ on: false }));
vi.mock('../src/lib/env', async (real) => ({ ...(await real<Record<string, unknown>>()), reducedMotion: () => calm.on }));
vi.mock('../src/lib/quality', async (real) => {
  const all = await real<Record<string, unknown>>();
  return { ...all, dataSaverNow: () => saver.on };
});

const fresh = async () => { vi.resetModules(); return import('../src/works/designs'); };
const fetched: string[] = [];
beforeEach(() => {
  load.mockReset().mockResolvedValue({});
  saver.on = calm.on = false;
  fetched.length = 0;
  vi.stubGlobal('fetch', (a: string) => { fetched.push(a); return Promise.resolve({ blob: () => Promise.resolve() }); });
});
afterEach(() => vi.unstubAllGlobals());

const code = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? code(p) : p.endsWith('.ts') ? [p] : []; });

describe("the floor's designs come before its films", () => {
  it('every picture the floor opens on is on the list, and is a file of the site', async () => {
    const d = await fresh();
    expect(d.OPENING).toEqual([...d.MEADOW, d.GOD, d.LIGHTS, d.DOTS, d.CLOUDS, d.CAST, d.BEAR[0]]);
    for (const a of [...d.OPENING, ...d.BEAR]) expect(existsSync(`public${a.split('?')[0]}`), a).toBe(true);
  });

  it('nothing on the floor asks for a design by another way', () => {
    for (const f of code('src/works')) if (!f.endsWith('designs.ts')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/Assets\.load|content\/(meadow|overseer|figures|teddy)\//);
  });

  it('they are asked for once, together, and each is asked for again if it was cut short', async () => {
    const d = await fresh();
    await Promise.all([d.readyDesigns(), d.readyDesigns()]);
    expect(load.mock.calls.map(([a]) => a)).toEqual([...d.OPENING]);
    for (const [, options] of load.mock.calls) expect(options).toMatchObject({ strategy: 'retry' });
  });

  it('one that never comes holds no one: the rest stand, and it is not said to have come before they all answered', async () => {
    const d = await fresh();
    let last!: () => void;
    load.mockImplementation((a) => (a === d.GOD ? Promise.reject(new Error('404')) : a === d.CAST ? new Promise((r) => { last = () => r({}); }) : Promise.resolve({})));
    const all = d.readyDesigns();
    await new Promise((r) => setTimeout(r));
    expect(d.designsCome()).toBe(false);
    last();
    await expect(all).resolves.toBeUndefined();
    expect(d.designsCome()).toBe(true);
  });

  it("the teddy's later sheets are fetched after the opening, undecoded, and not on a saver's line nor under MOTION OFF", async () => {
    let d = await fresh();
    await d.readyDesigns();
    expect(fetched).toEqual(d.BEAR.slice(1));
    for (const why of [saver, calm]) {
      fetched.length = 0; saver.on = calm.on = false; why.on = true;
      d = await fresh();
      await d.readyDesigns();
      expect(fetched).toEqual([]);
    }
  });

  it('the loading screen waits for them with the floor, on Back too; the films wait where its ceiling came first', () => {
    const page = readFileSync('src/pages/works.ts', 'utf8'), floor = readFileSync('src/works/world.ts', 'utf8');
    const task = page.slice(page.indexOf("label: 'CACHE FLOOR POSTERS'"), page.indexOf("preloadTask('PRELOAD PAGE MEDIA'"));
    expect(task).toContain('floorIn.then((m) => m?.readyDesigns())');
    expect(floor).toMatch(/if \(!designsCome\(\)\) \{\s*w\.yields = true;/);
    expect(floor).toContain("return this.yields ? 'starved' : floorMode(this.facts());");
  });

  it('the blue plate never stands in for a meadow on its way, and still stands where none can', () => {
    const s = readFileSync('src/works/meadow/view.ts', 'utf8');
    expect(s.indexOf('slab.visible = false;')).toBeLessThan(s.indexOf('Promise.all(MEADOW.map(design))'));
    expect(s.match(/slab\.visible = true;/g)).toHaveLength(2); // (its files never came; its first picture was wrong)
  });
});
