import { AboutContent, aboutPortrait, loadAbout, loadLoopManifest, SiteContent } from '../lib/content';
import { crossedHtml } from '../lib/cross';
import { escapeHtml } from '../lib/escape';
import { stopScramble } from '../lib/scramble';
import { sound } from '../lib/sound';
import { armStamps } from '../lib/stamps';
import type { AboutArt } from '../about/art-contract';
import { armReveals, playEntrance } from '../about/entrance';
import { filmWanted, toTheRim } from '../about/film/wanted';
import { capabilitiesFromTagline } from '../about/operator';
import { rackKeepsCaps } from '../about/rack';
import { tickerLine, tickerSets } from '../about/ticker';
import { armPosterLock, posterZoom } from '../lib/poster-lock';
import { armGlideNav, navNeighbors } from '../lib/swipe-nav';
import { holePad, holeProps, holeRect } from '../project/holes';
import { keepPlace } from '../lib/keep-place';
import { preloadTask } from '../shell/preload';
import { hudYields } from '../shell/hud-yield';
import { startPage } from '../shell/page';
import '../styles/about.css';

// ABOUT AS A FILM on a computer, a tablet or a phone that can draw it (owner, 2026-12-30: src/about/film/), this page everywhere else. Asked once,
// before anything is painted; a film that cannot open gives way to this page.
const film = filmWanted();
const root = document.documentElement;
root.classList.toggle('rvl-film', film);
if (film) {
  toTheRim(true);
  sound.listen(); // (a press during the loading screen lets the film be heard as it appears, where the browser waits for one)
}
const filmPage = () => import('../about/film/page');

// the visitor's place after a reload or Back (lib/keep-place.ts): armed before the boot builds the page
keepPlace();

startPage(
  'about',
  async ({ site }) => {
    if (film) {
      try {
        const about = await loadAbout();
        await (await filmPage()).mountFilm(site, about);
        return;
      } catch (e) {
        console.warn('[revachol] the film did not open', e);
        root.classList.remove('rvl-film');
        toTheRim(false);
      }
    }
    // the page is a fixed 1440px plate — zoom and window width scale it as
    // one poster, they never reflow it (owner decree: benchmark 100% only)
    armPosterLock({ narrow: true });
    // the page's end leads on to the next page; its top leads nowhere (owner, 2026-12-30: "Abolish the scroll up to revert back to WORK")
    const se = document.scrollingElement ?? document.documentElement;
    armGlideNav({
      next: navNeighbors(site.nav, location.pathname).next,
      prev: null,
      allow: (dir) => dir > 0 && se.scrollTop + window.innerHeight >= se.scrollHeight - 6,
    });
    const about = await loadAbout();
    render(site, about);
    loadArt();
  },
  // (the media manifest names the portrait: read under the loader, the picture's request starts as the page is drawn)
  [
    { label: 'LOAD OPERATOR FILE', run: () => Promise.all([loadAbout(), loadLoopManifest()]) },
    // THE PRELOAD (owner, 2026-12-09): the portrait, decoded (it is on the first screen)
    preloadTask('PRELOAD PAGE MEDIA', async () => {
      await loadLoopManifest();
      const url = aboutPortrait();
      return [
        ...(url ? [{ kind: 'image', url, decode: true } as const] : []),
        // (the film opens under the screen too: its pictures, its graphics and then its first sounds are ready when the screen goes; owner, 2026-12-31:
        // "the moment our About page spring up, i want SFX playing immediately")
        ...(film ? [{ kind: 'module', load: () => filmPage().then((m) => m.warmFilm()) } as const, { kind: 'module', load: () => filmPage().then((m) => m.warmHearing()) } as const] : []),
      ];
    }),
  ],
  // (the film keeps its own measure of the machine, as STORY's city does: its frames say nothing of the pages after it)
  { govern: !film },
);

const pad2 = (n: number) => String(n).padStart(2, '0');

