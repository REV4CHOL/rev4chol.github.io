import { reducedMotion } from '../lib/env';
import { escapeHtml } from '../lib/escape';
import { scrambleEl } from '../lib/scramble';
import { onPageEnd } from '../lib/page-end';
import { sound } from '../lib/sound';
import { armPosterLock } from '../lib/poster-lock';
import { armStamps } from '../lib/stamps';
import { armGlideNav, navNeighbors, scrollEdge } from '../lib/swipe-nav';
import type { SiteContent } from '../lib/content';
import { FREQ_KEY, type ContactArt } from './art-contract';
import { ENTRY_MS, TWIN_MS, stepIn } from './entrance';
import { METER_BARS, METER_FPS, METER_SEED, meterLevels, meterScale, restLevels } from './meter';
import '../styles/contact.css';

export interface ContactOptions {
  /** false: no swipe or wheel leads on from here, and no cue says so. Default true. */
  glide?: boolean;
  /** The page stands as it ends, at once: no word scrambles in, no piece waits or steps in. For ABOUT's film, whose
   *  datamosh is the entrance (src/about/film/handover.ts). Default false. */
  settled?: boolean;
}

export interface ContactPage {
  /** Settles when the faces and the pictures are in (or are not coming): the page as it will stand. Never rejects. */
  readonly ready: Promise<void>;
  /** Stops all the page runs and lets go of what it armed. Its elements are the caller's to take away. */
  destroy(): void;
}

