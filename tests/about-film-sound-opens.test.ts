/** ABOUT IS HEARD AS IT APPEARS (owner, 2026-12-31: "the moment our About page spring up, i want SFX playing immediately"). sound.ts with a desk that only writes
 *  down what it is told: what is ready under the loading screen, when the first sound comes, and what a visitor's press during that screen does. */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openEars } from '../src/about/film/heard';
import { LAST, LOOPS, opensWith, type Cue, type Loop } from '../src/about/film/sound-mix';
import { FACTS_AT } from '../src/about/film/facts-ride';
import { SOUNDS } from '../src/about/film/sound-map';

const told: string[] = [], given: string[] = [], asked: string[] = [];
let bad: ReadonlySet<string> = new Set(), weak = false, saves = false, leaves = false;
vi.mock('../src/lib/transitions', () => ({ isLeaving: () => leaves }));
vi.mock('../src/lib/quality', () => ({ quality: { expects: () => (weak ? 0 : 2), tier: () => 2 }, dataSaver: () => saves }));
vi.mock('../src/about/film/sound-desk', () => ({
  Desk: class {
    wantsSpace = false;
    constructor(_ctx: unknown, _out: unknown, _files: unknown, means: { plain: boolean }) { told.push(means.plain ? 'made plain' : 'made'); }
    give(n: string) { given.push(n); }
    start(secs: number) { told.push(`start ${secs}`); }
    press() { return true; } mosh() { told.push('mosh'); return 13; }
    stop(secs: number) { told.push(`stop ${secs}`); } tick() { told.push('tick'); } take() { return true; } go() { told.push('go'); } arrive() {} words() {} unplug() {} free() { told.push('free'); }
  },
}));

const settle = async () => { for (let i = 0; i < 60; i++) await Promise.resolve(); };
let ctx: { state: string; dispatchEvent(e: Event): boolean } | null = null, opens = 'running';
const node = () => ({ gain: { value: 1 }, fftSize: 0, connect: (n: unknown) => n, disconnect() {} });
async function open(at = 0, after?: Promise<void>) {
  const { openSound } = await import('../src/about/film/sound'), { sound } = await import('../src/lib/sound');
  let drawn: ReturnType<typeof openEars> | null = null;
  const heard = openSound(() => drawn, { calm: false, at, after });
  return { heard, sound, draw: () => { drawn = { ...openEars(), place: at }; } };
}
beforeEach(() => {
  vi.resetModules(); vi.useFakeTimers();
  told.length = given.length = asked.length = 0; bad = new Set(); weak = saves = leaves = false; ctx = null; opens = 'running';
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  vi.stubGlobal('navigator', { maxTouchPoints: 0 });
  vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false }));
  vi.stubGlobal('window', Object.assign(new EventTarget(), { setTimeout, setInterval, clearTimeout, clearInterval }));
  vi.stubGlobal('AudioContext', class extends EventTarget { state = opens; destination = {}; constructor() { super(); ctx = this; } createGain = node; createAnalyser = node; resume() { this.state = 'running'; this.dispatchEvent(new Event('statechange')); return Promise.resolve(); } });
  vi.stubGlobal('OfflineAudioContext', class { decodeAudioData = async () => ({}); });
  vi.stubGlobal('fetch', async (u: string) => { const n = /sound\/(.+)\.m4a/.exec(u)![1]; asked.push(n); return { ok: !bad.has(n), status: 404, arrayBuffer: async () => new ArrayBuffer(8) }; });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('what the film opens with', () => {
  it('every bed that is heard there and the wheels; at the letters\' scene and at the signal what comes there at once too', () => {
    expect(opensWith(0, false)).toEqual(['space', 'wind', 'gusts', 'hole', 'hole-deep', 'him', 'mass', 'train', 'city', 'house', 'holo', 'knock-a', 'knock-b']);
    expect(opensWith(2, false)).toContain('r-grade');
    expect(opensWith(FACTS_AT, false)).toEqual(expect.arrayContaining(['line-fly', 'aura', 'wind']));
    expect(opensWith(LAST, false)).toEqual(expect.arrayContaining(['press', 'fly', 'mosh', 'wind']));
    for (const n of ['city', 'house']) expect(opensWith(0, true)).not.toContain(n);
  });
  it('little enough for the loading screen: under 2.6 MB wherever it opens', () => {
    const mb = (names: (Loop | Cue)[]) => names.reduce((s, n) => s + readFileSync(`public/content/film/sound/${n}.m4a`).length, 0) / 1e6;
    for (let p = 0; p <= LAST; p++) expect(mb(opensWith(p, false)), `at stop ${p}`).toBeLessThan(2.6);
  });
});