function render(site: SiteContent, about: AboutContent): void {
  // -- hero -------------------------------------------------------------
  // (the words stand whole from here; the entrance scrambles them in: about/entrance.ts)
  document.getElementById('a-status-line')!.textContent = `PERSONNEL :: ${site.name.toUpperCase()} // CLEARED`;
  const nameEl = document.getElementById('a-name')!;
  // the chromatic plate copies read attr(data-text): the full name from frame
  // one, while the visible layer is still scrambling in
  const fullName = site.name.toUpperCase();
  nameEl.dataset.text = fullName;
  // the name never leaves its column: measure the full glyphs at CSS size and
  // cap the font to fit (the dossier-title fit-to-measure, fourth outing)
  nameEl.textContent = fullName;
  const idCol = document.querySelector<HTMLElement>('.a-id')!;
  const fitName = () => {
    nameEl.style.fontSize = '';
    const w = idCol.clientWidth;
    if (nameEl.scrollWidth > w && w > 0) {
      const base = parseFloat(getComputedStyle(nameEl).fontSize);
      nameEl.style.fontSize = `${Math.floor(base * (w / nameEl.scrollWidth) * 98) / 100}px`;
    }
  };
  fitName();
  void document.fonts?.ready?.then(fitName);
  window.addEventListener('resize', fitName);
  document.getElementById('a-statement')!.textContent = about.statement;

  const caps = about.capabilities.length ? about.capabilities : capabilitiesFromTagline(site.tagline);
  const callouts: [string, string][] = [
    ['ALIAS', site.name.toUpperCase()],
    ['CLASS', caps.join(' / ')],
  ];
  document.getElementById('a-callouts')!.innerHTML = callouts
    .map(
      ([k, v], i) =>
        `<div class="a-callout" data-art-keep style="--d:${i * 90}ms"><span class="ac-line"></span><span>${k} :: ${crossedHtml(v)}</span></div>`,
    )
    .join('');

  fillTicker(capabilitiesFromTagline(site.tagline));
  document.getElementById('a-roles')!.textContent = site.tagline;

  // -- the portrait: the owner's photograph, shown as it is --------------
  void mountPortrait(site);

  // -- OP: dossier ------------------------------------------------------
  const bioEl = document.getElementById('a-bio')!;
  if (about.bio.length) {
    bioEl.innerHTML = about.bio
      .map((p, i) => `<p class="${i === 0 ? 'a-bio-lead' : 'a-bio-p'}">${escapeHtml(p)}</p>`)
      .join('');
  } else {
    bioEl.remove();
  }
  const facts = about.facts.length
    ? about.facts
    : [
        { k: 'CLASS', v: caps.join(' / ') },
        { k: 'CONTACT', v: site.email || 'SEE BELOW' },
      ];
  document.getElementById('a-facts')!.innerHTML = facts
    .map((f) => `<dt>${escapeHtml(f.k.toUpperCase())}</dt><dd><span>${crossedHtml(f.v.toUpperCase())}</span></dd>`)
    .join('');

  // -- CAP: the skill board ---------------------------------------------
  // two banks in the ident grammar — creative rides the alert plate,
  // technical rides the field plate, a hazard spine between them and an
  // oversized ghost SKILL stamped behind. Falls back to the chip matrix
  // when about.json carries no skills. Each bank reads A to Z from the top, whatever the file's order (owner, 2026-12-29:
  // "Please organise them both in alphabetic order from top to bottom").
  const capsEl = document.getElementById('a-caps')!;
  const hasSkills = about.skills.creative.length > 0 || about.skills.technical.length > 0;
  if (hasSkills) {
    // the machine rack: every skill is one uniform cartridge bar — index
    // plate, name, machined rail, category cap — color-coded per bank and
    // inverting on hover. Uniform hardware, so nothing can ever clip.
    const bank = (kind: 'c' | 't', label: string, items: string[]) => {
      const bars = [...items].sort(A_TO_Z.compare)
        .map(
          (s, i) =>
            `<div class="a-bar" data-kind="${kind}" data-stamp>
              <em class="a-bar-idx micro">${kind.toUpperCase()}·${pad2(i + 1)}</em>
              <span class="a-bar-name">${escapeHtml(s.toUpperCase())}</span>
              <i class="a-bar-rail" aria-hidden="true"></i>
              <span class="a-bar-cap micro" aria-hidden="true">${label.slice(0, 3)} ▪ ${pad2(i + 1)}/${pad2(items.length)}</span>
            </div>`,
        )
        .join('');
      return `<div class="a-rack-group">
        <h3 class="a-skill-head micro a-skill-head--${kind}">${label}</h3>${bars}</div>`;
    };
    capsEl.innerHTML = `<div class="a-rack">
      ${bank('c', 'CREATIVE', about.skills.creative)}
      ${bank('t', 'TECHNICAL', about.skills.technical)}
    </div>`;
    armRackCaps(capsEl.querySelector<HTMLElement>('.a-rack')!);
  } else {
    capsEl.innerHTML = caps
      .map((c, i) => `<span class="a-chip" data-stamp><em>${pad2(i + 1)}</em> ▸ ${escapeHtml(c)}</span>`)
      .join('');
  }

  // -- the finale: one way on, to CONTACT, where the address and the other channels stand (owner, 2026-12-29: "Keep only
  // Initiate Contact") -------------------------------------------------
  document.getElementById('a-transmit')!.innerHTML =
    '<div data-stamp><a class="a-yes" href="/contact.html" data-internal data-cursor="SEND ▸">INITIATE CONTACT</a></div>';

  armStamps();
  const main = document.getElementById('app')!;
  armReveals(main);
  // the entrance slid and drew boxes that no scroll or resize announces: the photo's hole, the readouts' yield and the
  // orrery's clear places are read once more where everything came to rest
  playEntrance(main, () => { resyncHole(); art?.resync(); });
}

