import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { armGlideNav, navNeighbors } from '../src/lib/swipe-nav';
import { NAV, stubPage, wheel, type GlidePage } from './glide-dom';

/** SCROLLING UP ON ABOUT LEADS NOWHERE (owner, 2026-12-30: "About page: Abolish the scroll up to revert back to WORK station"): not in the PC's film, not
 *  on the page phones and tablets have. The header's WORK, and the browser's own Back, are the ways back. The page's end still leads on. */
vi.mock('../src/lib/env', () => ({ finePointer: () => true, reducedMotion: () => false }));
vi.mock('../src/lib/music', () => ({ music: { leave: () => {} } }));
vi.mock('../src/lib/sound', () => ({ sound: { whoosh: () => {} } }));
vi.mock('../src/lib/transitions', () => ({ leaveTo: () => {} }));
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const read = (f: string): string => readFileSync(f, 'utf8');
/** ABOUT armed as src/pages/about.ts arms it, resting `at` px down its 2600 */
function about(at: number): GlidePage {
  const page = stubPage('/about.html', { scrollTop: at, scrollHeight: 2600 });
  armGlideNav({ next: navNeighbors(NAV, '/about.html').next, prev: null, allow: (dir) => dir > 0 && page.scroller.scrollTop + 900 >= page.scroller.scrollHeight - 6 });
  vi.advanceTimersByTime(5000);
  return page;
}
const turn = (page: GlidePage, steps: number[]): void => { for (const d of steps) { wheel(page, d, false); vi.advanceTimersByTime(100); } vi.advanceTimersByTime(300); };

describe('the way up out of ABOUT is gone', () => {
  it('the wheel turned up at the top stays on the page, however long', () => {
    const page = about(0);
    turn(page, Array.from({ length: 14 }, () => -120));
    expect(page.glide().committed()).toBe(false);
    expect(page.location.href).toBe('/about.html');
  });

  it('nor does it at the foot, and the wheel turned down there still leads on', () => {
    const up = about(1700); turn(up, [-120, -120, -120, -120]); expect(up.glide().committed()).toBe(false);
    vi.unstubAllGlobals();
    const down = about(1700); turn(down, [120, 120, 120, 120]); expect(down.glide().committed()).toBe(true);
  });

  it('is how the page itself is made, and the film arms no way to another page at all', () => {
    const page = read('src/pages/about.ts');
    expect(page).toMatch(/armGlideNav\(\{\s*next: navNeighbors\(site\.nav, location\.pathname\)\.next,\s*prev: null,\s*allow: \(dir\) => dir > 0 &&/);
    expect(page.match(/armGlideNav\(\{/g)).toHaveLength(1);
    expect(read('src/about/film/page.ts')).not.toMatch(/armGlideNav|navNeighbors/);
  });
});
