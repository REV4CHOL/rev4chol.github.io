/** THE LIST'S CITY AND ITS MACHINES (owner, 2026-10-13: "decoration art filling up the two sides' negative space and
 *  the background … our art direction mixing with 8bit … an animated 8bit city in the black background too" — "keep
 *  all the projects all perfectly readable in the middle"; then the machines, opened up and floating, "a mix between 3D
 *  and pixel arts", "highly customised", "more crazy"). Under THE LIST, three layers on one grid of 8-bit pixels:
 *  - the city (works/pixel-city.ts, painted by works/city-picture.ts): one small canvas blown up by a whole number of the
 *    screen's pixels;
 *  - the machines (works/list-machines.ts, three.js, loaded when THE LIST first opens on a wide screen): the GRADE bay
 *    left, the CUT bay right, the conduit between them behind the list;
 *  - the ink: the callouts' dotted leaders, ending in lime dots on the parts.
 *  Over them, the site's hardware in each margin (works/list-art.ts): the bay's lime plate and the film it has cued, a
 *  spine of readouts at the screen's edge, the callouts' labels; the column's own rule, dotted and ticked, is the
 *  city's. The reading column's
 *  black is the list's own CSS band: nothing here is ever under a title.
 *
 *  Everything steps twelve times a second. A margin under 80 plate px (a phone, an upright tablet) builds nothing; under
 *  300 it keeps the city and the hardware but no machines. A laptop's plate (under 1,792) narrows the column to leave its
 *  margins 300 (works/list-art.ts columnFor; 2026-11-24), and so does a tablet's screen held on its side, down to a
 *  column of 560 (COLUMN_TOUCH_MIN): the page sets that layout, never this. A phone's reel builds none. On touch the
 *  machines cue the row a finger is on and go back to their own round when it lifts. CALM draws one still
 *  frame; the LITE tier draws the city's still, the machines moving over it (owner, 2026-11-24: "Animate them
 *  anyway"); the list's closing, or a hidden tab, stops it all. */
import { reducedMotion, touchLayout } from '../lib/env';
import { posterZoom } from '../lib/poster-lock';
import { quality } from '../lib/quality';
import { sessionTag } from '../shell/session-tag';
import { CityPicture } from './city-picture';
import { columnFor, conduitRun, listPointer, Side, sideLayout, SPINES, TAGS } from './list-art';
import type { Anchor, MachineFilm, Machines, Stage } from './list-machines';
import { cueAt } from './machines';
import { REEL_QUERY } from './reel';
import { cityScale, frameAt, INK, Plan, planCity, STEPS } from './pixel-city';

export interface ListDeco { start(): void; stop(): void }

const SEED = 0x2e7ac;

