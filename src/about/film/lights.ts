/** WHAT STANDS ON THE FILM'S PICTURE: the photo and the signal, both light from the building's roof (owner, 2026-12-30; as a
 *  projection in the film's own light since 2026-12-31: holo.ts, and where that cannot be drawn the plain photo), their beams, and the facts, each put where page.ts says it is, frame by frame, writing only what has changed; and what stands
 *  still at the picture's foot: the sign that a click goes on, and the row of the stops. */
import { aboutPortrait, type SiteContent } from '../../lib/content';
import { reducedMotion } from '../../lib/env';
import type { FilmStage, Glow, Mark, Sky } from './contract';
import { handStrip } from './hand';
import { fitOf, leanOf, lightOf, openHolo, powerOf, REST, riser, sheetOf } from './holo';
import { beamEnds, faceLaid, LAST, onPicture, signalLaid, type Frame, type Rect } from './plan';

const LIME = '#C8FF00';
const id = <T extends HTMLElement = HTMLElement>(name: string): T => document.getElementById(name) as T;
const deco = (cls: string): HTMLElement => { const i = document.createElement('i'); i.className = cls; i.setAttribute('aria-hidden', 'true'); return i; };
const shade = (on: number): string => (on <= 0 ? '0' : on >= 1 ? '1' : on.toFixed(3));

const said = new WeakMap<Element, Record<string, string>>();
function style(el: HTMLElement | SVGElement, name: string, v: string): void {
  let o = said.get(el);
  if (!o) said.set(el, (o = {}));
  if (o[name] === v) return;
  o[name] = v;
  el.style.setProperty(name, v);
}
/** Lit (its flicker plays: film.css) once its light is more than half there, out when it is nearly gone. */
function lit(el: Element, on: number): void {
  const is = el.classList.contains('is-on');
  if (!is && on > 0.5) el.classList.add('is-on');
  else if (is && on < 0.15) el.classList.remove('is-on');
}

/** THE PHOTO: the file itself, laid out a little larger than it is seen and scaled down to it, so that it stays sharp and the
 *  train's turning lays nothing out again (plan.ts faceLaid). */
export function photo(site: SiteContent): { put(x: number, foot: number, w: number, on: number, rest: boolean): void } {
  const fig = id('f-face'), url = aboutPortrait();
  if (!url) return { put: () => {} };
  const img = document.createElement('img');
  img.alt = `${site.name}, portrait`;
  img.decoding = 'async';
  img.draggable = false;
  img.src = url;
  fig.style.setProperty('--src', `url("${url}")`);
  fig.replaceChildren(img, deco('f-sheen'), deco('f-slip'), deco('f-slip'), deco('f-corners'));
  const calm = reducedMotion();
  let set = 0;
  return {
    put(x, foot, w, on, rest) {
      style(fig, 'opacity', shade(on));
      lit(fig, on);
      if (on <= 0 || w < 2) { set = 0; return; } // (it comes up anew: laid out anew)
      const laid = faceLaid(set, w);
      if (laid !== set) { set = laid; style(fig, '--w', `${set}px`); }
      // (it floats by whole px, and rests on whole px of the screen: as sharp afloat as standing)
      const d = devicePixelRatio, px = (v: number) => (rest ? Math.round(v * d) / d : v), float = calm ? 0 : Math.round(1.6 * Math.sin(performance.now() / 1100));
      // (scaled about the middle of its foot, film.css: what is seen is `w` wide and stands there)
      style(fig, 'transform', `translate(${px(x - set / 2)}px, ${px(foot - set * 1.25 + float)}px) scale(${(w / set).toFixed(4)})`);
    },
  };
}