describe('under the loading screen', () => {
  it('all of it is asked for in one go, unpacked and given to a desk that is laid out, and nothing is heard', async () => {
    const { heard } = await open();
    expect(told).toEqual(['made']);
    await settle(); await heard.ready;
    expect(asked.slice(0, 13)).toEqual(opensWith(0, false));
    expect(given.sort()).toEqual([...opensWith(0, false)].sort());
    await vi.advanceTimersByTimeAsync(3000);
    expect(told).toEqual(['made']); // (the rest of the files comes meanwhile, one after the other)
    expect(asked.length).toBeGreaterThan(opensWith(0, false).length);
  });
  it('THE PICTURE COMES FIRST: not a sound is asked for before its pictures have come (on a slow line they held the film up until it was given up), then four at a time', async () => {
    let come = (): void => {};
    vi.stubGlobal('fetch', (u: string) => { asked.push(/sound\/(.+)\.m4a/.exec(u)![1]); return new Promise(() => {}); });
    await open(0, new Promise<void>((ok) => { come = ok; })); await settle();
    expect(told).toEqual(['made']); expect(asked).toEqual([]);
    come(); await settle();
    expect(asked).toEqual(opensWith(0, false).slice(0, 4));
  });
  it('the film appears: heard in that same moment, up within a third of a second, not after a timer', async () => {
    const { heard, draw } = await open();
    await settle(); draw(); heard.lift();
    expect(told).toEqual(['made', 'start 0.3', 'tick']);
    expect(heard.awake).toBe(true);
  });
  it('never before a picture of the film is drawn: until then nobody knows where anything stands', async () => {
    const { heard, draw } = await open();
    await settle(); heard.lift();
    expect(told).toEqual(['made']);
    draw(); await vi.advanceTimersByTimeAsync(70);
    expect(told.slice(0, 2)).toEqual(['made', 'start 0.3']);
  });
  it('it opens where the visitor left it: the sounds of that stop', async () => {
    await (await open(3)).heard.ready;
    expect(asked.slice(0, opensWith(3, false).length)).toEqual(opensWith(3, false));
    expect(asked).toContain('r-cut');
  });
  it('a file that does not come, or none: the screen is not held, the rest is heard', async () => {
    bad = new Set(['wind']);
    const { heard, draw } = await open();
    await settle(); await heard.ready; draw(); heard.lift();
    expect(given).not.toContain('wind'); expect(heard.awake).toBe(true);
  });
  it('a visitor who saves data, and SFX off: nothing is fetched, nothing is waited for', async () => {
    saves = true;
    const { heard } = await open();
    await heard.ready;
    expect(asked).toEqual([]); expect(told).toEqual([]);
  });
  it('a machine that the site calls weak has the plain desk, though the page\'s level is not read yet', async () => {
    weak = true;
    await (await open()).heard.ready;
    expect(told).toEqual(['made plain']); expect(asked.slice(0, opensWith(0, true, true).length)).toEqual(opensWith(0, true, true));
  });
  it('opened in a tab nobody looks at: nothing is fetched or waited for; looked at, it is all there at once', async () => {
    (document as unknown as { hidden: boolean }).hidden = true;
    const { heard, draw } = await open();
    await heard.ready; draw(); heard.lift(); await vi.advanceTimersByTimeAsync(1000);
    expect(asked).toEqual([]); expect(told.filter((t) => /start/.test(t))).toEqual([]);
    (document as unknown as { hidden: boolean }).hidden = false; document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(140);
    expect(asked.slice(0, 13)).toEqual(opensWith(0, false));
    expect(heard.awake).toBe(true);
  });
  it('the film does not open after all: everything is let go, and nobody waits', async () => {
    const { heard } = await open();
    heard.destroy(); await heard.ready;
    expect(told).toEqual(['made', 'free']);
    heard.lift();
    expect(heard.awake).toBe(false);
  });
});

