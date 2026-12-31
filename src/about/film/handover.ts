/** THE WAY OUT OF THE FILM (owner, 2026-12-30: "When inside the black hole, everything datamosh into the Contact page. This
 *  is a seamless transition to the contact page via About, so no loading screen."). CONTACT is put up in this same
 *  document, under the film's last picture, and the datamosh (mosh.ts) turns the one into the other. The address, the
 *  title and the header are CONTACT's from the moment its page stands; Back loads ABOUT (src/shell/address.ts).
 *  Whatever cannot be had (the page, a chunk) is met before anything of ABOUT's is touched, and then the visitor goes by
 *  the wipe and the loading screen, as by the header's link. */
import type { SiteContent } from '../../lib/content';
import { endPage } from '../../lib/page-end';
import { leaveTo } from '../../lib/transitions';
import { showPage } from '../../shell/address';
import { lightNav } from '../../shell/shell';
import type { FilmStage } from './contract';
import { datamosh, prepareMosh } from './mosh';
import { filmSound } from './sound';
import { paintPage } from './paint';
import { warmPatterns } from './warm';

const CONTACT = '/contact.html';
/** the longest the hole is flown through while CONTACT's pictures come in under it (with the page painted and a frame of the film waited for it is 1.2 s, which
 *  is as long as the sound of the fall can be held) */
const READY_MS = 1100;
/** CONTACT's own things have this long to come once the camera is in the hole; then the visitor goes there by the loading screen */
const KIT_MS = 5000;

interface Kit { main: HTMLElement; body: string; head: Document; mount: typeof import('../../contact/mount') }

let kit: Promise<Kit> | null = null;
function contactKit(): Promise<Kit> {
  return (kit ??= load().catch((e: unknown) => { kit = null; throw e; }));
}

/** Everything CONTACT needs, fetched and held, so that nothing is waited for after the press. The page calls it as the
 *  visitor reaches the last stop. Never rejects: what did not come is asked for again at the press. */
export const prepareContact = (): Promise<void> => contactKit().then(warmPatterns).catch(() => undefined).then(prepareMosh);

async function load(): Promise<Kit> {
  // a chunk that does not come must not reload the film under the visitor (the self-heal of shell/page.ts): it goes by the
  // loading screen instead, and that load is the cure
  const hush = (e: Event) => e.stopImmediatePropagation();
  window.addEventListener('vite:preloadError', hush, { capture: true });
  try {
    const page = fetch(CONTACT, { credentials: 'same-origin' }).then((r) => {
      if (!r.ok) throw new Error(`${CONTACT}: ${r.status}`);
      return r.text();
    });
    const [text, mount] = await Promise.all([page, import('../../contact/mount'), import('../../contact/art').then(cast, () => undefined), faces()]);
    const head = new DOMParser().parseFromString(text, 'text/html'), main = head.querySelector<HTMLElement>('main.contact-main');
    if (!main) throw new Error(`${CONTACT}: no page in it`);
    return { main, body: head.body.className, head, mount };
  } finally { window.removeEventListener('vite:preloadError', hush, { capture: true }); }
}

/** The figures of its pictures (the loading screen's own sheet: here already unless ABOUT came up without that screen). */
async function cast(): Promise<void> {
  const { loadAssets, sheetReady } = await import('../../shell/loader/engine');
  if (!sheetReady()) loadAssets(`${import.meta.env.BASE_URL}content/loader/`);
}

const faces = (): Promise<unknown> => Promise.allSettled(['700 1rem "Clash Display"', '400 1rem "Geist Mono"', '400 1rem "Martian Mono"'].map((f) => document.fonts.load(f)));
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
/** a frame drawn, or a moment where none is drawn (a hidden tab) */
const frame = (): Promise<void> => new Promise((r) => { const t = setTimeout(r, 250); requestAnimationFrame(() => { clearTimeout(t); r(); }); });

let going = false;

