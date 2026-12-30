/** A PAGE'S PICTURE. A canvas cannot read the page, so what is on the screen is painted again, at device px, from where the
 *  browser laid it: each letter at its own place, in its own face, colour and outline; the boxes' grounds, edges and
 *  corners; the canvases and pictures as they stand. For the datamosh (mosh.ts), which drags it about; where the picture
 *  comes to rest the page itself shows, so it need only be right to a pixel.
 *  Boxes arrive in screen px, a style's own lengths in the page's px under the poster lock (lib/poster-lock.ts), hence
 *  `k`. What a style cannot tell a canvas (a pattern made of gradients) is drawn by hand below, for CONTACT. */
import { posterZoom } from '../../lib/poster-lock';

export type Painted = HTMLCanvasElement;

/** The page's own chrome that stands over the datamosh, and what is no picture. */
const NOT_PAINTED = 'header.nav, .hud-tr, #grain, .scan-layer, #cursor, #wipe, script, style, noscript';

interface Pen { g: CanvasRenderingContext2D; dpr: number; /** device px a page px */ k: number; w: number; h: number }

const clear = (c: string): boolean => c === 'transparent' || /^rgba\(.*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c);
const px = (v: string): number => parseFloat(v) || 0;
const cased = (s: string, how: string): string => (how === 'uppercase' ? s.toUpperCase() : how === 'lowercase' ? s.toLowerCase() : s);

/** The size of the picture for a page as wide and high as the screen, device px. */
export function pictureSize(): [number, number] {
  const de = document.documentElement, dpr = window.devicePixelRatio || 1;
  return [Math.max(1, Math.round(de.clientWidth * dpr)), Math.max(1, Math.round(de.clientHeight * dpr))];
}

export function paintPage(root: HTMLElement): Painted {
  const c = document.createElement('canvas');
  [c.width, c.height] = pictureSize();
  const g = c.getContext('2d');
  if (!g) throw new Error('no canvas to paint the page on');
  const dpr = window.devicePixelRatio || 1, pen: Pen = { g, dpr, k: dpr * posterZoom(), w: c.width, h: c.height };
  const ground = getComputedStyle(root).backgroundColor;
  g.fillStyle = clear(ground) ? getComputedStyle(document.documentElement).backgroundColor : ground;
  g.fillRect(0, 0, c.width, c.height);
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  for (const el of root.children) paintEl(pen, el, 1);
  return c;
}

function paintEl(pen: Pen, el: Element, light: number): void {
  if (!(el instanceof HTMLElement) || el.matches(NOT_PAINTED)) return;
  const cs = getComputedStyle(el);
  if (cs.display === 'none') return;
  const a = light * (parseFloat(cs.opacity) || 0);
  if (a <= 0.003) return;
  const { g, dpr } = pen, r = el.getBoundingClientRect();
  if (cs.position !== 'static' && cs.overflow !== 'visible' && r.width <= 1.5 && r.height <= 1.5) return; // (words for a screen reader alone)
  const cut = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
  if (cut && (r.bottom * dpr < 0 || r.top * dpr > pen.h || r.width * r.height === 0)) return;
  g.save();
  g.globalAlpha = a;
  const seen = cs.visibility === 'visible';
  if (seen) paintBox(pen, r, cs);
  if (cut) {
    g.beginPath();
    g.rect(Math.round(r.left * dpr), Math.round(r.top * dpr), Math.round(r.width * dpr), Math.round(r.height * dpr));
    g.clip();
  }
  if (seen) {
    if (el instanceof HTMLCanvasElement || el instanceof HTMLImageElement) paintPicture(pen, el, r, cs);
    twin(pen, el, r, '::before');
    byHand(pen, el, r, '::before');
  }
  for (const n of el.childNodes) {
    if (n.nodeType === Node.TEXT_NODE) { if (seen) paintText(pen, n as Text, cs); } else if (n instanceof HTMLElement) { g.globalAlpha = a; paintEl(pen, n, a); }
  }
  g.globalAlpha = a;
  if (seen) { twin(pen, el, r, '::after'); byHand(pen, el, r, '::after'); }
  g.restore();
}

