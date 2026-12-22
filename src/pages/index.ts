import { reducedMotion } from '../lib/env';
import { armPosterLock, posterZoom } from '../lib/poster-lock';
import { scrambleEl } from '../lib/scramble';
import { sound } from '../lib/sound';
import { armGlideNav, navNeighbors } from '../lib/swipe-nav';
import { leaveTo } from '../lib/transitions';
import { doorFromVoidClick } from '../home/door';
import { colorWord, parseHsl } from '../home/loops';
import { startPage } from '../shell/page';
import { preloadTask, type PreloadItem } from '../shell/preload';
import { homeLoopFiles, homeLoopUrl, loadLoopManifest } from '../lib/content';
import { dataSaverNow } from '../lib/quality';
import { rolesLine } from '../home/roles';

let heroBurst: () => void = () => {};

startPage('home', async ({ site }) => {
  // the poster is a fixed 1440px plate; only the reel behind it stays a true
  // full-viewport surface (counter-zoomed), so footage framing never changes
  armPosterLock({ exempt: '#hero-host', narrow: true });
  // hero first: the accent it samples from the image must land before the type reveals
  const host = document.getElementById('hero-host');
  if (host) {
    const m = await import('../home/hero');
    heroBurst = m.triggerBurst;
    await m.mountHero(host);
  }

  // the roles bar: tagline is comma-separated roles, underscored internally (home/roles.ts)
  const data = document.getElementById('tagline');
  if (data) data.textContent = rolesLine(site.tagline);

  // touch visitors physically glide the page with their thumb — up = onward
  // to the page after HOMEPAGE in the nav (out of the menu since 2026-12-23: no neighbour, so nothing is armed until
  // it is put back in site.json). Armed BEFORE the type reveal below:
  // navigation must never wait on decoration.
  armGlideNav({
    ...navNeighbors(site.nav, location.pathname),
    onCommit: () => heroBurst(),
  });

  // the SYS kicker hugs the wordmark by MEASUREMENT, not modeling: the brand
  // is viewport-fluid type in a zoom-pinned bar, so any px/uiz formula drifts
  // somewhere. Below 640px the stacked-nav CSS override owns it instead.
  const kicker = document.querySelector<HTMLElement>('.hk-kicker');
  const brand = document.querySelector<HTMLElement>('.brand');
  if (kicker && brand) {
    const pinKicker = () => {
      // phones (coarse ≤640): the stacked-nav CSS override owns it. A FINE
      // pointer under 640px is deep browser zoom — the lock holds, keep pinning.
      if (window.innerWidth <= 640 && !window.matchMedia('(pointer: fine)').matches) {
        kicker.style.top = ''; kicker.style.left = ''; return;
      }
      // brand rect arrives in viewport px; the kicker lays out in plate px
      const z = posterZoom();
      const b = brand.getBoundingClientRect();
      kicker.style.top = `${Math.round(b.bottom / z + 2)}px`;
      kicker.style.left = `${Math.round(b.left / z)}px`;
    };
    pinKicker();
    window.addEventListener('resize', pinKicker); // browser zoom fires resize too
    void document.fonts?.ready?.then(pinKicker); // the serif wordmark reflows on load
  }

  // the Clash layers scramble in; each ghost (::after reads data-text) arms
  // only once its line has resolved
  const lines = [...document.querySelectorAll<HTMLElement>('.st-clash')];

  // the first word of the statement is the footage's color: every clip the
  // reel lands on re-samples an accent, and the word physically scrambles
  // into the hue's name — PURPLE was only ever the fish
  const colorRow = lines[0];
  if (colorRow) {
    const leaf = colorRow.querySelector<HTMLElement>('.gl') ?? colorRow;
    let currentWord = leaf.textContent ?? 'PURPLE';
    // the composition is calibrated to PURPLE's glyph run (its right edge
    // kisses the M of DREAMS below) — every word must span EXACTLY that run.
    // A transform scale keeps the row's layout box untouched, so the rows'
    // overlap never shifts; only the glyphs grow or tighten to fit.
    const meas = document.createElement('span');
    meas.className = 'st-clash';
    meas.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;pointer-events:none;animation:none;';
    meas.setAttribute('aria-hidden', 'true');
    colorRow.parentElement?.appendChild(meas);
    // the scale must live on its OWN wrapper: .st-clash's idle drift animates
    // `transform`, and a running animation silently replaces any inline
    // transform — the first fit attempt never rendered because of exactly that
    const fit = document.createElement('span');
    fit.className = 'st-fit';
    fit.style.cssText = 'display:inline-block;transform-origin:left bottom;';
    colorRow.parentElement?.insertBefore(fit, colorRow);
    fit.appendChild(colorRow);
    const widthOf = (t: string) => { meas.textContent = t; return meas.getBoundingClientRect().width; };
    let targetW = widthOf('PURPLE');
    const fitWord = (word: string) => {
      const w = widthOf(word);
      fit.style.transform = w > 0 && targetW > 0 ? `scale(${(targetW / w).toFixed(4)})` : '';
    };
    window.addEventListener('resize', () => { targetW = widthOf('PURPLE'); fitWord(currentWord); });
    window.addEventListener('rvl:accent', (e) => {
      const hsl = parseHsl(String((e as CustomEvent).detail ?? ''));
      if (!hsl) return;
      const word = colorWord(hsl.h, hsl.s);
      if (!colorRow.dataset.text) return; // boot reveal still running
      if (word === currentWord || colorRow.dataset.busy) return;
      currentWord = word;
      colorRow.dataset.busy = '1';
      colorRow.classList.add('rip');
      fitWord(word); // land at final size before the glyphs morph
      void scrambleEl(leaf, word, 340).then(() => {
        colorRow.dataset.text = word; // the ghost slices follow
        delete colorRow.dataset.busy;
        setTimeout(() => colorRow.classList.remove('rip'), 140);
      });
    });
  }
  await Promise.all(
    lines.map(async (el, i) => {
      const g = el.querySelector<HTMLElement>('.gl') ?? el;
      const target = g.textContent ?? '';
      await new Promise((r) => setTimeout(r, i * 150));
      await scrambleEl(g, target, 520);
      el.dataset.text = target;
    }),
  );
  document.querySelector('.home-main')?.classList.add('is-revealed');
  initHomeEffects(site.nav.find((n) => n.label === 'WORK')?.href ?? '/works.html');

}, [
  // THE PRELOAD (owner, 2026-12-09): the reel's module and its first clip under the screen; the reel adopts the clip
  preloadTask('PRELOAD PAGE MEDIA', async () => {
    await loadLoopManifest();
    const first = (homeLoopFiles() ?? [])[0];
    const items: PreloadItem[] = [{ kind: 'module', load: () => import('../home/hero') }];
    if (first) items.push(/\.gif$/i.test(first) ? { kind: 'image', url: homeLoopUrl(first) } : { kind: 'video', url: homeLoopUrl(first) });
    return items;
  }, { firstScreenOnly: dataSaverNow() }),
]);

