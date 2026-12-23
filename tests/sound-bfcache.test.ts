import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// THE MEDIA ROUTE AND THE BACK/FORWARD CACHE (the review's runtime sweep, 2026-12-08). On a touch screen the effects
// leave through a MediaStream-fed <audio> element: on iOS bare ctx.destination is "sound effects" and the ringer switch
// mutes it, while an element is media. But the stream's live track kept every touch page out of Chrome's back/forward
// cache (`PageSupportNeeded:LiveMediaStreamTrack` on 3 of 3 Backs as a phone and as an iPad), so every Back loaded the
// page afresh. The page now lets the track go as it leaves and builds the route again inside the next gesture: the
// element is still played only inside a gesture. A computer's direct route is untouched.

/* ---------- a small stand-in for the page and its audio (the tests run in node) */

/** Whether the code runs inside a gesture's dispatch: an element's play() notes it. */
let inGesture = false;

class FakeNode {
  out: unknown[] = [];
  connect<T>(n: T): T { this.out.push(n); return n; }
  disconnect(n?: unknown): void { this.out = n === undefined ? [] : this.out.filter((o) => o !== n); }
}
class FakeTrack {
  readyState: 'live' | 'ended' = 'live';
  stop(): void { this.readyState = 'ended'; }
}
class FakeStreamOut extends FakeNode {
  track = new FakeTrack();
  stream = { getTracks: () => [this.track] };
}
class FakeAudio {
  srcObject: unknown = null;
  paused = true;
  playsInline = false;
  attrs: Record<string, string> = {};
  /** One entry per play(): whether it was called inside a gesture. */
  plays: boolean[] = [];
  setAttribute(k: string, v: string): void { this.attrs[k] = v; }
  play(): Promise<void> { this.plays.push(inGesture); this.paused = false; return Promise.resolve(); }
  pause(): void { this.paused = true; }
}

/** Everything the engine made, in order: the first gain is the master bus, the first analyser its tap. */
let made: { ctxs: FakeCtx[]; gains: FakeNode[]; analysers: FakeNode[]; outs: FakeStreamOut[]; els: FakeAudio[] };

class FakeCtx extends EventTarget {
  state: AudioContextState = 'running';
  currentTime = 0;
  sampleRate = 48000;
  destination = new FakeNode();
  constructor() { super(); made.ctxs.push(this); }
  resume(): Promise<void> { this.state = 'running'; return Promise.resolve(); }
  suspend(): Promise<void> { this.state = 'suspended'; return Promise.resolve(); }
  createGain() { const g = Object.assign(new FakeNode(), { gain: { value: 1 } }); made.gains.push(g); return g; }
  createAnalyser() { const a = Object.assign(new FakeNode(), { fftSize: 2048, getByteTimeDomainData: () => {} }); made.analysers.push(a); return a; }
  createMediaStreamDestination() { const d = new FakeStreamOut(); made.outs.push(d); return d; }
}

let win: EventTarget;
let nav: EventTarget | undefined;
let doc: EventTarget & { hidden: boolean; readyState: string; createElement: (tag: string) => FakeAudio };

/** A page on a screen with this many touch points; `navigationApi` false: a browser without `window.navigation`. */
function stage(touchPoints: number, navigationApi = true): void {
  made = { ctxs: [], gains: [], analysers: [], outs: [], els: [] };
  nav = navigationApi ? new EventTarget() : undefined;
  win = Object.assign(new EventTarget(), { setTimeout: (f: () => void, ms: number) => setTimeout(f, ms) }, nav ? { navigation: nav } : {});
  doc = Object.assign(new EventTarget(), {
    hidden: false,
    readyState: 'complete',
    createElement: () => { const el = new FakeAudio(); made.els.push(el); return el; },
  });
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('navigator', { maxTouchPoints: touchPoints });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  vi.stubGlobal('AudioContext', FakeCtx);
}

/** A fresh engine (the context is the module's own, so each test loads the module again). */
async function engine() {
  vi.resetModules();
  return (await import('../src/lib/sound')).sound;
}