/** One alphabet for capitals and small letters, as THE LIST has it (works/index-list.ts). */
const A_TO_Z = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/** The photo's hole and the readouts' yield, read again (armPhotoHole gives it). */
let resyncHole: () => void = () => {};

/** THE ROLES TICKER: the tagline's roles on two rows, one filled and one outlined, running opposite ways (about.css).
 *  Each row holds as many whole sets as the widest screen here can show, and one more: a lap moves it by one set. The
 *  rows are drawn, never read (`aria-hidden`): the hidden line under them says the roles once. */
function fillTicker(roles: string[]): void {
  const band = document.getElementById('a-ticker')!;
  if (!roles.length) { band.remove(); return; }
  const set = `<span class="a-ticker-set">${crossedHtml(tickerLine(roles))}</span>`;
  for (const row of band.querySelectorAll<HTMLElement>('.a-ticker-row')) {
    row.innerHTML = set;
    // (both in plate px: the set as it is laid out, and the widest the page can be, a turned phone's other side too)
    const cover = Math.max(window.innerWidth / posterZoom(), window.screen?.width || 0, window.screen?.height || 0);
    const n = tickerSets(cover, row.querySelector<HTMLElement>('.a-ticker-set')!.offsetWidth);
    row.innerHTML = set.repeat(n);
    row.style.setProperty('--sets', String(n));
  }
  // off the screen the rows stand still
  if (typeof IntersectionObserver === 'undefined') return;
  new IntersectionObserver(([e]) => band.classList.toggle('is-off', !e.isIntersecting), { rootMargin: '80px 0px' }).observe(band);
}

/** THE PICTURES (the orrery, the scope, the courier: about/art.ts), once the page's own content is up. The page is
 *  whole without them: one that does not load or cannot draw leaves its host as the page made it. */
let art: AboutArt | null = null;
function loadArt(): void {
  if (typeof IntersectionObserver === 'undefined') return;
  try {
    void import('../about/art')
      .then((m) => { art = m.mountAboutArt(); return document.fonts?.ready; })
      .then(() => art?.resync()) // (the faces are in: the words stand where they will stay)
      .catch(() => {});
  } catch { /* decoration: the page stands as it is */ }
}

