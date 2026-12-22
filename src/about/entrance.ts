import { reducedMotion } from '../lib/env';
import { escapeHtml } from '../lib/escape';
import { scrambleEl } from '../lib/scramble';

// ABOUT's own motion: the hero's entrance and the reveals on scroll (owner, 2026-12-23: "more artsy, with more animated
// motions and stuff"). Both are classes and attributes that about.css moves with clip-path, opacity and translate: no
// box changes its size, and each ends in the page as it stands with MOTION OFF. With MOTION OFF nothing here runs, and
// the page is in its final place from the first paint.

/** The entrance begins once the loading screen has faded (shell/boot.ts takes it away 450 ms into the page's start). */
export const ENTRANCE_AFTER = 450;
/** How long it runs: past the end of the last step in about.css (the orrery's fade: 1.2 s and 0.7 s). */
export const ENTRANCE_MS = 1950;

/** A scramble in a box held at its height: the glyphs are wider than the letters, and a line that broke would move
 *  what stands under it (or, on ABOUT's hero, lift the name over it). */
export function scrambleHeld(el: HTMLElement, ms: number): Promise<void> {
  const text = el.textContent ?? '';
  if (!text || reducedMotion()) return Promise.resolve();
  el.style.height = getComputedStyle(el).height;
  return scrambleEl(el, text, ms).then(() => { el.style.height = ''; });
}

/** THE HERO'S ENTRANCE, once: `is-wait` holds its pieces back (never the photo), `is-in` plays them, and at the end
 *  both are gone and `ended` runs: the boxes stand in their final places, to be read again. */
export function playEntrance(main: HTMLElement, ended: () => void): void {
  if (reducedMotion()) return;
  const words = (id: string, ms: number) => {
    const el = document.getElementById(id);
    if (el) void scrambleHeld(el, ms);
  };
  main.classList.add('is-wait');
  setTimeout(() => {
    main.classList.replace('is-wait', 'is-in');
    words('a-status-line', 900);
    words('a-name', 650);
    setTimeout(() => words('a-statement', 600), 450);
    setTimeout(() => words('a-portrait-cap', 500), 750);
    setTimeout(() => { main.classList.remove('is-in'); ended(); }, ENTRANCE_MS);
  }, ENTRANCE_AFTER);
}

/** A paragraph's words, each in a span of its own, the spaces between them as they were: it reads, copies and breaks
 *  as the plain line did. */
export function wordSpans(text: string): string {
  let i = 0;
  return text
    .split(/(\s+)/)
    .map((w) => (!w || /^\s+$/.test(w) ? w : `<span class="a-lead-w" style="--i:${i++}">${escapeHtml(w)}</span>`))
    .join('');
}

/** Between one word and the next, ms: 40, or less for a long paragraph, which is lit within 1.2 s all the same. */
export const wordStep = (words: number): number => Math.min(40, Math.round(1200 / Math.max(1, words)));

/** THE REVEALS ON SCROLL, each once, as the entry stamps are armed (lib/stamps.ts): the calibration swatches wipe in and
 *  their codes scramble, the lead paragraph lights up word by word, the facts' values wipe in, the rack's two plates
 *  flick. What enters together goes one after another. */
export function armReveals(root: HTMLElement): void {
  if (reducedMotion() || typeof IntersectionObserver === 'undefined') return;
  const lead = root.querySelector<HTMLElement>('.a-bio-lead');
  if (lead) {
    lead.innerHTML = wordSpans(lead.textContent ?? '');
    lead.style.setProperty('--w', `${wordStep(lead.childElementCount)}ms`);
  }
  root.querySelectorAll<HTMLElement>('.a-cal-bars i').forEach((el, i) => el.style.setProperty('--i', String(i)));
  const io = new IntersectionObserver((entries) => {
    let k = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      io.unobserve(el);
      el.style.setProperty('--d', `${k++ * 70}ms`);
      el.dataset.reveal = 'in';
      const codes = el.querySelector<HTMLElement>('.a-cal-label');
      if (codes) void scrambleHeld(codes, 700);
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  for (const el of root.querySelectorAll<HTMLElement>('.a-cal, .a-bio-lead, .a-spec dd, .a-skill-head')) {
    el.dataset.reveal = 'wait';
    io.observe(el);
  }
}
