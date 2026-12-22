import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { armGlideNav, navNeighbors, scrollEdge } from '../src/lib/swipe-nav';
import { NAV, stubPage, type GlidePage } from './glide-dom';

// THE CUE AT THE SCREEN'S FOOT WAS A TAB STOP IN EVERY STATE, BUT NAMED ONLY AS THE NEXT PAGE (the quality-of-life
// round's keyboard check, Chrome's accessibility tree, headless on a PC). The cue is a link to the next page. As a plain
// scroll hint its label is not shown and its kicker and mark are hidden from a screen reader, so a screen reader met an
// unnamed link at the top of ABOUT and of CONTACT, and Enter on it scrolled the page instead of leaving. On CONTACT on a
// 1366 x 768 laptop the hint is not drawn at all, so a keyboard's last Tab stop, after MOTION, was invisible. Now the
// cue is in the Tab order and read only while it names the next page; a focus it holds when it stands down is let go.
// A mouse and a finger press it as before.

vi.mock('../src/lib/env', () => ({ finePointer: () => true, reducedMotion: () => false }));
vi.mock('../src/lib/music', () => ({ music: { leave: () => {} } }));
vi.mock('../src/lib/sound', () => ({ sound: { whoosh: () => {} } }));
vi.mock('../src/lib/transitions', () => ({ leaveTo: () => {} }));

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** CONTACT on a short laptop: the page 81 px taller than its 900 px window, the glide armed with its scroll-end check. */
function contact(): GlidePage {
  const page = stubPage('/contact.html', { scrollTop: 0, scrollHeight: 981 });
  armGlideNav({
    ...navNeighbors(NAV, '/contact.html'),
    allow: (dir: 1 | -1) => scrollEdge(dir, page.scroller.scrollTop, 900, page.scroller.scrollHeight),
  });
  return page;
}
const scrollTo = (page: GlidePage, top: number) => { page.scroller.scrollTop = top; page.window('scroll', {}); };
/** In the Tab order and read by a screen reader. */
const reachable = (page: GlidePage) => ({ tab: page.cue().tabIndex, hidden: page.cue().getAttribute('aria-hidden') });

describe('the cue is a Tab stop and is read only while it names the next page', () => {
  it('CONTACT at its top: a plain scroll hint (drawn on no screen there) is out of the Tab order and unread', () => {
    const page = contact();
    expect(page.cue().dataset.state).toBe('scroll');
    expect(reachable(page)).toEqual({ tab: -1, hidden: 'true' });
  });

  it('CONTACT scrolled to its foot: the cue names STORY, is in the Tab order and is read', () => {
    const page = contact();
    scrollTo(page, 81);
    expect(page.cue().dataset.state).toBe('next');
    expect(page.cue().children.map((c) => c.textContent)).toContain('STORY');
    expect(reachable(page)).toEqual({ tab: 0, hidden: null });
  });

  it('focused at the foot, then scrolled back up to mid-page: it stands down and lets the focus go, once', () => {
    const page = contact();
    scrollTo(page, 81);
    page.cue().focus();
    scrollTo(page, 60);
    expect(page.cue().dataset.state).toBe('hidden');
    expect(reachable(page)).toEqual({ tab: -1, hidden: 'true' });
    expect(page.cue().blurs).toBe(1);
    expect(document.activeElement).not.toBe(page.cue());
    scrollTo(page, 55); // (more scrolling while it stands down takes nothing more)
    expect(page.cue().blurs).toBe(1);
  });

  it('standing down while something else has the focus leaves that focus alone', () => {
    const page = contact();
    scrollTo(page, 81);
    scrollTo(page, 60);
    expect(page.cue().blurs).toBe(0);
  });

  it('back at the foot it is a Tab stop again', () => {
    const page = contact();
    scrollTo(page, 50);
    scrollTo(page, 81);
    expect(reachable(page)).toEqual({ tab: 0, hidden: null });
  });

  it("ABOUT's drawn SCROLL DOWN hint: a mouse's press still scrolls, but takes no focus to it, unread as it is", () => {
    // (Chrome gives a link the focus on a mouse's press, before its click: the hint would hold a focus a screen reader
    // is told nothing of until the scroll stood it down)
    const page = stubPage('/about.html', { scrollTop: 0, scrollHeight: 2600 });
    armGlideNav({
      ...navNeighbors(NAV, '/about.html'),
      allow: (dir: 1 | -1) => scrollEdge(dir, page.scroller.scrollTop, 900, page.scroller.scrollHeight),
    });
    expect(page.cue().dataset.state).toBe('scroll');
    const press = () => {
      const e = { defaultPrevented: false, preventDefault() { e.defaultPrevented = true; }, stopPropagation() {} };
      return e;
    };
    const down = press();
    page.cue().fire('mousedown', down);
    expect(down.defaultPrevented).toBe(true);
    const click = press();
    page.cue().fire('click', click);
    expect(click.defaultPrevented).toBe(true); // (the hint's own press: it scrolls a screen on, it does not leave)
    scrollTo(page, 1700); // (at the foot it names CONTACT: a press there is a link's, focus and all)
    expect(page.cue().dataset.state).toBe('next');
    const named = press();
    page.cue().fire('mousedown', named);
    expect(named.defaultPrevented).toBe(false);
  });

  it('a page that fits its screen: the cue names the next page from the first and is a Tab stop', () => {
    const page = stubPage('/about.html');
    armGlideNav(navNeighbors(NAV, '/about.html'));
    expect(page.cue().dataset.state).toBe('next');
    expect(reachable(page)).toEqual({ tab: 0, hidden: null });
  });
});