/** ABOUT's words and controls that a foot readout must not lie on (the review's walkthroughs, 2026-11-25: the timecode
 *  over the CLASS callout, the coordinates on the tagline and on the OP: heading). Running words are read as their own
 *  ink (a range over the text: a paragraph's box is wider than its lines); hardware that carries words (a skill bar, a
 *  plate, a button) as its box. */
const WORD_TEXT = [
  '.a-status', '.a-name', '.a-statement', '.a-portrait figcaption', '.a-subj-tag', '.a-callout',
  '.a-rail-tag', '.a-bio p', '.a-spec dt', '.a-spec dd',
].join(', ');
const WORD_BOXES = '.a-ticker, .a-scope, .a-skill-head, .a-bar, .a-chip, .a-courier, .a-yes';
function pageWords(): DOMRect[] {
  const range = document.createRange();
  const text = [...document.querySelectorAll<HTMLElement>(WORD_TEXT)].map((el) => {
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  });
  return [...text, ...[...document.querySelectorAll<HTMLElement>(WORD_BOXES)].map((el) => el.getBoundingClientRect())];
}

/** The rack's counters show only where every one stands whole (about/rack.ts): judged when the rack is built, when the
 *  fonts arrive (the names' widths change) and when the window changes. Each judgement shows the counters first, so
 *  they are measured where they would stand; the bars' padding and border are plate px under the poster lock, their
 *  boxes viewport px, hence the zoom. */
function armRackCaps(rack: HTMLElement): void {
  const judge = () => {
    rack.classList.remove('is-bare');
    rack.style.width = '';
    const z = posterZoom();
    // (the rack is sized by its contents, counters included: a bare rack keeps the width it had with them, so only the
    // counters leave and nothing else moves)
    const width = rack.getBoundingClientRect().width / z;
    const rows = [...rack.querySelectorAll<HTMLElement>('.a-bar')].flatMap((bar) => {
      const c = bar.querySelector<HTMLElement>('.a-bar-cap')?.getBoundingClientRect();
      if (!c || c.width === 0) return []; // (dropped by the styles: a phone, a wide tablet)
      const cs = getComputedStyle(bar);
      const inset = (parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth)) * z;
      return [{ capRight: c.right, edge: bar.getBoundingClientRect().right - inset }];
    });
    const bare = !rackKeepsCaps(rows);
    rack.classList.toggle('is-bare', bare);
    if (bare) rack.style.width = `${width}px`;
  };
  judge();
  void document.fonts?.ready?.then(judge);
  window.addEventListener('resize', judge);
}

/** THE PORTRAIT AS IT IS (owner, 2026-11-25: "remove the effect on the picture in about section"). The photograph is
 *  a plain <img> in the 4:5 frame, cover-fitted, in colour: no dither, no glitch, no echo plates, no sweep. It joins
 *  the frame once decoded (the frame holds its size from the first paint, black until then). The file is the one the
 *  build listed in the media manifest (lib/content.ts, aboutPortrait), asked for at once and never probed. No file on
 *  hand, or none that loads after one more try: the frame stays black and says so. The archive (about-old) keeps its
 *  glitch machine. */
