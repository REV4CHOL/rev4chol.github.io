import { music } from '../lib/music';
import { armPosterLock } from '../lib/poster-lock';
import { cityGate, Gate, LIVE_ANYWAY, LOADING_LINE, NO_3D_LINE, probeGpu, STILL_LINE, STILL_SRC } from '../about/city-gate';
import { LOOKS, nextTime, parseTime, TimeOfDay, TIMES } from '../about/city-sky';
import { browserKey, keyFocusWatch, spacePresses } from '../about/flight-keys';
import { sound } from '../lib/sound';
import { preloadTask } from '../shell/preload';
import { armGlideNav, navNeighbors } from '../lib/swipe-nav';
import { hashSlug } from '../project/dossier';
import { startPage } from '../shell/page';
import '../styles/story.css';

/** The dial's seats — the tour left the section (owner: STORY opens in AUTO on every
 *  platform): AUTO drifts the city on its own, FREE hands over the stick. */
type Mode = 'auto' | 'free';
let mode: Mode = 'auto';
// Who last moved the focus (about/flight-keys.ts): watched from the first moment, so a Tab pressed while the city
// loads counts too
const keyFocus = keyFocusWatch(window);
// The browser's graphics answer, asked once a visit (the page and its preload both want it): each probe makes throwaway
// WebGL contexts
let gateAnswer: Gate | null = null;
const gateNow = (): Gate => (gateAnswer ??= cityGate(probeGpu()));

startPage('story', async ({ site }) => {
  // A BROWSER WITHOUT GRAPHICS ACCELERATION gets the city's still (about/city-gate.ts) — in place before the lock, so
  // the lock counter-zooms it with the canvas
  const gate = gateNow();
  if (gate !== 'live') mountStill();
  // the page rides the plate; the CITY keeps true viewport pixels
  armPosterLock({ exempt: '#a3c, .a3-still', narrow: true });
  // nothing scrolls here since the tour left, so no boundary to check: the
  // glide home arms while the city drifts itself — in FREE the thumb owns
  // the stick and the look, and the page keeps its seat
  armGlideNav({
    ...navNeighbors(site.nav, location.pathname),
    enabled: () => mode === 'auto',
  });
  // A city that cannot mount (its chunk failed twice, or the context was refused) leaves the still, never a black page.
  // The failure is passed on: the boot's self-heal (shell/page.ts) still gives it its one reload per break (a flaky
  // line's second try), and never takes this boot for a good one that may clear its flag
  if (gate === 'live') await armFlight().catch((e: unknown) => { backToStill(); throw e; });
  else offerLive(gate);
}, [
  // THE PRELOAD (owner, 2026-12-09): the city's module where the city will be live, its still where it will not. The
  // city's build (three.js linking its programs, about 3 s here) still comes after the close: not preloadable
  preloadTask('PRELOAD PAGE MEDIA', () => (gateNow() === 'live'
    ? [{ kind: 'module', load: () => import('../about/city3d') }]
    : [{ kind: 'image', url: STILL_SRC, decode: true }])),
], { govern: false }); // the city governs its own quality (about/city-governor.ts); the site's sampler stays off here

/** The still in the canvas's seat; the canvas stands down until the live city is asked for. */
function mountStill(): void {
  const canvas = document.getElementById('a3c');
  if (!canvas) return;
  const img = document.createElement('img');
  img.className = 'a3-still';
  img.src = STILL_SRC;
  img.alt = 'A still of the night city';
  img.decoding = 'async';
  canvas.hidden = true;
  canvas.after(img);
  filmLayersOff(); // (the still is the city's own glass)
}

/** The live city did not come: the still stands in the canvas's seat again (one still, never a second), with no line
 *  of its own (no words exist for it yet: they are the owner's to write). A still that came after the poster lock armed
 *  is counter-zoomed by the lock's next fit, which reads its exempt list afresh. */
function backToStill(): void {
  const canvas = document.getElementById('a3c');
  if (document.querySelector('.a3-still')) { if (canvas) canvas.hidden = true; }
  else mountStill();
  window.dispatchEvent(new Event('resize'));
}

/** THE FILM LAYERS OFF THE CITY (owner: "the whole city is having this window glitch" — the site's grain, a 1:1 noise
 *  tile re-dealt every frame and composited overlay, lands hardest on mid-grey, and the city's dark glass is mid-grey:
 *  every unlit pane crawled with static; the scanlines banded the panes over it). The city fills the viewport, so the
 *  layers are taken off the page whole (display: none): raw glass, and nothing masked out is still composited and
 *  re-dealt over the canvas; the chrome keeps nothing it would miss. */