describe('where the browser waits for a hand (opened by its address, reloaded, Safari)', () => {
  it('silent until the first press, and then heard as it wakes, not at the next look', async () => {
    opens = 'suspended';
    const { heard, sound, draw } = await open();
    sound.listen(); await settle(); draw(); heard.lift();
    expect(told).toEqual(['made']);
    (window as unknown as EventTarget).dispatchEvent(new Event('pointerdown'));
    expect(ctx!.state).toBe('running');
    expect(told).toEqual(['made', 'start 0.3', 'tick']);
  });
  it('a press during the loading screen counts: the film is heard as it appears', async () => {
    opens = 'suspended';
    const { heard, sound, draw } = await open();
    sound.listen();
    (window as unknown as EventTarget).dispatchEvent(new Event('pointerdown'));
    await settle();
    expect(told).toEqual(['made']);
    draw(); heard.lift();
    expect(told).toEqual(['made', 'start 0.3', 'tick']);
  });
});

// (owner, 2026-12-31, of the end of the way into CONTACT: "a more gradual end rather than abrupt cut")
describe('the last sound fades over CONTACT', () => {
  const over = async () => {
    const o = await open(LAST); await settle(); o.draw(); o.heard.lift(); await vi.advanceTimersByTimeAsync(200); o.heard.press(); await vi.advanceTimersByTimeAsync(5200);
    told.length = asked.length = 0; o.heard.mosh(); return o;
  };
  const doc = () => document as unknown as { hidden: boolean };
  it('to its own end, untouched, and all the rest was let go as it began: nothing is fetched again', async () => {
    const { heard } = await over();
    await vi.advanceTimersByTimeAsync(12900); expect(told).toEqual(['mosh']); expect(asked).toEqual([]); expect(heard.awake).toBe(false);
    document.dispatchEvent(new Event('visibilitychange')); await settle(); expect(asked, 'a look at the page asks for nothing').toEqual([]);
    await vi.advanceTimersByTimeAsync(300); expect(told).toEqual(['mosh', 'free']);
  });
  it.each([
    ['the tab is hidden', () => { doc().hidden = true; document.dispatchEvent(new Event('visibilitychange')); }],
    ['CONTACT is left by a link: under the wipe, before the page goes', () => { leaves = true; }],
  ])('ends softly and soon when %s', async (_, end) => {
    await over(); await vi.advanceTimersByTimeAsync(3000); end();
    await vi.advanceTimersByTimeAsync(80); expect(told.slice(0, 2)).toEqual(['mosh', 'stop 0.3']); expect(told).not.toContain('free');
    await vi.advanceTimersByTimeAsync(600); expect(told.at(-1)).toBe('free');
  });
  it('ends softly with the SFX switch', async () => {
    const { sound } = await over(); sound.enabled = false;
    await vi.advanceTimersByTimeAsync(80); expect(told.slice(0, 2)).toEqual(['mosh', 'stop 0.3']); await vi.advanceTimersByTimeAsync(600); expect(told.at(-1)).toBe('free');
  });
  it('the film itself, left by a link, goes down under the wipe too, once, and is back if the page never went', async () => {
    const o = await open(); await settle(); o.draw(); o.heard.lift(); await vi.advanceTimersByTimeAsync(200); told.length = 0; leaves = true;
    await vi.advanceTimersByTimeAsync(400); expect(told.filter((t) => /stop/.test(t))).toEqual(['stop 0.3']); leaves = false;
    await vi.advanceTimersByTimeAsync(4200); expect(told).toContain('start 0.3');
  });
});

describe('the page', () => {
  const about = readFileSync('src/pages/about.ts', 'utf8');
  it('hears the visitor from its first moment, and its loading screen waits for the sound as for the picture', () => {
    expect(about).toContain('sound.listen()');
    expect(about.indexOf('sound.listen()')).toBeLessThan(about.indexOf('startPage('));
    expect(about.slice(about.indexOf("preloadTask('PRELOAD PAGE MEDIA'"))).toContain('m.warmHearing()');
  });
  it('every bed the first scene has is a file', () => { for (const n of opensWith(0, false)) expect(SOUNDS[n], n).toBeTruthy(); expect(LOOPS.length).toBeGreaterThan(10); });
});