/** Where the two holograms stand, css px: the photo's middle and width, the board's middle and its size. */
export interface Stand { x: number; y: number; w: number; bx: number; by: number; bw: number; bh: number }
export interface Holograms {
  /** The state of this frame, asked for before the picture is painted: what the roof throws, for the stage; null where the plain photo and the plain beams stand. */
  shine(at: Stand, m: FilmStage['marks'], sky: Sky): Glow | null;
  /** The photo itself, as `shine` had it; `most`: the widest it is ever shown. */
  put(at: Stand, most: number, sky: Sky): void;
  /** ... and, in the same frame, on a picture that is kept (holo.ts). */
  onto(g: CanvasRenderingContext2D, k: number): void;
  end(): void;
}
/** THE PHOTO AND THE BOARD AS LIGHT. `again`: the photo can be drawn now, a page that stands still is to paint once more. */
export function hologram(again: () => void): Holograms {
  const url = aboutPortrait(), calm = reducedMotion(), made = url ? openHolo(url, again) : null, rises = [riser(), riser()] as const, board: Glow['board'] = { on: 0, x: 0, y: 0, fromX: 0, fromY: 0, power: 1, hw: 1, hh: 1, unit: 1 };
  const glow: Glow = { on: 0, x: 0, y: 0, w: 1, fromX: 0, fromY: 0, power: 1, lean: [0, 0], small: null, board };
  let fit = REST, sheet = 0;
  if (made) id('f-face').after(made.canvas);
  /** how far one of them is turned on: all of it at once with MOTION OFF */
  const up = (i: 0 | 1, on: number, t: number): number => (calm ? (on > 0.5 ? 1 : 0) : rises[i].step(on, t));
  return {
    shine(at, m, sky) {
      if (!made || made.state === 'gone') return null;
      const t = sky.clock, far = up(0, made.state === 'stands' ? Math.min(m.face.on, m.roofFace.on) : 0, t);
      fit = calm ? REST : fitOf(t); sheet = sheetOf(far);
      glow.on = lightOf(far); glow.x = at.x; glow.y = at.y; glow.w = at.w; glow.fromX = m.roofFace.x; glow.fromY = m.roofFace.y; glow.power = calm ? 1 : powerOf(t, fit); glow.small = made.small;
      leanOf(at.x, at.w, sky, glow.lean);
      board.on = lightOf(up(1, Math.min(m.signal.on, m.roofSignal.on), t)); board.x = at.bx; board.y = at.by; board.hw = at.bw / 2; board.hh = at.bh / 2; board.unit = at.w; board.fromX = m.roofSignal.x; board.fromY = m.roofSignal.y; board.power = calm ? 1 : powerOf(t);
      return glow;
    },
    put(at, most, sky) { made?.put(at.x, at.y, at.w, most, sheet, sky, fit, glow); },
    onto(g, k) { made?.onto(g, k); },
    end() { made?.destroy(); },
  };
}

/** THE SIGNAL: the link, its words a line each. `size` gives its box as seen for a size of its words (laid out and measured only
 *  when that leaves the laid-out one: plan.ts signalLaid), `put` its middle. */
export function signal(words: readonly string[]): { link: HTMLAnchorElement; size(s: number, u: number): { w: number; h: number }; again(): void; put(x: number, y: number, on: number): void } {
  const link = id<HTMLAnchorElement>('f-signal');
  const lines = words.flatMap((w, i) => { const s = document.createElement('span'); s.className = 'f-word'; s.textContent = w; return i ? [' ', s] : [s]; });
  link.replaceChildren(deco('f-sheet'), deco('f-corners'), ...lines, deco('f-hand'));
  id('film').style.setProperty('--hand', `url("${handStrip(LIME)}")`);
  let laid = 0, by = 0, k = 1, box = { w: 0, h: 0 };
  const seen = { w: 0, h: 0 };
  return {
    link,
    size(s, u) {
      const px = signalLaid(u === by ? laid : 0, s);
      if (px !== laid || u !== by) {
        laid = px; by = u;
        style(link, '--s', `${px}px`);
        style(link, 'transform', 'none'); // (measured without the scale it wears)
        const b = link.getBoundingClientRect();
        box = { w: b.width, h: b.height };
      }
      k = s / laid;
      seen.w = box.w * k; seen.h = box.h * k;
      return seen;
    },
    again() { laid = 0; }, // (a face has come in: its letters are other)
    put(x, y, on) {
      lit(link, on);
      style(link, 'opacity', link.classList.contains('is-on') ? shade(Math.min(1, on * 1.8)) : '0'); // (the light first, then the words written in it)
      style(link, 'transform', `translate(${Math.round(x - box.w / 2)}px, ${Math.round(y - box.h / 2)}px) scale(${k.toFixed(4)})`); // (about its middle)
    },
  };
}

export function facts(): { readonly box: { w: number; h: number }; again(): void; put(x: number, y: number, on: number): void } {
  const el = id('f-facts'), box = { w: 0, h: 0 };
  const again = () => { box.w = el.offsetWidth; box.h = el.offsetHeight; };
  again();
  return {
    box, again,
    put(x, y, on) {
      style(el, 'opacity', shade(on));
      if (on > 0) style(el, 'transform', `translate(${Math.round(x)}px, ${Math.round(y)}px)`);
    },
  };
}

/** THE CUE: a click goes on (owner, 2026-12-30: "I prefer clicking instead"). The words with the hand's sign, or the sign
 *  alone. For the eye: a reader has the page's text whole, and the row of the stops. */
