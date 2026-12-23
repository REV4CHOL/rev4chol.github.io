import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { heldBy, reelLine } from '../src/lib/readout';
import { fingerLands } from '../src/works/reel';

// THE STRIP IS NEVER LEFT DEAD (owner, 2026-12-23, on an iPhone: "The conveyor belt freeze"; asked which: "Dead: no
// roll, no drag"). One finger's lift that never reached the strip's own listener left it held for the page's life. What a
// browser does with the listeners is played on a build (the visit tool's ph-zoom journeys); Safari cannot be run here.

const view = readFileSync('src/works/reel-view.ts', 'utf8').replace(/\r\n/g, '\n');
const css = readFileSync('src/styles/components.css', 'utf8').replace(/\r\n/g, '\n');

describe('a finger lands on the strip or its rail (works/reel.ts: fingerLands)', () => {
  it('a first finger starts', () => { expect(fingerLands(false, true)).toBe('start'); });
  it('a first finger while one is on record takes over: the one on record lifted, and the page never heard', () => {
    expect(fingerLands(true, true)).toBe('takeover');
  });
  it('a second finger is never the strip\'s', () => {
    expect(fingerLands(true, false)).toBe('ignore');
    expect(fingerLands(false, false)).toBe('ignore');
  });
});

describe('the strip lets the finger go (works/reel-view.ts)', () => {
  it('in one place: no other line clears what the finger holds', () => {
    expect(view.match(/\bpointer = null;/g)).toHaveLength(1);
    expect(view.match(/\btouching = false;/g)).toHaveLength(1);
    expect(view.match(/\bscrubbing = false;/g)).toHaveLength(1);
  });
  it('on a lift wherever it arrives, a last finger off the screen, a lost capture, and the page or the strip going', () => {
    for (const t of ['pointerup', 'pointercancel']) expect(view).toContain(`window.addEventListener('${t}', strayLift, true);`);
    for (const t of ['touchend', 'touchcancel']) expect(view).toContain(`window.addEventListener('${t}', lastLift, { capture: true, passive: true });`);
    expect(view).toContain("document.addEventListener('lostpointercapture',");
    expect(view).toContain("window.addEventListener('pagehide', () => heal());");
    expect(view).toContain('if (document.hidden) { heal(); hold();');
    expect(view).toContain('if (p) { heal(); hold();');
    expect(view.slice(view.indexOf('const show = (key: ChannelKey) => {')).slice(0, 200)).toContain('heal();');
  });
  it('never on a clock: a finger held still holds the strip as long as it is down', () => {
    const at = view.indexOf('/* ------------------------------------------------------------ the finger -- */');
    expect(at).toBeGreaterThan(0);
    expect(view.slice(at, view.indexOf("root.addEventListener('click'", at))).not.toMatch(/setTimeout|setInterval/);
  });
  it('a finger takes the strip from the keyboard, on the strip and on the rail', () => {
    expect(view.match(/pinned = false; \/\/ \(a finger takes the strip from the keyboard/g)).toHaveLength(1);
    expect(view.match(/if \(!land\(e\)\) return;/g)).toHaveLength(2);
  });
  it("a finger's target is the pane, never a picture the plan may take away under it", () => {
    expect(css).toContain('\n.rl-poster, .rl-loop { pointer-events: none; }');
  });
  it("the words' band is read off the strip, which the page's zoom does not shrink", () => {
    expect(view).toContain('bandBottom = (strip.ol.clientHeight || window.innerHeight) - foot.offsetHeight;');
  });
});

describe('the readout says what holds the strip', () => {
  const free = { rolling: false, touching: false, pinned: false, parked: false, calm: false };
  const line = { mode: 'video' as const, loaded: 4, playing: 3, rolling: false, pin: null };
  it('names it, the outermost first; a coast is nobody\'s', () => {
    expect(heldBy(free)).toBeNull();
    expect(heldBy({ ...free, touching: true })).toBe('A FINGER');
    expect(heldBy({ ...free, pinned: true })).toBe('FOCUS');
    expect(heldBy({ ...free, calm: true })).toBe('CALM');
    expect(heldBy({ ...free, parked: true, pinned: true, calm: true })).toBe('THE LIST');
    expect(heldBy({ ...free, touching: true, pinned: true, calm: true })).toBe('A FINGER');
    expect(heldBy({ ...free, rolling: true, calm: true })).toBeNull();
  });
  it('the REEL line carries it, and the lifts that had to be healed', () => {
    expect(reelLine({ ...line, held: 'A FINGER', lost: 0 })).toBe('REEL       VIDEO LOOPS · 4 LOADED · 3 PLAYING · HELD BY A FINGER');
    expect(reelLine({ ...line, held: null, lost: 2 })).toBe('REEL       VIDEO LOOPS · 4 LOADED · 3 PLAYING · BY HAND · LIFTS LOST 2');
    expect(reelLine({ ...line, rolling: true, held: null, lost: 1, pin: 'one' })).toBe('REEL       VIDEO LOOPS · 4 LOADED · 3 PLAYING · ROLLING · LIFTS LOST 1 · LOOPS PINNED ONE');
  });
  it('and the page\'s own zoom, however small: a page at 1.03 looks like one at 1', () => {
    expect(reelLine({ ...line, rolling: true, held: null, zoom: 1.034 })).toBe('REEL       VIDEO LOOPS · 4 LOADED · 3 PLAYING · ROLLING · PAGE ZOOMED 1.03');
    expect(reelLine({ ...line, rolling: true, held: null, zoom: 1.01 })).toBe('REEL       VIDEO LOOPS · 4 LOADED · 3 PLAYING · ROLLING');
    expect(view).toContain('zoom: pageScale() })');
  });
});