async function mountPortrait(site: SiteContent): Promise<void> {
  const fig = document.getElementById('a-portrait')!;
  const cap = document.getElementById('a-portrait-cap')!;
  cap.dataset.artKeep = ''; // (it hangs under the frame: the orrery keeps clear of it too, about/art-contract.ts)
  const resync = armPhotoHole(fig);
  resyncHole = resync;
  const awaiting = () => { cap.textContent = 'AWAITING SUBJECT // DROP PORTRAIT.JPG'; resync(); art?.resync(); };

  await loadLoopManifest(); // (read by the boot's task already: this only makes sure)
  const url = aboutPortrait();
  if (!url) { awaiting(); return; }
  const img = document.createElement('img');
  img.className = 'a-photo';
  img.alt = `${site.name}, portrait`;
  img.decoding = 'async';
  img.draggable = false;
  img.src = url;
  let shown = await decoded(img);
  if (!shown) {
    // one honest retry, as the film page's stills have: a phone's network drops a request now and then, and a portrait
    // that failed once never came back without a reload
    await new Promise((wait) => setTimeout(wait, 900));
    img.removeAttribute('src');
    img.src = url;
    shown = await decoded(img);
  }
  if (!shown) { awaiting(); return; }
  fig.prepend(img);
  stopScramble(cap); // (a slow picture lands after the entrance reached the caption: its words are the last written)
  cap.textContent = `SUBJECT :: ${site.name.toUpperCase()} // VERIFIED`;
  resync(); // (the caption is words the readouts step aside for)
  art?.resync(); // (and words the orrery keeps clear of: a photo that lands after the entrance's end is measured too)
}

/** Whether the picture has loaded and can be shown: its decode, or, where a browser refuses decode() for a picture it
 *  can still show, the load itself. */
async function decoded(img: HTMLImageElement): Promise<boolean> {
  try {
    await img.decode();
    return true;
  } catch {
    return img.complete
      ? img.naturalWidth > 0
      : new Promise<boolean>((done) => {
        img.addEventListener('load', () => done(img.naturalWidth > 0), { once: true });
        img.addEventListener('error', () => done(false), { once: true });
      });
  }
}

/** The site's film layers (grain + scanlines, src/shell/grain.ts) off the photograph: the overlay grain lands hardest
 *  on mid-tones, which is a photo's whole range. The layers' own punched hole (base.css `.has-hole`, the one the film
 *  player and STORY's city use) follows the frame on scroll and resize, the film page's way (project/holes.ts): every
 *  box read before anything is written, the hole clamped to the screen, and a layer written only when its values
 *  change, so a scroll with the photo off the screen paints nothing again (the owner's phone, 2026-11-25). Rects arrive
 *  in viewport px; the layers lay out in plate px under the poster lock, hence the zoom. */
function armPhotoHole(target: HTMLElement): () => void {
  const written = new WeakMap<HTMLElement, string>();
  const syncHole = () => {
    const layers = [document.getElementById('grain'), document.querySelector<HTMLElement>('.scan-layer')];
    const z = posterZoom();
    const de = document.documentElement;
    const vw = Math.max(window.innerWidth, de.clientWidth), vh = Math.max(window.innerHeight, de.clientHeight);
    const r = target.getBoundingClientRect();
    const huds = [...document.querySelectorAll<HTMLElement>('.hud-bl, .hud-br')].map((h) => [h, h.getBoundingClientRect()] as const);
    // (a phone hides the readouts: then nothing more is read on its scroll)
    const over = huds.some(([, b]) => b.width > 0) ? [r, ...pageWords()] : [];
    const props = holeProps([['--hole', holeRect(r, z, vw, vh, holePad(vh, z))]]);
    const key = props.map(([k, v]) => `${k}:${v}`).join(';');
    for (const el of layers) {
      if (!el || written.get(el) === key) continue;
      written.set(el, key);
      el.classList.add('has-hole');
      for (const [k, v] of props) el.style.setProperty(k, v);
    }
    // the HUD's foot readouts (fixed, over the page) step aside while they meet the photo, as they do for a film's
    // player: on a 1440 x 900 screen (and a short tablet) the timecode stood across the picture's foot at rest; and
    // while they meet the page's own words and controls (shell/hud-yield.ts)
    for (const [h, b] of huds) h.classList.toggle('hud-yield', hudYields(b, over));
  };
  syncHole();
  window.addEventListener('scroll', syncHole, { passive: true });
  window.addEventListener('resize', syncHole);
  window.addEventListener('load', syncHole);
  void document.fonts?.ready?.then(syncHole);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(syncHole).observe(target);
  // the layers are dealt by the shell; if they arrive after this page's first sync, the next frame catches them
  requestAnimationFrame(syncHole);
  return syncHole;
}

