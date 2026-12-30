import type { SiteContent } from '../lib/content';
import { escapeHtml } from '../lib/escape';
import { music } from '../lib/music';
import { quality } from '../lib/quality';
import { statsWanted } from '../lib/readout';
import { sound } from '../lib/sound';
import { initTransitions } from '../lib/transitions';
import { initCursor } from './cursor';
import { mountAtmosphere } from './grain';
import { Hud, mountHud } from './hud';

export type PageKey = 'home' | 'work' | 'about' | 'contact' | 'story' | 'project' | 'lost';
export interface ShellRefs { hud: Hud }

const HREF_FOR: Record<PageKey, string> = {
  home: '', // the old homepage (disabled 2026-12-23, owner) is in no menu: nothing is lit
  work: '/works.html',
  about: '/about.html',
  contact: '/contact.html',
  story: '/story.html',
  project: '/works.html', // project pages highlight WORK
  lost: '', // the site's own "not found" (404.html) is no page of the menu: nothing is lit
};

/** The lit link says so to a screen reader too; a film page lights WORK, the part of the site it belongs to, which is
 *  current without being the page itself. */
function lightLink(a: HTMLAnchorElement, href: string, active: PageKey): void {
  const lit = href === HREF_FOR[active];
  a.classList.toggle('is-active', lit);
  if (lit) a.setAttribute('aria-current', active === 'project' ? 'true' : 'page');
  else if (a.getAttribute('aria-current')) a.removeAttribute('aria-current');
}

/** The header as it stands, for a page put up in the same document (src/about/film/handover.ts). */
export function lightNav(active: PageKey): void {
  for (const a of document.querySelectorAll<HTMLAnchorElement>('header.nav .nav-links a')) lightLink(a, a.getAttribute('href') ?? '', active);
}

export interface ShellOptions {
  /** false: the page governs its own quality (the STORY city) — the shell only opens at the remembered tier */
  govern?: boolean;
}

export function mountShell(site: SiteContent, active: PageKey, opts: ShellOptions = {}): ShellRefs {
  // THE QUALITY TIER first (lib/quality.ts): the atmosphere below and the page's surfaces after read it as they mount
  quality.start({ govern: opts.govern !== false });

  const header = document.createElement('header');
  header.className = 'nav';

  const brand = document.createElement('a');
  brand.className = 'brand';
  brand.href = '/'; // the site itself, which is WORK
  brand.dataset.internal = '';
  brand.innerHTML = `${escapeHtml(site.name)}<em>.</em>`;

  const links = document.createElement('nav');
  links.className = 'nav-links';
  links.setAttribute('aria-label', 'Main');
  for (const item of site.nav) {
    const a = document.createElement('a');
    a.href = item.href;
    a.textContent = item.label;
    a.dataset.internal = '';
    lightLink(a, item.href, active);
    links.append(a);
  }
  header.append(brand, links);
  document.body.prepend(header);

  mountAtmosphere();
  initTransitions();
  initCursor();
  const hud = mountHud();

  // the header's veil deepens once the page has scrolled under it (components.css, .rvl-scrolled .nav::before)
  const markScrolled = () => document.documentElement.classList.toggle('rvl-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', markScrolled, { passive: true });
  markScrolled();

  // Zoom compensation RETIRED by owner decree: the outer/innerWidth probe was
  // unreliable (devtools, OS scaling, browser chrome all skew it) and the
  // per-surface counter-scaling it fed tore layouts apart at any zoom other
  // than 100%. The site now zooms like any normal page — a uniform magnification
  // of the 100% design. --uiz stays pinned at 1 so every calc(... * var(--uiz))
  // in the stylesheets degrades to its base value, and --zw becomes plain 1vw.
  document.documentElement.style.setProperty('--uiz', '1');

  // WebAudio: the engine handles activation itself (same-origin navigations
  // propagate the gesture, so sound flows page to page); hover blips on
  // interactives.
  sound.init();
  // MUSIC (owner): started in page.ts ahead of the boot screen; a cold load plays at the first gesture, wired here.
  // (The ambient room tone is gone: owner.)
  for (const ev of ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend']) document.addEventListener(ev, () => music.gesture(), { passive: true }); // (pointerup, click: iOS grants sound inside these, not a pointerdown)
  // (a page whose body says data-sfx="press" sounds only when something is pressed — WORK on a phone, owner 2026-10-20:
  // a touch fires a pointerover first, so every swipe of the strip began with a blip. Read as each pointer comes over:
  // the page asks once it knows it is on a phone, after the shell has mounted)
  document.addEventListener('pointerover', (e) => {
    if (document.body.dataset.sfx !== 'press' && (e.target as Element).closest?.('a, button')) sound.hover();
  });

  // THE READOUT (`?stats=1`, lib/readout.ts): the panel and its sheet are loaded only when the address asks
  if (statsWanted(location.search)) void import('./stats').then((m) => m.mountStats());

  return { hud };
}
