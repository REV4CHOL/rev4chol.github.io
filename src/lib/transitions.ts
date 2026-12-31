import gsap from 'gsap';
import { reducedMotion } from './env';
import { music } from './music';
import { samePage } from './page-path';
import { sound } from './sound';

const SLICES = 7;
let wipeEl: HTMLDivElement | null = null;
let leaving = false;

function ensureWipe(): HTMLDivElement {
  if (wipeEl) return wipeEl;
  wipeEl = document.createElement('div');
  wipeEl.id = 'wipe';
  for (let i = 0; i < SLICES; i++) {
    const s = document.createElement('div');
    s.className = 'wipe-slice';
    s.style.top = `${(i * 100) / SLICES}%`;
    s.style.height = `${100 / SLICES + 0.5}%`;
    wipeEl.append(s);
  }
  document.body.append(wipeEl);
  gsap.set(wipeEl.querySelectorAll('.wipe-slice'), { xPercent: -101 });
  return wipeEl;
}

/** a page is being left for another one (a link pressed while something else is still under way) */
export const isLeaving = (): boolean => leaving;

export function leaveTo(href: string): void {
  if (leaving) return;
  leaving = true;
  const wipe = ensureWipe();
  const slices = wipe.querySelectorAll('.wipe-slice');
  sound.whoosh();
  music.leave(); // (its place saved; it plays to the last moment — the next page's head boot picks it up there)
  void fetch(href, { credentials: 'same-origin' }).catch(() => { /* a warm cache is a bonus, not a need */ }); // the destination's HTML into the cache under the wipe: the navigation, and the music's return, without the wait
  // failsafe: a stalled navigation must not leave the page latched behind a
  // covered wipe with `leaving` stuck true — self-heal after 4s. A page hidden
  // at that moment waits to be shown and then starts a full new 4s (the review's
  // scan, 2026-12-23: it gave up for good). Full, not a moment: the departure
  // starts from the tween below, which stalls while hidden.
  let t = 0;
  const shownAgain = () => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', shownAgain);
    t = window.setTimeout(rescue, 4000);
  };
  const rescue = () => {
    if (document.hidden) { document.addEventListener('visibilitychange', shownAgain); return; }
    leaving = false;
    gsap.killTweensOf(wipe);
    gsap.killTweensOf(slices);
    wipe.style.opacity = '';
    gsap.set(slices, { xPercent: -101 });
  };
  t = window.setTimeout(rescue, 4000);
  window.addEventListener('pagehide', () => {
    clearTimeout(t);
    document.removeEventListener('visibilitychange', shownAgain);
  }, { once: true });
  if (reducedMotion()) {
    gsap.set(slices, { xPercent: 0 });
    gsap.fromTo(wipe, { opacity: 0 }, { opacity: 1, duration: 0.2, onComplete: () => { location.href = href; } });
    return;
  }
  gsap.to(slices, {
    xPercent: 0,
    duration: 0.3,
    stagger: 0.035,
    ease: 'power3.in',
    onComplete: () => { location.href = href; },
  });
}

export function initTransitions(): void {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a[data-internal]');
    if (!a) return;
    // The wipe takes only a plain press of the main button (a tap is one). Ctrl or Cmd (a new tab), Shift (a new
    // window), Alt, any other button, and a click an earlier listener has already cancelled are left to the browser,
    // or to that listener: cancelling them here sent this tab on instead.
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute('href');
    if (!href) return;
    e.preventDefault();
    // a link to the page already shown changes nothing: on WORK, the landing page, the wordmark and the header's WORK
    // would load it again through the loading screen
    if (samePage(href, location.pathname)) return;
    sound.click();
    leaveTo(href);
  });
  // Back/forward cache restore: uncover the page again.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && wipeEl) {
      leaving = false;
      wipeEl.style.opacity = '';
      gsap.set(wipeEl.querySelectorAll('.wipe-slice'), { xPercent: -101 });
    }
  });
}