/** Called once the camera is inside the hole (`await stage.fly()`). Settles when CONTACT stands and the film is gone. */
export async function handOver(stage: FilmStage, site: SiteContent): Promise<void> {
  if (going) return;
  going = true;
  let k: Kit;
  try { k = await Promise.race([contactKit(), wait(KIT_MS).then(() => { throw new Error(`${CONTACT}: ${KIT_MS} ms`); })]); } catch (e) {
    console.warn('hand-over', e);
    going = false;
    leaveTo(CONTACT);
    return;
  }
  const cover = coverWith(stage);
  // a wheel still turning is not a wish to go on to the page after CONTACT, whose glide is armed from here on
  const hush = (e: WheelEvent) => { if (!e.ctrlKey) { e.preventDefault(); e.stopImmediatePropagation(); } };
  window.addEventListener('wheel', hush, { capture: true, passive: false });
  try {
    const page = putUp(k, site);
    await Promise.race([page.ready, wait(READY_MS)]);
    await frame();
    await frame(); // (its pictures are drawn, its fixed pieces laid)
    await datamosh(stage.canvas, paintPage(document.body), { when: (take) => atFrame(stage, () => { filmSound()?.mosh(); take(); }, cover) });
  } catch (e) {
    console.warn('hand-over', e);
    if (!document.getElementById('c-freq')?.textContent) leaveTo(CONTACT); // (the page did not come up: load it)
  } finally {
    window.removeEventListener('wheel', hush, { capture: true });
    letGo(stage, cover);
    going = false;
  }
}

/** The film's canvas over the whole window, out of ABOUT's own page and still drawing, while the page under it changes. */
function coverWith(stage: FilmStage): HTMLElement {
  stage.onFrame = null; // (what followed the picture was ABOUT's)
  stage.onLost = null;
  const box = document.createElement('div'), c = stage.canvas, smooth = getComputedStyle(c).imageRendering;
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;inset:0;z-index:944;overflow:hidden;pointer-events:none;background:#060606';
  c.style.cssText = `position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;display:block;image-rendering:${smooth}`;
  document.documentElement.append(box);
  box.append(c); // (it had the whole window before: its size is the same)
  return box;
}

/** CONTACT in ABOUT's place: its markup, its class, title and address, then the page itself, standing as it ends. */
function putUp(k: Kit, site: SiteContent): import('../../contact/mount').ContactPage {
  endPage();
  const main = document.importNode(k.main, true);
  (document.querySelector('main') ?? document.body.appendChild(document.createElement('main'))).replaceWith(main);
  const body = document.body.classList;
  body.remove(...[...body].filter((c) => c.startsWith('page-')));
  body.add(...k.body.split(/\s+/).filter(Boolean));
  // (what ABOUT asked of the site's own layers: the holes in the grain, the readouts stepped aside)
  for (const el of document.querySelectorAll('.has-hole, .hud-yield')) el.classList.remove('has-hole', 'hud-yield');
  document.title = k.head.title;
  for (const [sel, attr] of [['meta[name="description"]', 'content'], ['link[rel="canonical"]', 'href']]) {
    const v = k.head.querySelector(sel)?.getAttribute(attr);
    if (v) document.querySelector(sel)?.setAttribute(attr, v);
  }
  history.pushState(null, '', CONTACT);
  showPage(CONTACT);
  lightNav('contact');
  window.scrollTo({ top: 0, behavior: 'instant' });
  const page = k.mount.mountContact(site, { settled: true });
  const h1 = main.querySelector('h1');
  if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  return page;
}

/** Calls `take` inside the film's next frame, where its picture is whole; then the film is let go. A film that draws no
 *  more (its graphics lost) is not waited for. */
function atFrame(stage: FilmStage, take: () => void, cover: HTMLElement): void {
  let taken = false;
  const once = () => {
    if (taken) return;
    taken = true;
    clearTimeout(late);
    stage.onFrame = null;
    take();
    setTimeout(() => letGo(stage, cover)); // (not inside its own frame)
  };
  const late = setTimeout(once, 600);
  stage.onFrame = once;
}

function letGo(stage: FilmStage, cover: HTMLElement): void {
  if (!cover.isConnected) return;
  stage.destroy();
  cover.remove();
}