/** Every text reacts, the room reacts: hover scrambles any [data-glitch],
 *  ambient jolts keep the chrome alive, clicking the void fires a datamosh
 *  burst on the hero. All of it stands down under reduced motion. */
function initHomeEffects(workHref: string): void {
  document.addEventListener('pointerover', (e) => {
    const t = (e.target as Element).closest?.('[data-glitch]') as HTMLElement | null;
    if (!t || t.dataset.busy) return;
    const leaf = t.querySelector<HTMLElement>('.gl') ?? t;
    if (!leaf.textContent) return;
    t.dataset.busy = '1';
    sound.hover();
    const clash = t.classList.contains('st-clash') ? t : null;
    clash?.classList.add('rip');
    void scrambleEl(leaf, leaf.textContent, 260).then(() => {
      delete t.dataset.busy;
      setTimeout(() => clash?.classList.remove('rip'), 140);
    });
  });

  if (reducedMotion()) return;

  // the pointer shifts the whole poster in depth — a slow chase (the CSS
  // transition is the ease), never a rotation
  let queued = false;
  window.addEventListener('pointermove', (e) => {
    if (queued) return;
    queued = true;
    const { clientX, clientY } = e;
    requestAnimationFrame(() => {
      queued = false;
      const nx = clientX / innerWidth - 0.5;
      const ny = clientY / innerHeight - 0.5;
      const s = document.body.style;
      s.setProperty('--px', `${(nx * -14).toFixed(1)}px`);
      s.setProperty('--py', `${(ny * -10).toFixed(1)}px`);
    });
  });

  // ambient jolts still hit everything — statement, chrome, nav, hud — but as
  // punctuation now, seconds apart, not a metronome
  const glitchables = [
    ...document.querySelectorAll<HTMLElement>(
      '[data-glitch], .nav-links a, .brand, .hud-bl, .hud-br, .hud-tr, .home-data, .home-door, .hk-spine, .hk-ticks, .cta-prompt',
    ),
  ];
  const scheduleJolt = () => {
    setTimeout(() => {
      scheduleJolt();
      if (document.hidden || glitchables.length === 0) return;
      const el = glitchables[(Math.random() * glitchables.length) | 0];
      el.classList.add('jolt');
      if (el.classList.contains('st-clash')) el.classList.add('rip');
      setTimeout(() => { el.classList.remove('jolt'); el.classList.remove('rip'); }, 240);
    }, 4200 + Math.random() * 3600);
  };
  scheduleJolt();

  // THE FOOTAGE IS A DOOR (owner's testers, 2026-09-27: they clicked the picture and got a glitch, not a place). The
  // burst still answers the pointerdown; a clean pointerup — no drag, not a link or button, not the poster's words,
  // which keep the toy — leaves for WORK (home/door.ts decides)
  let down: { id: number; x: number; y: number } | null = null;
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return; // middle/right clicks (autoscroll, menus) stay silent
    if ((e.target as Element).closest?.('a, button')) return;
    heroBurst();
    sound.drop(); // the burst stays loud on screen — the sound answers softly
    down = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  document.addEventListener('pointerup', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (doorFromVoidClick(e.target as Element, moved)) leaveTo(workHref);
  });
}
