import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The audit of 2026-12-23: the shared sheet's small faults (press areas, MOTION OFF, THE LIST on upright tablets).
const css = readFileSync('src/styles/components.css', 'utf8').replace(/\r\n/g, '\n');
/** The text of the first block that opens with `head` (up to its matching brace). */
const block = (head: string) => {
  const i = css.indexOf(head);
  expect(i, head).toBeGreaterThan(-1);
  let depth = 0;
  for (let j = css.indexOf('{', i); j < css.length; j++) {
    if (css[j] === '{') depth++;
    if (css[j] === '}' && --depth === 0) return css.slice(i, j + 1);
  }
  throw new Error('unclosed ' + head);
};

describe('the FILM LIST / FILM WALL button is 44 px tall to a finger on a touch screen wider than a phone', () => {
  it('by an invisible box that grows downward only (the switches\' own boxes end just over it)', () => {
    const b = block('@media (pointer: coarse) and (min-width: 641px) {\n  .nav-links a::after');
    expect(b).toContain('.view-toggle { position: relative; }');
    expect(b).toContain(".view-toggle::after { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 44px; }");
  });
});

describe('MOTION OFF stops the colour-split flick under a pointer', () => {
  it('on the menu, the buttons, the wordmark and the homepage\'s door', () => {
    expect(css).toContain('.rvl-calm .nav-links a:hover, .rvl-calm .btn:hover, .rvl-calm .brand:hover, .rvl-calm .home-door:hover { animation: none; }');
  });
});

describe("the phone's three switches are 44 px tall to a finger", () => {
  it('by an invisible box that starts at the switch\'s own top and reaches under it, never over the menu\'s links', () => {
    const phone = css.slice(css.indexOf("/* A PHONE'S CHROME"), css.indexOf('/* A PHONE HELD ON ITS SIDE'));
    expect(phone).toContain('.hud-tr button { position: relative; }');
    expect(phone).toContain(".hud-tr button::after { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 44px; }");
  });
});

describe('THE LIST on a tablet held upright: the gold line stays inside its row', () => {
  it('stands in the flow under 1000 px, after the phone block and the rule it overrides', () => {
    const head = '@media (min-width: 641px) and (max-width: 999px) and (pointer: coarse) {';
    const b = block(head);
    expect(b).toContain('.fl-dir, .fl-row--two .fl-dir, .fl-meta > .fl-house:first-child { margin-top: 0; }');
    expect(b).toContain('.fl-row--two { min-height: 88px; }');
    expect(css.indexOf(head)).toBeGreaterThan(css.indexOf('.fl-row--two .fl-dir { margin-top: -3.2em; }'));
  });
});

describe('THE LIST on a phone held on its side: rows low enough for two to stand', () => {
  it('a 54 px thumbnail and a 70 px row, wider than the narrow phone\'s rows only, the gold line in the flow', () => {
    const b = block('@media (pointer: coarse) and (max-height: 500px) {');
    expect(b).toContain('@media (min-width: 641px) {');
    expect(b).toContain('.fl-row, .fl-row--two { min-height: 70px; }');
    expect(b).toContain('.fl-thumb img { max-width: 96px; max-height: 54px; }');
    expect(b).toContain('.fl-dir, .fl-row--two .fl-dir, .fl-meta > .fl-house:first-child { margin-top: 0; }');
  });
});
