/** THE BREAK-THROUGH from ABOUT's film into CONTACT, played: tearing, datamosh, gaussian splats and pixels in one movement (owner, 2026-12-31: "more of a combination between
 *  glitching, datamosh, gaussian splat and pixelated"; before it, 2026-12-30: "When inside the black hole, everything datamosh into the Contact page").
 *  mosh-plan.ts says what stands where at which moment (pure), mosh-draw.ts and mosh-shaders.ts draw it; here are the glass it is drawn on, its clock, and what is done
 *  without graphics. What has come to rest is left clear: the page itself, alive, shows through it. So the end is no cut: when the last square clears there is nothing
 *  left on the glass. */
import { openDrawer, type Drawer } from './mosh-draw';
import { SECS } from './mosh-plan';
import { pictureSize, type Painted } from './paint';

export interface MoshOptions {
  /** Calls `take` in the moment `from` is whole (a WebGL canvas keeps its picture only inside the frame that drew it).
   *  Left out: it is taken at once. */
  when?: (take: () => void) => void;
}

let kept: { glass: HTMLCanvasElement; drawer: Drawer } | null = null, playing = false;

/** The glass, its programs and the plan, made ahead, as the camera comes to the last stop: a step at a time, with a frame or two of the film between them, or the film stands
 *  still for five. Never throws; a later call for the same window does nothing more, and a press in the middle of it makes the rest at once. */
export async function prepareMosh(): Promise<void> {
  try {
    const breath = (): Promise<void> => new Promise((r) => setTimeout(r, 24)), had = kept;
    kept ??= opened();
    const mine = kept;
    if (!had) await breath();
    while (mine && kept === mine && !playing && mine.drawer.plan(...pictureSize())) await breath();
  } catch (e) { console.warn('datamosh', e); let_go(); }
}
function let_go(): void { kept?.drawer.free(); kept = null; playing = false; }
function opened(): typeof kept {
  const glass = document.createElement('canvas');
  glass.setAttribute('aria-hidden', 'true');
  // (on <html>, outside the page's zoom, as the loading screen is; over the foot's readouts, 940, under the header, 950)
  glass.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;max-width:none;z-index:945;pointer-events:none';
  const drawer = openDrawer(glass);
  return drawer && { glass, drawer };
}

/** Lays the glass over the page (over all but its header), plays, and takes it away. The page must stand under it already.
 *  Never rejects: without WebGL2 of its own the last picture fades. */
export function datamosh(from: HTMLCanvasElement, to: Painted, opts: MoshOptions = {}): Promise<void> {
  const when = opts.when ?? ((take) => take());
  if (kept?.drawer.lost()) let_go();
  playing = true;
  try { kept ??= opened(); } catch (e) { console.warn('datamosh', e); let_go(); }
  if (!kept) return fade(from, to, when);
  const { glass, drawer } = kept;
  return new Promise((done) => when(() => {
    const end = (): void => { let_go(); glass.remove(); done(); };
    try { drawer.take(from, to); drawer.at(0); } catch (e) { console.warn('datamosh', e); let_go(); void fade(from, to, (take) => take()).then(done); return; }
    to.width = to.height = 0; // (the card has it: 9 MB on a phone, let go before the most is held)
    document.documentElement.append(glass);
    let t0 = performance.now(), drawn = t0;
    const frame = (now: number): void => {
      const t = Math.max(0, now - t0) / 1000;
      if (t >= SECS || drawer.lost()) { end(); return; }
      // (a screen of more than 60 pictures a second is given every second or third)
      if (now - drawn > 11) { drawn = now; drawer.at(t); }
      requestAnimationFrame(frame);
    };
    // (for the checks, as rvlFilm is for the film: held before the page came up, it is drawn moment by moment, each later than the one before)
    const w = window as unknown as { rvlBreakHeld?: boolean; rvlBreak?: { at(t: number): number; go(): void } };
    if (w.rvlBreakHeld) { let last = 0; w.rvlBreak = { at: (t) => { drawer.at((last = t)); return drawer.air; }, go: () => { delete w.rvlBreak; t0 = performance.now() - last * 1000; requestAnimationFrame(frame); } }; return; }
    requestAnimationFrame(frame);
  }));
}

/** Without a context: the last picture lies over the page and fades. */
function fade(from: HTMLCanvasElement, to: Painted, when: (take: () => void) => void): Promise<void> {
  const flat = document.createElement('canvas');
  flat.setAttribute('aria-hidden', 'true');
  flat.width = to.width;
  flat.height = to.height;
  flat.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;max-width:none;z-index:945;pointer-events:none';
  return new Promise((done) => when(() => {
    try { flat.getContext('2d')?.drawImage(from, 0, 0, flat.width, flat.height); } catch { /* a plain cut */ }
    document.documentElement.append(flat);
    const end = () => { flat.remove(); done(); };
    flat.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' }).finished.then(end, end);
  }));
}