function filmLayersOff(): void {
  for (const el of [document.getElementById('grain'), document.querySelector<HTMLElement>('.scan-layer')]) {
    if (el) el.style.display = 'none';
  }
}

/** The still's line in the hint's seat; where the browser has 3D at all, the dial's seat offers the live city anyway
 *  (the visitor's own choice, told it will be slow). */
function offerLive(gate: Gate): void {
  const hint = document.getElementById('a3-hint')!;
  hint.hidden = false;
  hint.textContent = gate === 'still' ? STILL_LINE : NO_3D_LINE;
  if (gate !== 'still') return; // no WebGL: nothing to load
  const fly = document.getElementById('a3-fly')!;
  fly.innerHTML = `<button type="button" class="on">${LIVE_ANYWAY}</button>`;
  fly.querySelector('button')!.addEventListener('click', () => {
    sound.click();
    fly.innerHTML = '';
    hint.textContent = LOADING_LINE;
    // after the boot a failure is the page's own to answer: the still and its line come back, and no second try is
    // offered (a failed import stays failed until the page is fetched afresh)
    void armFlight().catch(() => { backToStill(); hint.textContent = STILL_LINE; });
  }, { once: true });
}

/** The time of day the page opens at: the address may ask (?tod=dawn), else the NIGHT (owner: always night; the
 *  switch works for the visit and is not remembered). */
function startTime(): TimeOfDay {
  const fromUrl = new URLSearchParams(location.search).get('tod');
  return fromUrl ? parseTime(fromUrl) : 'night';
}

/** The city mounts lazily (three.js is the story page's private cargo) and
 *  flies itself from the first frame; the dial can hand the stick over. */