/** A gesture as the browser dispatches it: the engine's listeners run inside it. */
function gesture(type: 'pointerdown' | 'touchend' | 'keydown' = 'pointerdown'): void {
  inGesture = true;
  try { win.dispatchEvent(new Event(type)); } finally { inGesture = false; }
}
const pageEvent = (type: 'pagehide' | 'pageshow', persisted: boolean) => win.dispatchEvent(Object.assign(new Event(type), { persisted }));
const shown = () => { doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange')); };
/** The Navigation API's `navigate`, as the page starts a navigation. */
function navigate(url: string, more: { sameDocument?: boolean; downloadRequest?: string | null } = {}): void {
  nav!.dispatchEvent(Object.assign(new Event('navigate'), {
    destination: { url, sameDocument: more.sameDocument ?? false },
    hashChange: false,
    downloadRequest: more.downloadRequest ?? null,
  }));
}

beforeEach(() => { inGesture = false; });
afterEach(() => { vi.unstubAllGlobals(); });

describe('the media route lets its live track go as the page leaves, and comes back inside the next gesture', () => {
  it('a touch page builds its route with the context, as before, and plays the element only inside a gesture', async () => {
    stage(5);
    const sound = await engine();
    sound.init();
    expect(made.outs).toHaveLength(1);
    expect(made.els).toHaveLength(1);
    expect(made.els[0].srcObject).toBe(made.outs[0].stream);
    expect(made.els[0].attrs.playsinline).toBe('');
    expect(made.els[0].playsInline).toBe(true);
    expect(made.analysers[0].out).toEqual([made.outs[0]]); // (never the bare destination: iOS's ringer switch mutes it)
    expect(made.els[0].plays).toEqual([]);
    gesture();
    expect(made.els[0].plays).toEqual([true]);
    expect(sound.route()).toBe('media:playing');
    gesture('touchend'); // a gesture while the route stands builds nothing more
    expect(made.outs).toHaveLength(1);
    expect(made.els).toHaveLength(1);
  });

  it('every pagehide stops the live track and lets the element go (a browser without the Navigation API too)', async () => {
    stage(5, false);
    const sound = await engine();
    sound.init();
    gesture();
    pageEvent('pagehide', true);
    expect(made.outs[0].track.readyState).toBe('ended');
    expect(made.els[0].srcObject).toBeNull();
    expect(made.els[0].paused).toBe(true);
    expect(made.analysers[0].out).toEqual([]);
    expect(made.gains[0].out).toEqual([made.analysers[0]]); // (the tap stays on the bus: rvlSound.level(), CONTACT's meter)
    expect(sound.route()).toBe('media:released');
  });

  it('a page brought back from the cache builds nothing until a gesture, then a new route played inside that gesture', async () => {
    stage(5);
    const sound = await engine();
    sound.init();
    gesture();
    pageEvent('pagehide', true);
    pageEvent('pageshow', true);
    shown();
    expect(made.outs).toHaveLength(1);
    expect(made.els).toHaveLength(1);
    expect(made.els[0].plays).toEqual([true]); // (the element let go is never played again)
    gesture('touchend');
    expect(made.ctxs).toHaveLength(1); // one context for the page's life
    expect(made.outs).toHaveLength(2);
    expect(made.els).toHaveLength(2);
    const [out, el] = [made.outs[1], made.els[1]];
    expect(el.srcObject).toBe(out.stream);
    expect(el.attrs.playsinline).toBe('');
    expect(el.playsInline).toBe(true);
    expect(made.analysers[0].out).toEqual([out]);
    expect(el.plays).toEqual([true]);
    expect(sound.route()).toBe('media:playing');
  });

  it('a navigation the page starts to another document lets the track go before pagehide; one that leaves the page standing does not', async () => {
    stage(5);
    await engine().then((sound) => sound.init());
    gesture();
    navigate('https://site.example/works.html?view=list', { sameDocument: true }); // (THE LIST's own history entry)
    navigate('mailto:'); // (a mail link: the page stays)
    navigate('https://site.example/reel.zip', { downloadRequest: 'reel.zip' }); // (a download: the page stays)
    expect(made.outs[0].track.readyState).toBe('live');
    expect(made.els[0].srcObject).toBe(made.outs[0].stream);
    navigate('https://site.example/works.html');
    expect(made.outs[0].track.readyState).toBe('ended');
    expect(made.els[0].srcObject).toBeNull();
    pageEvent('pagehide', true); // (its pagehide then has nothing left to let go)
    expect(made.outs).toHaveLength(1);
  });

  it('a page without touch keeps the direct route: no stream, no element, and leaving changes nothing', async () => {
    stage(0);
    const sound = await engine();
    sound.init();
    expect(made.analysers[0].out).toEqual([made.ctxs[0].destination]);
    gesture();
    navigate('https://site.example/works.html');
    pageEvent('pagehide', true);
    pageEvent('pageshow', true);
    gesture();
    expect(made.outs).toHaveLength(0);
    expect(made.els).toHaveLength(0);
    expect(made.analysers[0].out).toEqual([made.ctxs[0].destination]);
    expect(sound.route()).toBe('direct');
  });
});

// THE INTERRUPTED CONTEXT (the review's scan, 2026-12-23): Safari gives an AudioContext the state `interrupted` (after a
// call, Siri, an alarm), which the standard lacks. The engine resumed only from `suspended`, so it could stay silent
// though SFX read ON. It now resumes from any state but `running` and `closed`.
describe('a context that is neither running nor closed is resumed', () => {
  const wake = async (state: string, how: () => void): Promise<string> => {
    stage(5);
    (await engine()).init();
    made.ctxs[0].state = state as AudioContextState;
    how();
    return made.ctxs[0].state;
  };

  it('by a gesture', async () => {
    expect(await wake('interrupted', () => gesture())).toBe('running');
    expect(await wake('suspended', () => gesture())).toBe('running');
  });

  it('as the page is shown again', async () => {
    expect(await wake('interrupted', shown)).toBe('running');
    expect(await wake('suspended', shown)).toBe('running');
  });

  it('never once closed: a closed context cannot be resumed', async () => {
    expect(await wake('closed', () => gesture())).toBe('closed');
    expect(await wake('closed', shown)).toBe('closed');
  });
});
