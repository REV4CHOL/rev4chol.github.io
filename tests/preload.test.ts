import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PreloadItem } from '../src/shell/preload';

// THE PRELOAD (owner, 2026-12-09: "while the loading screen is loading, the whole next page has already been preload
// with no lag"). Pictures are held, videos started and handed over, modules imported, connections opened; the task
// never rejects and the screen may release it at the cap.

let imgs: FakeImg[], vids: FakeVid[], links: { rel: string; href: string }[], refuseNext: boolean;
class FakeImg {
  src = ''; decoding = ''; private ls: Record<string, (() => void)[]> = {};
  ok: () => void = () => {}; bad: (e: unknown) => void = () => {};
  constructor() { imgs.push(this); }
  addEventListener(t: string, f: () => void) { (this.ls[t] ??= []).push(f); }
  fire(t: 'load' | 'error') { for (const f of this.ls[t] ?? []) f(); }
  decode() { return new Promise<void>((res, rej) => { this.ok = res; this.bad = rej; }); }
}
class FakeVid {
  muted = false; playsInline = false; preload = ''; paused = true; attrs: Record<string, string> = {};
  ls: Record<string, (() => void)[]> = {};
  constructor() { vids.push(this); }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  removeAttribute(k: string) { delete this.attrs[k]; }
  loads = 0;
  load() { this.loads += 1; }
  set src(v: string) { this.attrs.src = v; }
  get src() { return this.attrs.src ?? ''; }
  addEventListener(t: string, f: () => void) { (this.ls[t] ??= []).push(f); }
  removeEventListener(t: string, f: () => void) { this.ls[t] = (this.ls[t] ?? []).filter((g) => g !== f); }
  fire(t: string) { for (const f of [...(this.ls[t] ?? [])]) f(); }
  play() { this.paused = false; return refuseNext ? Promise.reject(Object.assign(new Error('no gesture'), { name: 'NotAllowedError' })) : Promise.resolve(); }
  pause() { this.paused = true; }
}
const listening = (v: FakeVid) => Object.values(v.ls).flat().length;
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const flush = () => new Promise((r) => setTimeout(r, 0));
const load = async () => {
  vi.resetModules();
  const pre = await import('../src/shell/preload');
  const auto = await import('../src/lib/autoplay');
  return { ...pre, auto };
};