/** CONTACT, built on its own markup (`contact.html`'s `<main>`), which must stand in the document. */
export function mountContact(site: SiteContent, opts: ContactOptions = {}): ContactPage {
  const settled = opts.settled === true;
  const undo: (() => void)[] = [];
  let ready: Promise<unknown> = Promise.resolve();
  // the console is a fixed 1440px plate — zoom and window width scale it as
  // one poster, they never reflow it (owner decree: benchmark 100% only)
  armPosterLock({ narrow: true });
  // the console is taller than a phone's screen (and a short laptop's), so the glide arms only at the respective end
  // of its scroll, as on ABOUT: a thumb scrolls the page first, and only at its foot does a swipe go on to STORY
  const se = document.scrollingElement ?? document.documentElement;
  if (opts.glide !== false) armGlideNav({
    ...navNeighbors(site.nav, location.pathname),
    allow: (dir) => scrollEdge(dir, se.scrollTop, window.innerHeight, se.scrollHeight),
  });

  void scrambleEl(document.getElementById('c-status-line')!, 'UPLINK :: CHANNEL OPEN // AWAITING SIGNAL', settled ? 0 : 900);

  // -- the frequency: the page's one loud thing --------------------------
  const email = site.email || 'hello@example.com';
  const freq = document.getElementById('c-freq') as HTMLAnchorElement;
  freq.href = `mailto:${email}?subject=${encodeURIComponent('TRANSMISSION :: REVACHOL')}`;
  freq.dataset.cursor = 'SEND ▸';
  // (its outlined twin, contact.css, is drawn from data-text: it steps out from behind the settled address)
  if (settled) freq.dataset.text = freq.textContent = email.toUpperCase();
  else void scrambleEl(freq, email.toUpperCase(), 800).then(() => {
    freq.dataset.text = email.toUpperCase();
    stepIn(freq, TWIN_MS);
  });

  const copy = document.getElementById('c-copy') as HTMLButtonElement;
  // (what the button says is said aloud too: a screen reader hears nothing of a button's own words changing, and its name
  // stays "Copy email", for COPY alone does not say what: owner, 2026-12-23, "Change Copy email to COPY")
  const said = document.getElementById('c-copy-said');
  let copyTimer = 0;
  const answer = (words: string, aloud: string) => {
    copy.textContent = words;
    copy.classList.add('is-done');
    if (said) said.textContent = aloud;
    clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copy.textContent = 'COPY';
      copy.classList.remove('is-done');
      if (said) said.textContent = '';
    }, 1600);
  };
  let art: ContactArt | null = null; // (the radar and the courier: loaded below, when the page stands)
  let gone = false;
  let joltTimer = 0;
  const confirmCopied = () => {
    sound.click();
    answer('COPIED ▸', 'Email address copied');
    art?.ping();
    art?.dash();
    freq.classList.add('is-jolt'); // (the twin jumps: contact.css)
    clearTimeout(joltTimer);
    joltTimer = window.setTimeout(() => freq.classList.remove('is-jolt'), 600);
  };
  // Neither way could write to the clipboard: the address on the page is selected for the visitor to copy by hand,
  // and the button says so (it said nothing before: a press seemed to do nothing).
  const copyByHand = () => {
    const sel = window.getSelection();
    if (sel) {
      const range = document.createRange();
      range.selectNodeContents(freq);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    answer('ADDRESS SELECTED ▸', 'Copying is blocked here: the email address is selected, copy it by hand');
  };
  const legacyCopy = () => {
    const ta = document.createElement('textarea');
    ta.value = email;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* denied */ }
    ta.remove();
    if (ok) confirmCopied();
    else copyByHand();
  };
  copy.addEventListener('click', () => {
    // the async clipboard can hang pending permission — race it against the
    // legacy path so the button always answers within a beat
    if (!navigator.clipboard?.writeText) { legacyCopy(); return; }
    let handled = false;
    const t = window.setTimeout(() => { handled = true; legacyCopy(); }, 350);
    navigator.clipboard.writeText(email).then(
      () => { if (handled) return; handled = true; clearTimeout(t); confirmCopied(); },
      () => { if (handled) return; handled = true; clearTimeout(t); legacyCopy(); },
    );
  });

  // -- aux channels ------------------------------------------------------
  // Each pill stands in a cell of its own, so that on a phone the row can wrap between pills (contact.css: a wrapping
  // row of the cells), never inside one, while the pill itself stays inline, as tall as it was. Nothing stands
  // between the cells: a space would widen the row on every screen. (They were one unbreakable run of three until
  // 2026-12-08, and a 360 px phone cut YOUTUBE's end.)
  document.getElementById('c-socials')!.innerHTML = site.socials
    .map((s) => `<span class="c-social-cell"><a class="c-social" href="${escapeHtml(s.href)}" target="_blank" rel="noopener">${escapeHtml(s.label.toUpperCase())}</a></span>`)
    .join('');

  // -- plus-glyphs (contact.css places them, in the gap over this row) -----
  for (const tone of ['sig', 'alr'] as const) {
    const s = document.createElement('span');
    s.className = `c-plus c-plus-${tone}`;
    s.textContent = '✚';
    s.setAttribute('aria-hidden', 'true');
    document.querySelector('.c-aux')!.append(s);
  }

  // -- the signal meter --------------------------------------------------
  // A stepped instrument (contact/meter.ts): a carrier wave walks along its bars twelve times a second and the page's
  // own sounds push it up. It runs only in view, on a page that is shown, with MOTION on (the switch is followed live);
  // with MOTION OFF it stands on its seeded skyline.
  const meter = document.getElementById('c-meter')!;
  const levels = restLevels(METER_BARS);
  const shown: number[] = [];
  const bars: HTMLElement[] = [];
  for (let i = 0; i < METER_BARS; i++) bars.push(document.createElement('i'));
  meter.append(...bars);
  const drawMeter = () => {
    for (let i = 0; i < METER_BARS; i++) {
      if (shown[i] === levels[i]) continue;
      shown[i] = levels[i];
      bars[i].style.transform = `scaleY(${meterScale(levels[i])})`;
    }
  };
  drawMeter();
  if (typeof IntersectionObserver !== 'undefined') {
    let meterSeen = false, raf = 0, lastStep = -1;
    const running = () => meterSeen && !document.hidden && !reducedMotion();
    const tick = (now: number) => {
      if (!running()) { raf = 0; return; } // (a frame that came through although it was called off ends here)
      raf = requestAnimationFrame(tick);
      const step = Math.floor((now / 1000) * METER_FPS);
      if (step === lastStep) return;
      lastStep = step;
      meterLevels(step, METER_SEED, METER_BARS, sound.level() * 14, levels);
      drawMeter();
    };
    const syncMeter = () => {
      if (running()) { if (!raf) raf = requestAnimationFrame(tick); return; }
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (reducedMotion()) { levels.set(restLevels(METER_BARS)); drawMeter(); }
    };
    const sight = new IntersectionObserver((es) => { meterSeen = es[es.length - 1].isIntersecting; syncMeter(); });
    sight.observe(meter);
    document.addEventListener('visibilitychange', syncMeter);
    const marks = new MutationObserver(syncMeter);
    marks.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    undo.push(() => {
      sight.disconnect();
      marks.disconnect();
      document.removeEventListener('visibilitychange', syncMeter);
      cancelAnimationFrame(raf);
    });
  }

  if (settled) standStamps();
  else armStamps();

  // -- the entrance ------------------------------------------------------
  // The radar's frame and the pills wait unseen under the loading screen and step in, once, as each comes
  // into view after that screen has faded (450 ms). The steps are contact.css's, and only while MOTION is on.
  if (!settled && typeof IntersectionObserver !== 'undefined') {
    const pieces = ['c-radar', 'c-socials'].map((id) => document.getElementById(id)!).filter(Boolean);
    const seen = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        stepIn(target, ENTRY_MS);
      }
    }, { threshold: 0.15 });
    for (const p of pieces) p.classList.add('is-wait');
    const wait = window.setTimeout(() => { for (const p of pieces) seen.observe(p); }, 450);
    undo.push(() => { clearTimeout(wait); seen.disconnect(); });
  }

  // -- the pictures ------------------------------------------------------
  // The radar and the courier (src/contact/art.ts) are decoration: fetched once the page stands, and the page is whole
  // without them. A blip lights while its own link is pointed at or focused.
  if (typeof IntersectionObserver !== 'undefined') {
    try {
      const channels = site.socials.map((s) => ({ key: s.label.toLowerCase(), label: s.label.toUpperCase() }));
      const lights = (el: Element, key: string) => {
        for (const on of ['pointerenter', 'focus']) el.addEventListener(on, () => art?.hot(key));
        for (const off of ['pointerleave', 'blur']) el.addEventListener(off, () => art?.hot(null));
      };
      lights(freq, FREQ_KEY);
      document.querySelectorAll('#c-socials .c-social').forEach((a, i) => { if (channels[i]) lights(a, channels[i].key); });
      ready = import('./art')
        .then(({ mountContactArt }) => {
          if (gone) return;
          art = mountContactArt([{ key: FREQ_KEY, label: 'FREQ' }, ...channels]);
          return document.fonts.ready.then(() => art?.resync());
        })
        .catch(() => { /* (no pictures: the frames stand empty) */ });
    } catch { /* (a decoration never takes the page down with it) */ }
  }

  const destroy = () => {
    if (gone) return;
    gone = true;
    clearTimeout(copyTimer);
    clearTimeout(joltTimer);
    for (const f of undo) f();
    art?.destroy();
    art = null;
  };
  onPageEnd(destroy);
  return { ready: ready.then(() => undefined), destroy };
}

/** Every stamped piece in its place at once (lib/stamps.ts brings them in one by one as they are scrolled to). */
function standStamps(): void {
  const els = [...document.querySelectorAll<HTMLElement>('[data-stamp]')];
  for (const el of els) {
    el.style.transition = 'none';
    el.classList.add('in');
    void el.offsetWidth; // (taken as it stands before its transition is given back)
    el.style.transition = '';
  }
}