export function cue(words: string): { show(said: boolean): void; hide(): void } {
  const el = deco('f-cue'), text = document.createElement('b');
  text.textContent = words;
  el.append(text, deco('f-hand'));
  id('film').append(el);
  return { show(said) { el.classList.toggle('is-said', said); el.classList.add('is-up'); }, hide() { el.classList.remove('is-up'); } };
}

/** THE ROW OF THE STOPS, a mark each, and a stop back from the second on. */
export function trail(go: (n: number) => void, back: () => void, word: string): { at(n: number): void } {
  const row = document.createElement('nav');
  row.className = 'f-trail';
  row.setAttribute('aria-label', 'The film');
  row.dataset.cursor = ''; // (the film's own tag is not theirs: src/shell/cursor.ts)
  const button = (cls: string, label: string, does: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.setAttribute('aria-label', label);
    // (a press of the mouse leaves no focus on it: Space and Enter go on with the film)
    b.addEventListener('click', (e) => { if (e.detail > 0) b.blur(); does(); });
    row.append(b);
    return b;
  };
  const marks = Array.from({ length: LAST + 1 }, (_, n) => button('f-mark', `Go to ${n + 1} of ${LAST + 1}`, () => go(n)));
  const less = button('f-back', 'Back one stop', back);
  less.textContent = `◂ ${word}`;
  // (before the signal: Tab comes to the row first, and to the signal, which takes the film to its last stop, after it)
  id('f-signal').before(row);
  let was = -1;
  return {
    at(n) {
      if (n === was) return;
      marks[was]?.removeAttribute('aria-current');
      marks[(was = n)].setAttribute('aria-current', 'step');
      // (a focus it holds is not left on something that is gone)
      if (n === 0 && document.activeElement === less) marks[0].focus();
      less.classList.toggle('is-there', n > 0);
    },
  };
}

/** THE BEAMS, 0 the photo's and 1 the signal's: from the projector on the roof to the edges of what it shows. */
export function beams(): { put(i: 0 | 1, from: Mark, q: Rect, on: number): void } {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'f-beams');
  svg.setAttribute('aria-hidden', 'true');
  const stop = (at: number, a: number) => `<stop offset="${at}" stop-color="${LIME}" stop-opacity="${a}"/>`, line = (a: number) => `<path fill="none" stroke="${LIME}" stroke-opacity="${a}"/>`;
  svg.innerHTML = [0, 1].map((i) => `<linearGradient id="f-beam-${i}" gradientUnits="userSpaceOnUse">${stop(0, 0.5)}${stop(0.35, 0.2)}${stop(1, 0.07)}</linearGradient>`
    + `<g><path fill="url(#f-beam-${i})"/>${line(0.34)}${line(0.16)}</g>`).join('');
  id('f-box').after(svg);
  const groups = [...svg.querySelectorAll('g')], fades = [...svg.querySelectorAll('linearGradient')], drawn = ['', ''];
  return {
    put(i, from, q, on) {
      const g = groups[i];
      style(g, 'opacity', shade(on));
      lit(g, on);
      if (on <= 0) return;
      const [x, y, ax, ay, bx, by] = [from.x, from.y, ...beamEnds(from.x, from.y, q)].map((v) => Math.round(v * 2) / 2), key = `${x} ${y} ${ax} ${ay} ${bx} ${by}`;
      if (key === drawn[i]) return;
      drawn[i] = key;
      const ray = (t: number) => `M${x} ${y}L${ax + (bx - ax) * t} ${ay + (by - ay) * t}`, [fill, edges, inner] = g.children;
      fill.setAttribute('d', `M${x - 2} ${y}L${ax} ${ay}L${bx} ${by}L${x + 2} ${y}Z`);
      edges.setAttribute('d', ray(0) + ray(1));
      inner.setAttribute('d', ray(0.3) + ray(0.62));
      for (const [n, v] of Object.entries({ x1: x, y1: y, x2: (ax + bx) / 2, y2: (ay + by) / 2 })) fades[i].setAttribute(n, String(v));
    },
  };
}

/** Where things stand on the last picture kept, when no engine says so any more: the facts and the signal by the picture's
 *  own measures; the photo and the beams are not put on a picture they may not belong to. */
export function restMarks(place: number, w: number, f: Frame): FilmStage['marks'] {
  const at = (x: number, y: number, on: boolean): Mark => { const [X, Y] = onPicture(x, y, w, f.h); return { x: X, y: Y, k: 7.4 * f.u, on: on ? 1 : 0 }; };
  return { face: at(0, 0, false), roofFace: at(0, 0, false), roofSignal: at(0, 0, false), facts: at(0.588, 0.315, place === LAST - 1), signal: at(0.575, 0.24, place === LAST) };
}
