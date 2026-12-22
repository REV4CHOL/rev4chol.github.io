import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountAboutArt } from '../src/about/art';
import { courierAt } from '../src/about/courier';
import { modesFor, paintMode } from '../src/about/scope';
import { standIn } from '../src/about/scope-data';

const FILES = ['art', 'art-grid', 'courier', 'orrery', 'orrery-plan', 'scope', 'scope-data'];
const src = Object.fromEntries(FILES.map((f) => [f, readFileSync(new URL(`../src/about/${f}.ts`, import.meta.url), 'utf8')]));

afterEach(() => vi.unstubAllGlobals());

describe("ABOUT's pictures: the rules", () => {
  it('the cast is drawn dim: no figure is ever lit', () => {
    for (const f of FILES) expect(src[f], f).not.toMatch(/\blit\s*[:=]\s*true/);
    for (const f of ['orrery', 'courier']) expect(src[f], f).not.toMatch(/\bo\.lit\b/);
  });
  it('the portrait is read, never drawn on: no file names the photo element or puts anything in its frame', () => {
    for (const f of FILES) {
      expect(src[f], f).not.toContain('a-photo');
      expect(src[f], f).not.toMatch(/\.(append|prepend|appendChild|insertBefore|before|after|replaceWith|innerHTML)\b/);
    }
    // the orrery measures the frame and nothing more; it empties the frame's box after everything else is drawn
    expect(src.orrery.match(/a-portrait/g)).toHaveLength(1);
    expect(src.scope).not.toContain('a-portrait');
    const draw = src.orrery.slice(src.orrery.indexOf('export function drawOrrery'), src.orrery.indexOf('function standing'));
    expect(draw.lastIndexOf('g.clearRect(')).toBeGreaterThan(Math.max(draw.lastIndexOf('sq('), draw.lastIndexOf('place('), draw.lastIndexOf('standing(')));
  });
  it("leaves the loading screen's own callbacks alone", () => {
    for (const f of FILES) expect(src[f], f).not.toMatch(/setOnAsset|setPicT/);
  });
  it('a draw reads no layout, no pixels and makes no canvas', () => {
    const bodies = [src.orrery.slice(src.orrery.indexOf('export function drawOrrery'), src.orrery.indexOf('/** the boxes of the hero')), src.scope.slice(src.scope.indexOf('export function drawScope'), src.scope.indexOf('const idle')), src.courier.slice(src.courier.indexOf('export function drawCourier'), src.courier.indexOf('export function mountCourier'))];
    for (const b of bodies) { expect(b.length).toBeGreaterThan(300); expect(b).not.toMatch(/getBoundingClientRect|offset(Width|Height)|getImageData|createElement|querySelector|new /); }
  });
  it('names only the hosts of the contract, and finds the portrait as the page does', () => {
    expect(src.art).not.toMatch(/'a-/);
    expect(src.scope).toContain('aboutPortrait()');
    expect(src.scope).not.toMatch(/portrait\.jpg|\/content\//i);
  });
});

describe("ABOUT's pictures: mounting", () => {
  it('no host, nothing mounted: null', () => {
    vi.stubGlobal('document', { getElementById: () => null });
    expect(mountAboutArt()).toBeNull();
  });
  it('a host that cannot be drawn in does not throw', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('document', { getElementById: () => ({}), createElement: () => { throw new Error('no canvas'); } });
    expect(mountAboutArt()).toBeNull();
  });
});

describe("ABOUT's pictures: the scope's screen and the courier's way", () => {
  it('a band shows waveform and parade, a panel the vectorscope too', () => {
    expect(modesFor(430, 143)).toEqual(['WFM', 'RGB PARADE']);
    expect(modesFor(520, 390)).toEqual(['WFM', 'RGB PARADE', 'VECTOR']);
  });
  it.each(['WFM', 'RGB PARADE', 'VECTOR'] as const)('%s draws a trace and a graticule at any size, a tiny one too', (mode) => {
    const px = standIn(2025, 128, 160);
    for (const [w, h] of [[260, 195], [150, 60], [24, 18]]) {
      const out = new Uint8ClampedArray(w * h * 4);
      paintMode(mode, px, w, h, 0, out);
      let lit = 0;
      for (let i = 3; i < out.length; i += 4) if (out[i]) lit++;
      expect(lit).toBeGreaterThan(20);
    }
  });
  it('the courier waits, crosses once and stays', () => {
    expect(courierAt(0, 600)).toBe(0);
    expect(courierAt(3, 600)).toBeCloseTo(0.5);
    expect(courierAt(6, 600)).toBe(1); expect(courierAt(900, 600)).toBe(1);
    expect(courierAt(2, 60)).toBe(1);
  });
});