async function armFlight(): Promise<void> {
  const canvas = document.getElementById('a3c') as HTMLCanvasElement | null;
  if (!canvas) return;
  canvas.hidden = false; // (back from the still's page: the renderer sizes itself from the laid-out canvas)
  await music.ready(); // (the build holds the main thread: the music is audibly on before it — a loading screen never cuts it)
  const { mountCity3D } = await import('../about/city3d');
  const ride = mountCity3D(canvas, hashSlug('revachol-night-city'));
  document.querySelector('.a3-still')?.remove(); // the live city takes its seat
  filmLayersOff();
  (window as unknown as { rvlRide: typeof ride }).rvlRide = ride; // debug handle for verification

  // -- the flight dial: AUTO (endless drift, the section's opening seat) /
  // FREE (drag-look + WASD; on a phone a stick, lift buttons and a drag) --
  const fly = document.getElementById('a3-fly')!;
  const hint = document.getElementById('a3-hint')!;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const modes: Mode[] = ['auto', 'free'];
  // the one line of controls: FREE's from the markup (a phone's stick version here); AUTO says what is happening and
  // what the other button does (owner's testers, 2026-09-27: a visitor arriving mid-drift had no idea the city could
  // be flown; owner 2026-09-28: plain words — a sentence a stranger can follow, not the house's VERB ▸ NOUN code)
  const FREE_HINT = fine ? hint.textContent! : 'DRAG TO LOOK AROUND ▪ STICK TO MOVE ▪ ▲ ▼ TO RISE / SINK';
  const AUTO_HINT = 'AUTOPILOT IS ON ▪ PRESS FREE TO FLY THE CITY YOURSELF';
  fly.innerHTML = modes
    .map((m) => `<button type="button" data-m="${m}"${m === 'auto' ? ' class="on"' : ''}>${m.toUpperCase()}</button>`)
    .join('');
  const setMode = (m: Mode, boot = false) => {
    mode = m;
    ride.setMode(m);
    document.body.classList.toggle('a3-touch-free', m === 'free' && !fine);
    if (m !== 'free') ride.setStick(0, 0, 0);
    hint.hidden = false;
    hint.textContent = m === 'free' ? FREE_HINT : AUTO_HINT;
    // the seat is drawn by the class (the ▸ mark); aria-pressed says it to a screen reader, as the HUD's switches do
    for (const b of fly.querySelectorAll('button')) {
      const on = b.dataset.m === m;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
    if (!boot) sound.click(); // (the opening seat is set by the house, not a click)
  };
  setMode('auto', true); // every platform opens mid-drift
  fly.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (b) setMode(b.dataset.m as Mode);
  });
  // -- the clock: NIGHT / DUSK / DAWN / HAZE / DAY (owner: a time-of-day
  // system) — settable from the address (?tod=dawn), T cycles it
  const clock = document.getElementById('a3-tod')!;
  clock.innerHTML = TIMES.map((t) => `<button type="button" data-t="${t}">${LOOKS[t].label}</button>`).join('');
  let tod = startTime();
  const setTime = (t: TimeOfDay, instant = false) => {
    tod = t;
    ride.setTime(t, instant);
    for (const b of clock.querySelectorAll('button')) {
      const on = b.dataset.t === t;
      b.classList.toggle('on', on); // (the ◐ mark)
      b.setAttribute('aria-pressed', String(on));
    }
  };
  setTime(tod, true);
  clock.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (b) { setTime(b.dataset.t as TimeOfDay); sound.click(); }
  });
  // free flight: drag anywhere to look (the whole page is the windshield),
  // WASD/arrows to move — on a phone the drag looks, a stick moves, two
  // buttons rise and sink
  let lookId: number | null = null;
  let lx = 0, ly = 0;
  window.addEventListener('pointerdown', (e) => {
    if (mode !== 'free' || lookId !== null) return;
    if ((e.target as Element).closest?.('.a3-fly, .a3-tod, .a3-pad, .a3-lift, .nav, .hud, a, button')) return;
    lookId = e.pointerId; lx = e.clientX; ly = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (lookId !== e.pointerId || mode !== 'free') return;
    ride.look(e.clientX - lx, e.clientY - ly);
    lx = e.clientX; ly = e.clientY;
  });
  const endLook = (e: PointerEvent) => { if (e.pointerId === lookId) lookId = null; };
  window.addEventListener('pointerup', endLook);
  window.addEventListener('pointercancel', endLook);
  if (!fine) { // the stick and the lift buttons (owner: free fly mode on mobile, with touch controls)
    const pad = document.createElement('div');
    pad.className = 'a3-pad'; pad.setAttribute('aria-hidden', 'true');
    const knob = document.createElement('div');
    knob.className = 'a3-pad-knob';
    pad.append(knob);
    const lift = document.createElement('div');
    lift.className = 'a3-lift'; lift.setAttribute('aria-label', 'Rise and sink');
    lift.innerHTML = '<button type="button" data-l="1" aria-label="Rise">▲</button><button type="button" data-l="-1" aria-label="Sink">▼</button>';
    document.body.append(pad, lift);
    let padId: number | null = null;
    let sx = 0, sy = 0, liftV = 0;
    const R = 40;
    const setKnob = (dx: number, dy: number) => { knob.style.translate = `${dx}px ${dy}px`; };
    pad.addEventListener('pointerdown', (e) => {
      if (padId !== null) return;
      padId = e.pointerId; sx = e.clientX; sy = e.clientY;
      try { pad.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer: no capture to take */ }
    });
    pad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== padId) return;
      let dx = e.clientX - sx, dy = e.clientY - sy;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      setKnob(dx, dy);
      ride.setStick(-dx / R, -dy / R, liftV); // (owner: left is left)
    });
    const endPad = (e: PointerEvent) => {
      if (e.pointerId !== padId) return;
      padId = null; setKnob(0, 0); ride.setStick(0, 0, liftV);
    };
    pad.addEventListener('pointerup', endPad);
    pad.addEventListener('pointercancel', endPad);
    for (const b of lift.querySelectorAll<HTMLButtonElement>('button')) {
      const v = Number(b.dataset.l);
      const on = (e: PointerEvent) => { e.preventDefault(); liftV = v; ride.setStick(padId === null ? 0 : undefined, undefined, liftV); };
      const off = () => { if (liftV === v) { liftV = 0; ride.setStick(undefined, undefined, 0); } };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
      b.addEventListener('pointerleave', off);
    }
  }
  window.addEventListener('keydown', (e) => {
    if (browserKey(e)) return; // (Back, Forward and the browser's shortcuts: never cancelled, never flown by)
    // Space on a button the keyboard focused presses it, as on any page; a mouse visitor's Space still rises
    if (spacePresses(e.key.toLowerCase(), mode, !!(e.target as Element).closest?.('button'), keyFocus())) return;
    ride.keys.add(e.key.toLowerCase());
    if (e.key.toLowerCase() === 't' && !e.repeat && !(e.target as Element).closest?.('input, textarea')) { setTime(nextTime(tod)); sound.click(); }
    // the windshield owns these keys mid-flight — the page must not scroll
    if (mode === 'free' && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) {
      e.preventDefault();
    }
  });
  // (a Mac sends no keyup for a letter let go while Cmd is held: Cmd's own release lets go of everything)
  window.addEventListener('keyup', (e) => {
    if (e.key === 'Meta') ride.keys.clear();
    else ride.keys.delete(e.key.toLowerCase());
  });
  window.addEventListener('blur', () => ride.keys.clear());
}
