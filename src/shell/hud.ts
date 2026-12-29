import { calmActive, toggleCalm } from '../lib/motion';
import { music } from '../lib/music';
import { sound } from '../lib/sound';
import { sessionTag } from './session-tag';
import { switchLabel } from './switches';

export interface Hud {
  setCoords(x: number, y: number): void;
  setCount(n: number): void;
}

const pad = (n: number, w: number) => String(Math.max(0, Math.floor(n))).padStart(w, '0');

/** HH:MM:SS:FF at 24 frames a second. */
export function timecode(ms: number): string {
  const f = Math.floor((ms % 1000) / (1000 / 24));
  const s = Math.floor(ms / 1000);
  return `${pad(s / 3600, 2)}:${pad((s / 60) % 60, 2)}:${pad(s % 60, 2)}:${pad(f, 2)}`;
}

/** Whether a tick writes the timecode: not while the page is hidden, and not while the readout is not displayed (a phone
 *  never shows it, the review's scan, 2026-12-23). `shown` costs a computed style, so it is asked once in `every` ms and
 *  the answer kept: often enough for a turned phone, a tablet, or WORK's strip taking the foot after the HUD mounted. */
export function readoutGate(shown: () => boolean, hidden: () => boolean, every = 1000): (now: number) => boolean {
  let seen = false;
  let readAt = -Infinity;
  return (now) => {
    if (hidden()) return false;
    if (now - readAt >= every) { seen = shown(); readAt = now; }
    return seen;
  };
}

/** Writes a readout: its own text node in place, and only when it says something else. (`textContent` put a new node in at
 *  every write, 34 a second on WORK though nothing had moved: the styles, then the whole page laid out again. The boxes the
 *  two stand in do the rest: `.hud-bl, .hud-br` in components.css.) */
export function writer(el: Element): (text: string) => void {
  const node = el.firstChild as Text;
  let says = node.data;
  return (text) => { if (text !== says) node.data = says = text; };
}

export function mountHud(): Hud {
  // The foot readouts (the pointer's X:Y; a timecode rewritten 24 times a second and the session tag) are decoration,
  // hidden from a screen reader (the review's walkthroughs, 2026-12-08). Never on `tr` or on the `.hud` class: the
  // switch row must stay reachable and say its state.
  const bl = document.createElement('div');
  bl.className = 'hud hud-bl micro';
  bl.setAttribute('aria-hidden', 'true');
  bl.innerHTML = `<span id="hud-coords">X:0000 Y:0000</span>`;

  const br = document.createElement('div');
  br.className = 'hud hud-br micro';
  br.setAttribute('aria-hidden', 'true');
  let sid = 'RVL-0000';
  try {
    sid = sessionTag(sessionStorage.getItem('rvl-sid'));
    sessionStorage.setItem('rvl-sid', sid);
  } catch { /* ok */ }
  // the tag goes in as text, never as markup (security review 2026-10-07)
  br.innerHTML = `<span id="hud-tc">00:00:00:00</span> · <span class="hud-sid"></span>`;
  (br.querySelector('.hud-sid') as HTMLElement).textContent = sid;

  const tr = document.createElement('div');
  tr.className = 'hud hud-tr micro';
  // the switches in full words (owner 2026-09-28, plain words: MUS and MTN were the house's abbreviations), each
  // saying its state in words too (switchLabel; the review's walkthroughs, 2026-09-30), a mark between them. To a screen
  // reader each keeps one name and aria-pressed says the state (as the player's bar does): "MUSIC OFF, not pressed"
  // could be heard as on
  const sep = '<span class="hud-sep" aria-hidden="true">▪</span>';
  tr.innerHTML = `<span id="hud-count"></span> <button id="hud-snd" aria-label="SFX" aria-pressed="${sound.enabled}" title="Sound effects: on / off">${switchLabel('SFX', sound.enabled)}</button>${sep}<button id="hud-mus" aria-label="MUSIC" aria-pressed="${music.enabled}" title="Music: on / off">${switchLabel('MUSIC', music.enabled)}</button>${sep}<button id="hud-mtn" aria-label="MOTION" aria-pressed="${!calmActive()}" title="Motion: full / calm (the page reloads)">${switchLabel('MOTION', !calmActive())}</button>`;

  document.body.append(bl, br);
  // the switches stand right under the menu, so Tab reaches them right after it, not after the whole page
  const nav = document.querySelector('header.nav');
  if (nav) nav.after(tr); else document.body.append(tr);

  const tc = writer(br.querySelector('#hud-tc')!);
  const t0 = performance.now();
  // (the clock runs from t0, so a tick that writes nothing loses nothing)
  const writes = readoutGate(
    () => typeof getComputedStyle !== 'function' || getComputedStyle(br).display !== 'none',
    () => document.hidden === true,
  );
  setInterval(() => {
    const now = performance.now();
    if (writes(now)) tc(timecode(now - t0));
  }, 42);

  const snd = tr.querySelector('#hud-snd') as HTMLButtonElement;
  const showSound = (on: boolean) => { snd.textContent = switchLabel('SFX', on); snd.setAttribute('aria-pressed', String(on)); };
  snd.addEventListener('click', () => {
    const on = sound.toggle();
    showSound(on);
    if (on) {
      sound.click(); // audible confirmation — re-enabling must be heard
    }
  });

  const mus = tr.querySelector('#hud-mus') as HTMLButtonElement; // MUSIC (owner): the one track, site-wide, its own switch
  const showMusic = (on: boolean) => { mus.textContent = switchLabel('MUSIC', on); mus.setAttribute('aria-pressed', String(on)); };
  mus.addEventListener('click', () => {
    showMusic(music.toggle());
    sound.click();
  });
  // A page shown again from the back cache keeps the switches it was put away with, though a choice may have changed on
  // another page meanwhile, and no page head runs to read them again (the quality-of-life round's check: SFX and MOTION
  // pressed on CONTACT, then Back, and ABOUT still said ON to both and still sounded). page.ts has the music read its
  // choice afresh first (its listener stands from before the shell mounted). The effects read theirs here, from the
  // key lib/sound.ts keeps. Motion is wired as each page mounts, so a motion choice changed elsewhere (the key
  // lib/motion.ts and every page head read) reloads the page: the same honest re-wire as the switch's own press.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    let calm = calmActive();
    try { calm = localStorage.getItem('rvl-motion') === 'calm'; } catch { /* the choice as it was */ }
    if (calm !== calmActive()) { location.reload(); return; }
    try { sound.enabled = localStorage.getItem('rvl-sound-v2') !== 'off'; } catch { /* the choice as it was */ }
    showSound(sound.enabled);
    showMusic(music.enabled);
  });
  const mtn = tr.querySelector('#hud-mtn') as HTMLButtonElement;
  mtn.addEventListener('click', () => {
    toggleCalm();
    // every page wires its motion at mount — a reload is the honest re-wire
    location.reload();
  });

  const coords = writer(bl.querySelector('#hud-coords')!);
  const count = tr.querySelector('#hud-count') as HTMLElement;
  return {
    setCoords: (x, y) => coords(`X:${pad(Math.abs(x), 4)} Y:${pad(Math.abs(y), 4)}`),
    setCount: (n) => { count.textContent = `${pad(n, 2)} PROJECTS LOADED ·`; },
  };
}
