import { reducedMotion } from '../lib/env';
import { escapeHtml } from '../lib/escape';
import { scrambleEl } from '../lib/scramble';
import { sound } from '../lib/sound';
import { armPosterLock } from '../lib/poster-lock';
import { armStamps } from '../lib/stamps';
import { armGlideNav, navNeighbors, scrollEdge } from '../lib/swipe-nav';
import { FREQ_KEY, type ContactArt } from '../contact/art-contract';
import { ENTRY_MS, TWIN_MS, stepIn } from '../contact/entrance';
import { METER_BARS, METER_FPS, METER_SEED, meterLevels, meterScale, restLevels } from '../contact/meter';
import { startPage } from '../shell/page';
import '../styles/contact.css';

startPage('contact', ({ site }) => {
  // the console is a fixed 1440px plate — zoom and window width scale it as
  // one poster, they never reflow it (owner decree: benchmark 100% only)
  armPosterLock({ narrow: true });
  // the console is taller than a phone's screen (and a short laptop's), so the glide arms only at the respective end
  // of its scroll, as on ABOUT: a thumb scrolls the page first, and only at its foot does a swipe go on to STORY
  const se = document.scrollingElement ?? document.documentElement;
  armGlideNav({
    ...navNeighbors(site.nav, location.pathname),
    allow: (dir) => scrollEdge(dir, se.scrollTop, window.innerHeight, se.scrollHeight),
  });

  void scrambleEl(document.getElementById('c-status-line')!, 'UPLINK :: CHANNEL OPEN // AWAITING SIGNAL', 900);

  // -- the frequency: the page's one loud thing --------------------------
  const email = site.email || 'hello@example.com';
  const freq = document.getElementById('c-freq') as HTMLAnchorElement;
  freq.href = `mailto:${email}?subject=${encodeURIComponent('TRANSMISSION :: REVACHOL')}`;
  freq.dataset.cursor = 'SEND ▸';
  // (its outlined twin, contact.css, is drawn from data-text: it steps out from behind the settled address)
  void scrambleEl(freq, email.toUpperCase(), 800).then(() => {
    freq.dataset.text = email.toUpperCase();
    stepIn(freq, TWIN_MS);
  });

  const copy = document.getElementById('c-copy') as HTMLButtonElement;
  // (what the button says is said aloud too: a screen reader hears nothing of a button's own words changing)
  const said = document.getElementById('c-copy-said');
  let copyTimer = 0;
  const answer = (words: string, aloud: string) => {
    copy.textContent = words;
    copy.classList.add('is-done');
    if (said) said.textContent = aloud;
    clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copy.textContent = 'COPY EMAIL';
      copy.classList.remove('is-done');
      if (said) said.textContent = '';
    }, 1600);
  };
  let art: ContactArt | null = null; // (the radar and the courier: loaded below, when the page stands)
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

  // -- callouts ----------------------------------------------------------
  const domain = (email.split('@')[1] ?? '').toUpperCase();
  const callouts: [string, string][] = [
    ['FREQ', domain],
    ['RESPONSE', '< 48H'],
    ['STATUS', 'RECEIVING'], // (no arrow: the arrow is the buttons'; both walkthroughs pressed this line)
  ];
  document.getElementById('c-callouts')!.innerHTML = callouts
    .filter(([, v]) => v)
    .map(
      ([k, v], i) =>
        `<div class="c-callout" style="--d:${i * 90}ms"><span class="cc-line"></span><span>${k} :: ${escapeHtml(v)}${k === 'STATUS' ? '<span class="c-caret" aria-hidden="true">▮</span>' : ''}</span></div>`,
    )
    .join('');

  // -- aux channels ------------------------------------------------------
  // Each pill stands in a cell of its own, so that on a phone the row can wrap between pills (contact.css: a wrapping
  // row of the cells), never inside one, while the pill itself stays inline, as tall as it was. Nothing stands
  // between the cells: a space would widen the row on every screen. (They were one unbreakable run of three until
  // 2026-12-08, and a 360 px phone cut YOUTUBE's end.)
  document.getElementById('c-socials')!.innerHTML = site.socials
    .map((s) => `<span class="c-social-cell"><a class="c-social" href="${escapeHtml(s.href)}" target="_blank" rel="noopener">${escapeHtml(s.label.toUpperCase())}</a></span>`)
    .join('');

  // -- plus-glyphs (contact.css places them) ------------------------------
  for (const tone of ['sig', 'alr'] as const) {
    const s = document.createElement('span');
    s.className = `c-plus c-plus-${tone}`;
    s.textContent = '✚';
    s.setAttribute('aria-hidden', 'true');
    document.getElementById('c-callouts')!.append(s);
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
    new IntersectionObserver((es) => { meterSeen = es[es.length - 1].isIntersecting; syncMeter(); }).observe(meter);
    document.addEventListener('visibilitychange', syncMeter);
    new MutationObserver(syncMeter).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  armStamps();

  // -- the entrance ------------------------------------------------------
  // The callouts, the radar's frame and the pills wait unseen under the loading screen and step in, once, as each comes
  // into view after that screen has faded (450 ms). The steps are contact.css's, and only while MOTION is on.
  if (typeof IntersectionObserver !== 'undefined') {
    const pieces = ['c-radar', 'c-callouts', 'c-socials'].map((id) => document.getElementById(id)!).filter(Boolean);
    const seen = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        stepIn(target, ENTRY_MS);
      }
    }, { threshold: 0.15 });
    for (const p of pieces) p.classList.add('is-wait');
    window.setTimeout(() => { for (const p of pieces) seen.observe(p); }, 450);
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
      import('../contact/art')
        .then(({ mountContactArt }) => {
          art = mountContactArt([{ key: FREQ_KEY, label: 'FREQ' }, ...channels]);
          void document.fonts.ready.then(() => art?.resync());
        })
        .catch(() => { /* (no pictures: the frames stand empty) */ });
    } catch { /* (a decoration never takes the page down with it) */ }
  }
});