export function mountListDeco(listEl: HTMLElement, films: MachineFilm[]): ListDeco {
  const main = listEl.parentElement!;
  const root = document.createElement('div');
  root.id = 'list-deco';
  root.setAttribute('aria-hidden', 'true');
  root.hidden = true;
  main.insertBefore(root, listEl);
  const layer = (cls: string) => { const c = document.createElement('canvas'); c.className = `ld-layer ${cls}`; root.append(c); return c; };
  const city = layer('ld-city'), gl = layer('ld-machines'), inkC = layer('ld-ink');
  const cctx = city.getContext('2d', { alpha: false }), ictx = inkC.getContext('2d');
  const hud = document.createElement('div');
  hud.className = 'ld-hud';
  root.append(hud);

  let session = 'RVL-0000';
  try { session = sessionTag(sessionStorage.getItem('rvl-sid')); } catch { /* no storage */ }

  let plan: Plan | null = null;
  let picture: { city: CityPicture; frame: ImageData } | null = null;
  let D = 4, Z = 1, DPR = 1;
  let sides: [Side, Side] | null = null;
  let machines: Machines | null = null, loading = false, machinesOff = false;
  let stage: Stage | null = null;
  let cueEls: HTMLElement[] = [], labels: Record<'left' | 'right', HTMLElement[]> = { left: [], right: [] };
  let running = false, raf = 0, lastF = -1, t0 = performance.now();
  let pointed: number | null = null, lookAt: [number, number] | null = null;

  const lite = () => quality.tier() === 0;
  // the machines move at every tier (owner, 2026-11-24: "Animate them anyway"): CALM alone stills them. The city keeps
  // LITE's still, drawn once a build and held (`cityF`), so the lightest tier pays only for the machines
  const still = () => reducedMotion();
  const cityStill = () => still() || lite();
  let cityF = -1, accent = '';

  /* ------------------------------------------------------------ the build -- */

  const build = () => {
    Z = posterZoom(); DPR = window.devicePixelRatio || 1;
    const plateW = window.innerWidth / Z, plateH = window.innerHeight / Z;
    // the pointer as the page reads it (works.ts): a tablet lays its margins on its own, narrower column
    // (a narrow PC window, `rvl-narrow`, is laid out as a tablet: lib/window-fit.ts)
    const pointer = listPointer(!touchLayout(), window.matchMedia(REEL_QUERY).matches), touch = pointer === 'touch';
    const l = sideLayout(plateW, plateH, 'left', touch), r = sideLayout(plateW, plateH, 'right', touch);
    hud.replaceChildren(); cueEls = []; labels = { left: [], right: [] };
    const built = !!l && !!r && !!cctx && pointer !== 'none';
    document.documentElement.classList.toggle('rvl-list-city', built); // (the list's black narrows to its band: CSS)
    root.hidden = !built; // (a phone shows nothing of it at all)
    if (!built || !l || !r) { plan = null; picture = null; sides = null; return; }
    sides = [l, r];
    // one grid: whole screen pixels a city pixel, every layer sized in plate px to land on them exactly
    const dw = Math.round(window.innerWidth * DPR), dh = Math.round(window.innerHeight * DPR);
    D = cityScale(dh);
    const W = Math.ceil(dw / D), H = Math.ceil(dh / D);
    for (const c of [city, gl, inkC]) { c.style.width = `${(W * D) / (Z * DPR)}px`; c.style.height = `${(H * D) / (Z * DPR)}px`; }
    city.width = inkC.width = W; city.height = inkC.height = H;
    const cx = W / 2, hw = ((columnFor(plateW, touch) / 2) * Z * DPR) / D;
    plan = planCity(SEED, W, H, [Math.round(cx - hw), Math.round(cx + hw)]);
    const frame = cctx!.createImageData(W, H);
    picture = { city: new CityPicture(plan, frame.data), frame };
    for (const s of sides) buildHardware(s);
    // the machines: the slots in the city's pixels
    const px = (v: number) => (v * Z * DPR) / D;
    const slots = [...l.slots, ...r.slots].map((s) => ({ key: s.key, x: px(s.x), y: px(s.y), w: px(s.w), h: px(s.h) }));
    const run = conduitRun(l, r);
    const bed = r.slots.find((s) => s.key === 'flatbed');
    stage = {
      W, H, slots,
      conduit: run ? { x0: px(run.x0), x1: px(run.x1), y: px(run.y) } : null,
      sheep: bed ? { x0: px(bed.x + bed.w * 0.1), x1: px(bed.x + bed.w * 0.9), y: px(bed.y + bed.h * 0.04) } : null,
      moon: plan.moon,
    };
    gl.hidden = !slots.length || machinesOff;
    if (slots.length && !machinesOff) ensureMachines();
    machines?.layout(stage);
    lastF = -1; cityF = -1;
  };

  const ensureMachines = () => {
    if (machines || loading) return;
    loading = true;
    import('./list-machines').then(({ createMachines }) => {
      loading = false;
      machines = createMachines(gl, films, session, () => { if (still()) kick(); });
      if (!machines) { machinesOff = true; gl.hidden = true; return; }
      gl.addEventListener('webglcontextlost', () => { machines = null; machinesOff = true; gl.hidden = true; });
      if (stage) machines.layout(stage);
      lastF = -1; kick();
    }).catch(() => { loading = false; machinesOff = true; gl.hidden = true; });
  };

  const buildHardware = (s: Side) => {
    const el = document.createElement('div');
    el.className = `ld-side ld-${s.side}`;
    const spine = document.createElement('span');
    spine.className = 'ld-spine micro';
    spine.textContent = SPINES[s.side];
    spine.style.left = `${s.spine}px`;
    el.append(spine);
    if (s.tag) {
      const tag = document.createElement('span');
      tag.className = 'ld-tag micro';
      Object.assign(tag.style, { left: `${s.tag.x}px`, top: `${s.tag.y}px`, width: `${s.tag.w}px` });
      tag.textContent = TAGS[s.side];
      const cue = document.createElement('span');
      cue.className = 'ld-cue micro';
      Object.assign(cue.style, { left: `${s.tag.x}px`, top: `${s.tag.y + 34}px`, width: `${s.tag.w}px` });
      cueEls.push(cue);
      el.append(tag, cue);
    }
    hud.append(el);
  };

  /* ------------------------------------------------------------ a frame -- */

  /** The city, worked out in memory and handed to its canvas in one call (works/city-picture.ts). */
  const drawCity = (f: number, t: number) => {
    picture!.city.draw(f, t);
    cctx!.putImageData(picture!.frame, 0, 0);
  };

  /** The callouts: labels in their margin's label lane, a dotted leader to the part, a lime dot on it. */
  const drawCallouts = (anchors: Anchor[]) => {
    if (!ictx || !sides) return;
    ictx.clearRect(0, 0, inkC.width, inkC.height);
    const toPlate = (v: number) => (v * D) / (Z * DPR);
    for (const s of sides) {
      const lane = s.labels, mine = anchors.filter((a) => a.side === s.side).sort((a, b) => a.y - b.y);
      const els = labels[s.side];
      while (els.length < mine.length) { const e = document.createElement('span'); e.className = 'ld-call micro'; hud.append(e); els.push(e); }
      els.forEach((e, i) => { e.hidden = !lane || i >= mine.length; });
      if (!lane) continue;
      let floor = -Infinity;
      mine.forEach((a, i) => {
        const e = els[i];
        if (e.dataset.text !== a.text) { // KEY :: over its value, the site's readout stacked to fit the lane
          e.dataset.text = a.text;
          const m = /^(.*? (?:::|▸))\s(.+)$/.exec(a.text);
          const k = document.createElement('b');
          k.textContent = m ? m[1] : a.text;
          e.replaceChildren(k);
          if (m) e.append(document.createElement('br'), m[2]);
        }
        e.style.maxWidth = `${Math.round(lane[1] - lane[0])}px`;
        e.style.textAlign = s.side === 'left' ? 'right' : 'left';
        const y = Math.max(floor + 40, toPlate(a.y) - 7);
        floor = y;
        e.style.top = `${Math.round(y)}px`;
        if (s.side === 'left') { e.style.left = ''; e.style.right = `${Math.round(window.innerWidth / Z - lane[1])}px`; }
        else { e.style.right = ''; e.style.left = `${Math.round(lane[0])}px`; }
        // the leader, in the city's pixels: from the label's end to the part, every other pixel
        const lx = Math.round(((s.side === 'left' ? lane[1] + 6 : lane[0] - 6) * Z * DPR) / D), ly = Math.round(((y + 7) * Z * DPR) / D);
        const ax = Math.round(a.x), ay = Math.round(a.y);
        const steps = Math.max(Math.abs(ax - lx), Math.abs(ay - ly));
        ictx.fillStyle = INK.boneDim;
        for (let k = 0; k <= steps; k += 2) ictx.fillRect(Math.round(lx + ((ax - lx) * k) / Math.max(1, steps)), Math.round(ly + ((ay - ly) * k) / Math.max(1, steps)), 1, 1);
        ictx.fillStyle = INK.signal; ictx.fillRect(ax - 1, ay - 1, 2, 2);
      });
    }
  };

  const cueNow = (f: number) => (pointed ?? cueAt(f, films.length));
  const draw = (f: number) => {
    if (!plan || !cctx) return;
    const s = still();
    const cf = cityStill() ? 60 : f;
    if (cf !== cityF || !cityStill()) { cityF = cf; drawCity(cf, cf / STEPS); }
    const cue = cueNow(f);
    const film = films[cue];
    const line = film ? `CUE ▸ ${film.slug.toUpperCase()}` : 'CUE ▸ STANDING BY';
    for (const e of cueEls) if (e.textContent !== line) e.textContent = line;
    const ink = film?.accent ?? INK.signal;
    if (ink !== accent) { accent = ink; root.style.setProperty('--ld-accent', ink); } // (a write restyles all that reads it)
    if (machines && stage && !gl.hidden) {
      machines.draw(f, { cue, held: pointed !== null, look: lookAt, still: s });
      drawCallouts(machines.anchors());
    } else if (ictx) { ictx.clearRect(0, 0, inkC.width, inkC.height); for (const side of ['left', 'right'] as const) for (const e of labels[side]) e.hidden = true; }
  };

  /* ------------------------------------------------------------- the clock -- */

  const tick = () => {
    raf = 0;
    if (!running) return;
    const f = still() ? 60 : frameAt((performance.now() - t0) / 1000);
    if (f !== lastF) { lastF = f; draw(f); }
    if (!still()) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (running && !raf) { lastF = -1; raf = requestAnimationFrame(tick); } };
  quality.on(() => { if (running) { build(); kick(); } });
  new MutationObserver(() => kick()).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  let resizeT = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = window.setTimeout(() => { if (running) { build(); kick(); } }, 150); });

  // pointing at a film cues it on every screen, and the totem's eye turns to it
  const slugOf = (row: Element | null) => row?.getAttribute('href')?.match(/[?&]p=([a-z0-9-]+)/)?.[1] ?? null;
  const point = (row: HTMLElement | null) => {
    const slug = slugOf(row), i = slug ? films.findIndex((f) => f.slug === slug) : -1;
    pointed = i >= 0 ? i : null;
    if (row && pointed !== null) {
      const r = row.getBoundingClientRect();
      lookAt = [((r.left + r.width / 2) * DPR) / D, ((r.top + r.height / 2) * DPR) / D];
    } else lookAt = null;
    if (still()) kick();
  };
  listEl.addEventListener('pointerover', (e) => point((e.target as Element).closest<HTMLElement>('.fl-row')));
  listEl.addEventListener('pointerleave', () => point(null));
  listEl.addEventListener('focusin', (e) => point((e.target as Element).closest<HTMLElement>('.fl-row')));
  listEl.addEventListener('focusout', () => point(null));

  (window as unknown as { rvlListDeco: unknown }).rvlListDeco = { // a debug handle for verification
    frame: (f: number) => draw(f),
    point: (slug: string | null) => point(slug ? listEl.querySelector<HTMLElement>(`.fl-row[href*="p=${slug}"]`) : null),
    rigs: () => machines?.debug() ?? [],
    stage: () => stage,
    info: () => ({ running, built: !!plan, scale: D, w: city.width, h: city.height, machines: !!machines, loading, off: machinesOff, slots: stage?.slots.map((s) => s.key) ?? [] }),
  };

  return {
    start() {
      if (running) return;
      running = true;
      root.hidden = false;
      build();
      t0 = performance.now() - 4000; // (a still lands mid-scene: the first train under way)
      kick();
    },
    stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      root.hidden = true;
      document.documentElement.classList.remove('rvl-list-city');
    },
  };
}