/** A box's ground and edge. An edge is whole device px, at least one, as the browser lays it. */
function paintBox(pen: Pen, r: DOMRect, cs: CSSStyleDeclaration): void {
  const { g, dpr, k } = pen;
  const x = Math.round(r.left * dpr), y = Math.round(r.top * dpr), w = Math.round(r.right * dpr) - x, h = Math.round(r.bottom * dpr) - y;
  if (w <= 0 || h <= 0 || y > pen.h || y + h < 0) return;
  const edge = px(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' ? Math.max(1, Math.floor(px(cs.borderTopWidth) * k + 1e-3)) : 0;
  const round = Math.min(px(cs.borderTopLeftRadius) * k, w / 2, h / 2);
  const box = (d: number) => {
    const c = Math.max(0, round - d);
    if (c > 0) g.roundRect(x + d, y + d, w - 2 * d, h - 2 * d, c); else g.rect(x + d, y + d, w - 2 * d, h - 2 * d);
  };
  if (!clear(cs.backgroundColor)) { g.fillStyle = cs.backgroundColor; g.beginPath(); box(0); g.fill(); }
  if (edge && !clear(cs.borderTopColor)) { g.fillStyle = cs.borderTopColor; g.beginPath(); box(0); box(edge); g.fill('evenodd'); }
}

function paintPicture(pen: Pen, el: HTMLCanvasElement | HTMLImageElement, r: DOMRect, cs: CSSStyleDeclaration): void {
  const { g, dpr } = pen, ready = el instanceof HTMLCanvasElement ? el.width > 0 && el.height > 0 : el.complete && el.naturalWidth > 0;
  if (!ready || r.width <= 0 || r.height <= 0) return;
  g.imageSmoothingEnabled = cs.imageRendering !== 'pixelated';
  const x = Math.round(r.left * dpr), y = Math.round(r.top * dpr);
  try { g.drawImage(el, x, y, Math.round(r.right * dpr) - x, Math.round(r.bottom * dpr) - y); } catch { /* (a picture that will not be read is left out) */ }
}

/** The pen dressed for a style's words: how far the face stands over and under its line, device px. */
function dress(pen: Pen, cs: CSSStyleDeclaration): { up: number; down: number; fill: boolean; line: number } {
  const { g, k } = pen;
  g.font = `${cs.fontStyle} ${cs.fontWeight} ${px(cs.fontSize) * k}px ${cs.fontFamily}`;
  const m = g.measureText('H'), line = px(cs.webkitTextStrokeWidth) * k;
  g.fillStyle = cs.color;
  if (line > 0) { g.lineWidth = line; g.strokeStyle = cs.webkitTextStrokeColor; g.lineJoin = 'miter'; g.miterLimit = 4; }
  return { up: m.fontBoundingBoxAscent, down: m.fontBoundingBoxDescent, fill: !clear(cs.webkitTextFillColor || cs.color), line };
}

const range = typeof document === 'undefined' ? null : document.createRange();

/** The words, letter by letter where each stands: tracking, kerning and line ends are the browser's own. */
function paintText(pen: Pen, node: Text, cs: CSSStyleDeclaration): void {
  if (!range || !node.data.trim()) return;
  const { g, dpr } = pen, d = dress(pen, cs);
  let i = 0;
  for (const letter of node.data) {
    const at = i;
    i += letter.length;
    if (!letter.trim()) continue;
    range.setStart(node, at);
    range.setEnd(node, i);
    const r = range.getBoundingClientRect();
    if (r.width === 0 || r.bottom < 0 || r.top * dpr > pen.h) continue;
    const y = Math.round(r.top * dpr + (r.height * dpr - d.up - d.down) / 2 + d.up), s = cased(letter, cs.textTransform);
    if (d.fill) g.fillText(s, r.left * dpr, y);
    if (d.line > 0) g.strokeText(s, r.left * dpr, y);
  }
}

/** Words a style writes over or behind an element's own, the same words moved (the address's outlined twin). */
function twin(pen: Pen, el: HTMLElement, box: DOMRect, which: '::before' | '::after'): void {
  if (!el.dataset.text || !el.firstChild) return;
  const cs = getComputedStyle(el, which);
  if (cs.content === 'none' || cs.content === 'normal' || cs.visibility !== 'visible' || cs.position !== 'absolute') return;
  const { g, dpr, k } = pen, d = dress(pen, cs), own = document.createRange();
  own.selectNodeContents(el);
  const ink = own.getBoundingClientRect(), dx = box.left * dpr + px(cs.left) * k - ink.left * dpr;
  // (its line begins at its own `top`, the element's words at the element's: the same line height, so the same step down)
  const dy = px(cs.top) * k, node = el.firstChild as Text;
  let i = 0;
  for (const letter of node.data ?? '') {
    const at = i;
    i += letter.length;
    if (!letter.trim()) continue;
    own.setStart(node, at);
    own.setEnd(node, i);
    const r = own.getBoundingClientRect(), x = r.left * dpr + dx, y = Math.round(r.top * dpr + dy + (r.height * dpr - d.up - d.down) / 2 + d.up);
    if (d.fill) g.fillText(letter, x, y);
    if (d.line > 0) g.strokeText(letter, x, y);
  }
}

/** CONTACT's three patterns that are gradients of a pseudo-element (styles/contact.css): the dark lines that part the
 *  meter's lamps, the radar's four corner ticks, the hazard stripe on its march. */
function byHand(pen: Pen, el: HTMLElement, r: DOMRect, which: '::before' | '::after'): void {
  const { g, dpr, k } = pen, x = r.left * dpr, y = r.top * dpr, w = r.width * dpr, h = r.height * dpr;
  if (which === '::after' && el.id === 'c-meter') {
    g.fillStyle = getComputedStyle(document.body).backgroundColor;
    for (let i = 1; i <= 8; i++) g.fillRect(x, Math.round(y + h - (i * h) / 8), w, Math.max(1, Math.round(2 * k))); // (whole px, as the bars' tops)
  } else if (which === '::after' && el.id === 'c-radar') {
    const t = Math.max(1, Math.round(k)), l = 14 * k, x0 = Math.round(x), y0 = Math.round(y), x1 = Math.round(x + w), y1 = Math.round(y + h);
    g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--signal');
    for (const cx of [x0, x1 - l]) for (const cy of [y0, y1 - t]) g.fillRect(cx, cy, l, t);
    for (const cx of [x0, x1 - t]) for (const cy of [y0, y1 - l]) g.fillRect(cx, cy, t, l);
  } else if (which === '::before' && el.classList.contains('c-eof')) {
    const cs = getComputedStyle(el, which), tall = px(cs.height) * k, step = 18 * Math.SQRT2 * k, band = 8 * Math.SQRT2 * k;
    const from = x + (px(cs.left) + px(cs.translate)) * k;
    g.fillStyle = 'rgba(255, 46, 99, 0.55)';
    g.beginPath();
    for (let at = from; at < x + w + tall; at += step) {
      g.moveTo(at, y + tall); g.lineTo(at + band, y + tall); g.lineTo(at + band - tall, y); g.lineTo(at - tall, y); g.closePath();
    }
    g.fill();
  }
}