beforeEach(() => {
  imgs = []; vids = []; links = []; refuseNext = false;
  vi.stubGlobal('Image', FakeImg);
  vi.stubGlobal('document', { createElement: (t: string) => (t === 'video' ? new FakeVid() : { rel: '', href: '' }), head: { append: (l: { rel: string; href: string }) => links.push(l) } });
  vi.stubGlobal('window', {});
  vi.stubGlobal('sessionStorage', memory());
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('the preload task', () => {
  it('counts every file but never the connections, opens them, and ends when the last file has answered', async () => {
    const { preloadTask, preloadReading } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [
      { kind: 'image', url: '/a.jpg', decode: true },
      { kind: 'image', url: '/b.jpg' },
      { kind: 'connect', origin: 'https://www.youtube-nocookie.com' },
    ]);
    let ended = false;
    void t.run().then(() => { ended = true; });
    await flush();
    expect(t.count!()).toEqual({ done: 0, total: 2, released: false });
    expect(links).toEqual([{ rel: 'preconnect', href: 'https://www.youtube-nocookie.com' }]);
    imgs.find((i) => i.src === '/a.jpg')!.ok();
    await flush();
    expect(t.count!().done).toBe(1);
    expect(ended).toBe(false);
    imgs.find((i) => i.src === '/b.jpg')!.fire('error'); // (a file that does not come is counted, never a failure)
    await flush();
    expect(ended).toBe(true);
    expect(preloadReading()).toMatchObject({ ran: true, done: 2, total: 2, releasedAt: null });
  });
  it('never rejects: a list that throws ends at once with nothing counted', async () => {
    const { preloadTask } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => { throw new Error('no manifest'); });
    await expect(t.run()).resolves.toBeUndefined();
    expect(t.count!()).toEqual({ done: 0, total: 0, released: false });
  });
  it('released by the screen: ends at once, files still out, the count standing as it was, and the reading says when', async () => {
    const { preloadTask, preloadReading } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'image', url: '/a.jpg' }]);
    let ended = false;
    void t.run().then(() => { ended = true; });
    await flush();
    t.release!();
    await flush();
    expect(ended).toBe(true);
    imgs[0].fire('load'); // (a file that comes after the page opened changes no count)
    await flush();
    expect(t.count!()).toEqual({ done: 0, total: 1, released: true });
    expect(preloadReading()!.releasedAt).not.toBeNull();
  });
  it('a reading before the task ran says so (Back, Forward, ?boot=quick)', async () => {
    const { preloadTask, preloadReading } = await load();
    preloadTask('PRELOAD PAGE MEDIA', () => []);
    expect(preloadReading()).toMatchObject({ ran: false });
  });
  it('a video is started muted and inline, paused at its first frame, its listeners taken off, and handed to the page once', async () => {
    const { preloadTask, preloadReading, takeVideo } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4' }]);
    void t.run();
    await flush();
    const v = vids[0];
    expect([v.muted, v.playsInline, v.preload, v.getAttribute('src'), v.getAttribute('playsinline')]).toEqual([true, true, 'auto', '/loop.mp4', '']);
    v.fire('playing');
    await flush();
    expect(v.paused).toBe(true);
    expect(listening(v)).toBe(0); // (the page's own play and pause are its own from here)
    expect(preloadReading()!.loop).toBe('ready');
    expect(takeVideo('/loop.mp4')).toBe(v);
    expect(takeVideo('/loop.mp4')).toBeNull();
  });
  it("the page's own element is started in place and never handed out", async () => {
    const { preloadTask, takeVideo } = await load();
    const el = new FakeVid() as unknown as HTMLVideoElement;
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4', el }]);
    void t.run();
    await flush();
    expect(vids.length).toBe(1);
    expect(el.getAttribute('src')).toBe('/loop.mp4');
    expect(takeVideo('/loop.mp4')).toBeNull();
  });
  it('a refused play (iOS Low Power Mode): noted for the visit, the file fetched as a picture instead, and nothing of the preload left on the video', async () => {
    refuseNext = true;
    const { preloadTask, preloadReading, auto } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4' }]);
    void t.run();
    await flush();
    expect(auto.autoplayRefused()).toBe(true);
    const v = vids[0];
    expect(listening(v)).toBe(0);
    v.paused = false;
    v.fire('playing'); // (the visitor's touch starts it later: the preload never pauses it)
    expect(v.paused).toBe(false);
    imgs.find((i) => i.src === '/loop.mp4')!.fire('load');
    await flush();
    expect(preloadReading()!.loop).toBe('picture');
  });
  it('a video that fails takes its listeners off too (the page tries the next name on the same element)', async () => {
    const { preloadTask, preloadReading } = await load();
    const el = new FakeVid() as unknown as HTMLVideoElement;
    void preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4', el }]).run();
    await flush();
    const v = el as unknown as FakeVid;
    v.fire('error');
    await flush();
    expect(listening(v)).toBe(0);
    expect(preloadReading()!.loop).toBe('not-ready');
  });
  it("released at the cap: every video's listeners come off, and a list that comes after the release starts nothing", async () => {
    const { preloadTask } = await load();
    const el = new FakeVid() as unknown as HTMLVideoElement;
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4', el }]);
    void t.run();
    await flush();
    t.release!();
    const v = el as unknown as FakeVid;
    expect(listening(v)).toBe(0);
    v.fire('playing');
    expect(v.paused).toBe(false); // (its play() set it going; nothing of the preload paused it)
    let give: (l: PreloadItem[]) => void = () => {};
    const late = preloadTask('PRELOAD PAGE MEDIA', () => new Promise<PreloadItem[]>((r) => { give = r; }));
    void late.run();
    await flush();
    late.release!();
    give([{ kind: 'video', url: '/late.mp4' }, { kind: 'image', url: '/late.jpg' }]);
    await flush();
    expect(vids.length).toBe(1);
    expect(imgs.length).toBe(0);
  });
  it('a list item that throws as it is started ends the task, never a failure', async () => {
    const { preloadTask } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'module', load: () => { throw new Error('sync'); } }]);
    await expect(t.run()).resolves.toBeUndefined();
  });
  it('a refusal that comes after the release is noted, and fetches nothing', async () => {
    const { preloadTask, auto } = await load();
    const v = new FakeVid();
    let refuse = () => {};
    v.play = () => new Promise<void>((_, rej) => { refuse = () => rej(Object.assign(new Error('no gesture'), { name: 'NotAllowedError' })); });
    const el = v as unknown as HTMLVideoElement;
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4', el }]);
    void t.run();
    await flush();
    t.release!();
    refuse();
    await flush();
    expect(auto.autoplayRefused()).toBe(true);
    expect(imgs.length).toBe(0);
  });
  it('a video the preload made that failed is never handed to the page', async () => {
    const { preloadTask, takeVideo } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4' }]);
    void t.run();
    await flush();
    vids[0].fire('error');
    await flush();
    expect(takeVideo('/loop.mp4')).toBeNull();
  });
  it('a video the preload made whose play was refused is never handed to the page, and its download is stopped', async () => {
    refuseNext = true;
    const { preloadTask, takeVideo } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4' }]);
    void t.run();
    await flush();
    expect(takeVideo('/loop.mp4')).toBeNull(); // (the homepage's reel makes its own and asks the battery saver itself)
    expect(vids[0].getAttribute('src')).toBeNull();
    expect(vids[0].loads).toBe(1);
  });
  it("a refused play on the page's own element leaves the element as it stands", async () => {
    refuseNext = true;
    const { preloadTask } = await load();
    const el = new FakeVid();
    void preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4', el: el as unknown as HTMLVideoElement }]).run();
    await flush();
    expect(el.getAttribute('src')).toBe('/loop.mp4');
    expect(el.loads).toBe(0);
  });
  it('the first screen first: a later image starts only once every earlier item has answered', async () => {
    const { preloadTask } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4' }, { kind: 'image', url: '/still.jpg', later: true }]);
    void t.run();
    await flush();
    expect(imgs.length).toBe(0); // (the still waits: the top loop has the line to itself)
    expect(t.count!()).toEqual({ done: 0, total: 2, released: false }); // (the count names the later one from the start)
    vids[0].fire('playing');
    await flush();
    expect(imgs.map((i) => i.src)).toEqual(['/still.jpg']);
    expect(t.count!()).toEqual({ done: 1, total: 2, released: false });
  });
  it('released before the first screen answered: no later item ever starts', async () => {
    const { preloadTask } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4' }, { kind: 'image', url: '/still.jpg', later: true }]);
    let ended = false;
    void t.run().then(() => { ended = true; });
    await flush();
    t.release!();
    vids[0].fire('playing');
    await flush();
    expect(ended).toBe(true);
    expect(imgs.length).toBe(0); // (the page's own lazy stills take over)
  });
  it('only later items (and connections, which hold nothing back): they start at once', async () => {
    const { preloadTask } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [
      { kind: 'connect', origin: 'https://www.youtube-nocookie.com' },
      { kind: 'image', url: '/a.jpg', later: true },
      { kind: 'image', url: '/b.jpg', later: true },
    ]);
    let ended = false;
    void t.run().then(() => { ended = true; });
    await flush();
    expect(imgs.map((i) => i.src)).toEqual(['/a.jpg', '/b.jpg']);
    for (const i of imgs) i.fire('load');
    await flush();
    expect(ended).toBe(true);
    expect(t.count!()).toEqual({ done: 2, total: 2, released: false });
  });
  it('a visit already refused goes straight to the picture: no video is made', async () => {
    const { preloadTask, auto } = await load();
    auto.noteRefusal();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'video', url: '/loop.mp4' }]);
    void t.run();
    await flush();
    expect(vids.length).toBe(0);
    expect(imgs.map((i) => i.src)).toEqual(['/loop.mp4']);
  });
  it('a module is imported and counted; one that fails is counted too', async () => {
    const { preloadTask } = await load();
    const t = preloadTask('PRELOAD PAGE MEDIA', () => [{ kind: 'module', load: () => Promise.resolve({}) }, { kind: 'module', load: () => Promise.reject(new Error('404')) }]);
    await t.run();
    expect(t.count!()).toEqual({ done: 2, total: 2, released: false });
  });
});
