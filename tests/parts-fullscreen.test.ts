import { afterEach, describe, expect, it, vi } from 'vitest';
import { linkParts } from '../src/project/parts';

// A film in parts (the owner, 2026-09-28, GALAXY Z FOLD 8 ULTRA: "one watch will spawn two embed YouTube videos at
// once, on the same row together") is one programme: a part that ends starts the next. Each part's bar puts that part's
// own root in fullscreen (project/player-bar.ts), so the next part stands OUTSIDE a fullscreen given to the part that
// ended. Left there, the visitor watched the finished part and heard the next one start behind it. So the page leaves
// fullscreen first and then asks the next part to play; going fullscreen on the next part needs the visitor's own press.
// Headless Chrome refuses element fullscreen, so the page's side is read here on a stand-in of the document: the real
// linkParts, fake players and a fake fullscreen.

const YT = 'https://www.youtube-nocookie.com';
const PLAYING = { event: 'onStateChange', info: 1 };
// (the end arrives twice: once in an info delivery, once as a state change)
const ENDED_INFO = { event: 'infoDelivery', info: { playerState: 0, currentTime: 24 } };
const ENDED = { event: 'onStateChange', info: 0 };

type Box = { contains(n: unknown): boolean };

interface Stage {
  /** what happened, in order: 'exit' for a call to leave fullscreen, '<func> <part>' for a command sent to a part */
  log: string[];
  frames: HTMLIFrameElement[];
  /** a part's player says something to the page (parts counted from 0) */
  say(part: number, data: unknown): void;
  /** give the screen to an element, or take it back (null) */
  full(box: Box | null): void;
  /** the root of part `k`'s site player: it holds that part's frame and no other */
  root(k: number): Box;
}

function stage(opts: { webkit?: boolean; exit?: 'throws' | 'rejects' } = {}): Stage {
  const log: string[] = [];
  const frames = Array.from({ length: 2 }, (_, k) => {
    const frame = {
      contentWindow: {
        postMessage: (msg: string) => {
          const m = JSON.parse(msg) as { event?: string; func?: string };
          if (m.event === 'command') log.push(`${m.func} ${k + 1}`);
        },
      },
      addEventListener: () => {},
      // (a node holds itself, as the DOM's contains says: YouTube's own button puts the frame itself in fullscreen)
      contains: (n: unknown) => n === frame,
    };
    return frame as unknown as HTMLIFrameElement;
  });
  let onMessage: ((e: MessageEvent) => void) | null = null;
  vi.stubGlobal('window', {
    addEventListener: (type: string, cb: (e: MessageEvent) => void) => {
      if (type === 'message') onMessage = cb;
    },
    removeEventListener: () => {},
    setTimeout: () => 0,
  });
  // The document speaks a browser's own names, or only the webkit names of an older iPad Safari. A call that is not
  // made on the document itself fails as it does in a browser, and a real exit is not immediate: the element stays in
  // fullscreen until the browser has left it.
  const doc: Record<string, unknown> = { hidden: false };
  const leave = function (this: unknown): Promise<void> {
    if (this !== doc) throw new TypeError('Illegal invocation');
    log.push('exit');
    if (opts.exit === 'throws') throw new TypeError('not allowed');
    return opts.exit === 'rejects' ? Promise.reject(new TypeError('not granted')) : Promise.resolve();
  };
  const fullName = opts.webkit ? 'webkitFullscreenElement' : 'fullscreenElement';
  doc[fullName] = null;
  doc[opts.webkit ? 'webkitExitFullscreen' : 'exitFullscreen'] = leave;
  vi.stubGlobal('document', doc);
  linkParts(frames);
  return {
    log,
    frames,
    say: (part, data) => onMessage?.({ source: frames[part].contentWindow, origin: YT, data: JSON.stringify(data) } as unknown as MessageEvent),
    full: (box) => {
      doc[fullName] = box;
    },
    root: (k) => ({ contains: (n) => n === frames[k] }),
  };
}

/** Part `k` ends (both messages); returns what the page did about it. */
function ending(s: Stage, k: number): string[] {
  const at = s.log.length;
  s.say(k, ENDED_INFO);
  s.say(k, ENDED);
  return s.log.slice(at);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a part that ends in fullscreen hands the screen back before the next part plays', () => {
  it("part 1 ends in its bar's fullscreen: the page leaves fullscreen once, then asks part 2 to play", () => {
    const s = stage();
    s.say(0, PLAYING);
    s.full(s.root(0));
    expect(ending(s, 0)).toEqual(['exit', 'playVideo 2', 'playVideo 2']);
  });

  it('a part played again and ending again in fullscreen leaves it again (each change into ended, not once a visit)', () => {
    const s = stage();
    s.say(0, PLAYING);
    s.full(s.root(0));
    ending(s, 0);
    s.full(null); // (the browser has left it)
    s.full(s.root(0)); // the visitor's FULLSCREEN again, then PLAY AGAIN
    s.say(0, PLAYING);
    expect(ending(s, 0)).toEqual(['exit', 'playVideo 2', 'playVideo 2']);
  });

  it("the frame itself in fullscreen (YouTube's own button) is left too", () => {
    const s = stage();
    s.say(0, PLAYING);
    s.full(s.frames[0] as unknown as Box);
    expect(ending(s, 0)).toEqual(['exit', 'playVideo 2', 'playVideo 2']);
  });

  it("an iPad's Safari that knows only the webkit names leaves it the same way", () => {
    const s = stage({ webkit: true });
    s.say(0, PLAYING);
    s.full(s.root(0));
    expect(ending(s, 0)).toEqual(['exit', 'playVideo 2', 'playVideo 2']);
  });

  it('a browser that refuses the exit never stops the hand-over: thrown or rejected, part 2 is still asked to play', async () => {
    for (const exit of ['throws', 'rejects'] as const) {
      const s = stage({ exit });
      s.say(0, PLAYING);
      s.full(s.root(0));
      expect(ending(s, 0)).toEqual(['exit', 'playVideo 2', 'playVideo 2']);
      vi.unstubAllGlobals();
    }
    // (a rejection nobody caught would fail the run here)
    await new Promise((r) => setTimeout(r, 0));
  });
});

describe('the hand-over stays as it was everywhere else', () => {
  it('nothing in fullscreen: no exit, part 2 is asked to play', () => {
    const s = stage();
    s.say(0, PLAYING);
    expect(ending(s, 0)).toEqual(['playVideo 2', 'playVideo 2']);
  });

  it('the last part ending in fullscreen keeps it and starts nothing', () => {
    const s = stage();
    s.say(1, PLAYING);
    s.full(s.root(1));
    expect(ending(s, 1)).toEqual([]);
  });

  it('a fullscreen that holds both parts is kept: the next part plays inside it', () => {
    const s = stage();
    s.say(0, PLAYING);
    s.full({ contains: (n) => s.frames.includes(n as HTMLIFrameElement) });
    expect(ending(s, 0)).toEqual(['playVideo 2', 'playVideo 2']);
  });

  it("the next part's own root in fullscreen is kept: the part that ended stands outside it", () => {
    const s = stage();
    s.say(0, PLAYING);
    s.full(s.root(1));
    expect(ending(s, 0)).toEqual(['playVideo 2', 'playVideo 2']);
  });
});
