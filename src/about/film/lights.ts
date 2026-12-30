/** WHAT STANDS ON THE FILM'S PICTURE: the photo and the signal, both light from the building's roof (owner, 2026-12-30), their
 *  beams, and the facts. Each is put where page.ts says it is, frame by frame, and writes only what has changed. */
import { aboutPortrait, type SiteContent } from '../../lib/content';
import { reducedMotion } from '../../lib/env';
import type { FilmStage, Mark } from './contract';
import { handStrip } from './hand';
import { beamEnds, LAST, type Frame, type Rect } from './plan';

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

/** THE PHOTO: the file itself, laid out at its real size on the screen whenever the camera rests, never stretched. */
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
      if (on <= 0 || w < 2) return;
      if (!set || (rest && Math.abs(w - set) > 0.6)) { set = Math.round(w); style(fig, '--w', `${set}px`); }
      // (it floats by whole px, and rests on whole px of the screen: as sharp afloat as standing)
      const d = devicePixelRatio, px = (v: number) => (rest ? Math.round(v * d) / d : v), float = calm ? 0 : Math.round(1.6 * Math.sin(performance.now() / 1100));
      const s = rest ? '' : ` scale(${(w / set).toFixed(4)})`;
      style(fig, 'transform', `translate(${px(x - set / 2)}px, ${px(foot - set * 1.25 + float)}px)${s}`);
    },
  };
}

/** THE SIGNAL: the link. `size` gives its box for a size of its words (measured when that changes), `put` its middle. */
export function signal(): { link: HTMLAnchorElement; size(s: number, u: number): { w: number; h: number }; again(): void; put(x: number, y: number, on: number): void } {
  const link = id<HTMLAnchorElement>('f-signal');
  link.prepend(deco('f-sheet'), deco('f-corners'));
  link.append(deco('f-hand'));
  link.style.setProperty('--hand', `url("${handStrip(LIME)}")`);
  let box = { w: 0, h: 0 }, of = '';
  return {
    link,
    size(s, u) {
      const px = Math.round(s), want = `${px} ${u}`;
      if (want !== of) { of = want; style(link, '--s', `${px}px`); const b = link.getBoundingClientRect(); box = { w: b.width, h: b.height }; }
      return box;
    },
    again() { of = ''; }, // (a face has come in: its letters are other)
    put(x, y, on) {
      style(link, 'opacity', shade(Math.min(1, on * 1.8)));
      lit(link, on);
      style(link, 'transform', `translate(${Math.round(x - box.w / 2)}px, ${Math.round(y - box.h / 2)}px)`);
    },
  };
}

export function facts(): { put(x: number, y: number, on: number): void } {
  const el = id('f-facts');
  return {
    put(x, y, on) {
      style(el, 'opacity', shade(on));
      if (on > 0) style(el, 'transform', `translate(${Math.round(x)}px, ${Math.round(y)}px)`);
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

/** Where things stand on the last picture kept, when no engine says so any more: the facts and the signal by the approved
 *  stills' measures; the photo and the beams are not put on a picture they may not belong to. */
export function restMarks(place: number, w: number, f: Frame): FilmStage['marks'] {
  const at = (x: number, y: number, on: boolean): Mark => ({ x: x * w, y: y * f.h, k: 7.4 * f.u, on: on ? 1 : 0 });
  return { face: at(0, 0, false), roofFace: at(0, 0, false), roofSignal: at(0, 0, false), facts: at(0.588, 0.315, place === LAST - 1), signal: at(0.575, 0.24, place === LAST) };
}
