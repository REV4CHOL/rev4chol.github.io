import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// THE PHONE STRIP'S PANES SHOWED NO KEYBOARD FOCUS (the quality-of-life round's keyboard check, read headless on a
// 390 x 844 touch phone). The site's ring (base.css, `:focus-visible`) is drawn 3 px outside the focused element, but a
// strip's link fills its frame exactly and the frame clips what reaches past it, so a keyboard or switch user on a phone
// saw no ring on any pane. An outline pulled inside the link is painted under the link's own pane (the poster and the
// loop), so that did not show either. The ring is the link's own top layer instead: 2 px in the focus colour, drawn
// inside the pane, over the sprockets. A finger's tap does not match :focus-visible, so a touch shows nothing new.

const css = readFileSync('src/styles/components.css', 'utf8').replace(/\r\n/g, '\n');
const bare = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')); // (comments blanked, offsets kept)

/** A rule's body, found by its selector at the start of a line. */
const rule = (sel: string): string => {
  const at = bare.indexOf(`\n${sel} {`);
  return at < 0 ? '' : bare.slice(at, bare.indexOf('}', at));
};
/** How many blocks stand open at an offset: 0 is the sheet's top level, outside every @media. */
const depthAt = (at: number): number => {
  let d = 0;
  for (const ch of bare.slice(0, at)) d += ch === '{' ? 1 : ch === '}' ? -1 : 0;
  return d;
};
const zOf = (body: string): number => Number(/z-index: (\d+)/.exec(body)?.[1]);

describe("a keyboard's focus on the phone strip's pane", () => {
  const ring = rule('.rl-link:focus-visible::after');

  it('is a 2 px ring in the focus colour drawn inside the pane, which takes no press', () => {
    expect(ring, 'no .rl-link:focus-visible::after rule').not.toBe('');
    expect(ring).toContain("content: ''");
    expect(ring).toContain('position: absolute');
    expect(ring).toContain('inset: 0');
    expect(ring).toContain('pointer-events: none');
    expect(ring).toContain('box-shadow: inset 0 0 0 2px var(--accent)');
  });

  it("stands over the sprockets and the pane's words, in the frame's own layer", () => {
    const sprockets = zOf(rule('.rl-frame::before'));
    expect(sprockets).toBe(3);
    expect(zOf(ring)).toBeGreaterThan(sprockets);
    expect(zOf(ring)).toBeGreaterThan(zOf(rule('.rl-cap')));
    // (why the ring is inside: the frame clips, and the link fills it)
    expect(rule('.rl-frame')).toContain('overflow: hidden');
    expect(rule('.rl-link')).toContain('position: absolute; inset: 0;');
  });

  it('is for every pointer (a finger never matches :focus-visible), so it needs no narrow mark', () => {
    const at = bare.indexOf('\n.rl-link:focus-visible::after {');
    expect(at).toBeGreaterThan(0);
    expect(depthAt(at)).toBe(0);
  });

  it('stands above the reveal, which stays the last rule of the sheet', () => {
    const at = css.indexOf('\n.rl-link:focus-visible::after {');
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(css.lastIndexOf('body { visibility: visible; }'));
    expect(css.trimEnd().endsWith('body { visibility: visible; }')).toBe(true);
  });
});
