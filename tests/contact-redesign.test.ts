import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONTACT_ART_HOSTS } from '../src/contact/art-contract';

// CONTACT REDESIGNED (owner, 2026-12-23: "re-design the ABOUT+ CONTACT PAGE. Make it more artsy, with more animated
// motions and stuff, in line with our overall art direction."): what the page promises its pictures and its visitors.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const HTML = read('contact.html');
const TS = read('src/pages/contact.ts');
const CSS = read('src/styles/contact.css').replace(/\/\*[\s\S]*?\*\//g, '');

describe("CONTACT's pictures", () => {
  it('the hosts stand in the page, deaf to a screen reader, the radar between the button and the meter', () => {
    for (const id of Object.values(CONTACT_ART_HOSTS)) expect(HTML, id).toContain(`id="${id}"`);
    expect(HTML).toContain('<div class="c-radar" id="c-radar" aria-hidden="true">');
    expect(HTML).toContain('<div class="c-courier" id="c-courier" aria-hidden="true"></div>');
    const at = ['id="c-copy"', 'id="c-radar"', 'id="c-meter"', 'id="c-socials"', 'id="c-courier"', '<footer'].map((s) => HTML.indexOf(s));
    expect(Math.min(...at)).toBeGreaterThan(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it('are deaf to the pointer, and loaded lazily, in a real browser only, with a failure let go', () => {
    expect(CSS).toMatch(/\.c-radar-screen \{[^}]*pointer-events: none/);
    expect(CSS).toMatch(/\.c-courier \{[^}]*pointer-events: none/);
    expect(TS).not.toMatch(/^import (?!type)[^;]*contact\/art'/m);
    expect(TS).toMatch(/typeof IntersectionObserver !== 'undefined'\) \{\s*try \{[\s\S]*import\('\.\.\/contact\/art'\)[\s\S]*\.catch\([\s\S]*\} catch \{/);
  });

  it('answer a copy that succeeded, never one that did not', () => {
    const done = /const confirmCopied = \(\) => \{([\s\S]*?)\n {2}\};/.exec(TS)![1];
    expect(done).toContain('art?.ping();');
    expect(done).toContain('art?.dash();');
    expect(/const copyByHand = \(\) => \{([\s\S]*?)\n {2}\};/.exec(TS)![1]).not.toContain('art');
  });
});

describe('what the redesign keeps', () => {
  it('sends nothing (no form), and the glide still waits for the end of the scroll', () => {
    expect(HTML).not.toContain('<form');
    expect(TS).toContain('allow: (dir) => scrollEdge(dir, ');
  });
});

// (owner, 2026-12-23, of the serif line and then of the three readouts: "Remove this from Contact", "Remove this from
// contact too")
describe('what the owner took off the page', () => {
  const TOKENS = read('src/styles/tokens.css');
  it('the line beside the button is gone, and nothing on the page is set in its face', () => {
    expect(HTML).not.toMatch(/No decks|pleasantries|c-vow/);
    expect(CSS).not.toMatch(/c-vow|--f-text/);
    expect(TOKENS).toContain('--f-text:'); // (ABOUT still has it)
  });

  it('the page writes none of FREQ ::, RESPONSE :: and STATUS :: RECEIVING, and nothing still waits on their block', () => {
    expect(TS).not.toMatch(/'RESPONSE'|48H|'STATUS'|RECEIVING|\['FREQ'|\$\{k\} ::/);
    for (const [name, src] of [['page', HTML], ['script', TS], ['sheet', CSS]]) expect(src, name).not.toMatch(/callout|cc-line/);
    expect(CSS).not.toMatch(/c-draw|c-type|--undrawn/);
  });

  it('the two plus marks they did not name still stand, in the gap over the AUX row, clear of its words at any width', () => {
    expect(TS).toContain("document.querySelector('.c-aux')!.append(s);");
    const gap = Number(/\.c-aux \{ position: relative; margin-top: (\d+)px/.exec(CSS)![1]);
    for (const tone of ['sig', 'alr']) {
      const top = Number(new RegExp(`\\.c-plus-${tone} \\{ top: -(\\d+)px`).exec(CSS)![1]);
      expect(top, tone).toBeLessThanOrEqual(gap); // under the meter's foot
      expect(top, tone).toBeGreaterThanOrEqual(26); // its 26 px stand over the row
    }
  });

  it('beside the radar the column is as tall as the radar: the meter\'s row alone takes what is left over', () => {
    expect(CSS).toContain('grid-template-rows: auto auto 1fr auto;');
    expect(CSS).toMatch(/\.c-body > \.c-radar \{ grid-column: 2; grid-row: 1 \/ span 4;/);
    expect(CSS).toContain('.c-body > .c-meter { align-self: center; }');
  });
});

describe('the copy button (owner, 2026-12-23: "Change Copy email to COPY")', () => {
  it('reads COPY at rest, as it loads and after it has answered; its answers stay as they were, said aloud', () => {
    expect(HTML).toMatch(/id="c-copy"[^>]*>COPY<\/button>/);
    expect(TS).toContain("copy.textContent = 'COPY';");
    expect(HTML + TS + CSS).not.toContain('COPY EMAIL');
    expect(TS).toContain("answer('COPIED ▸', 'Email address copied');");
    expect(TS).toContain("answer('ADDRESS SELECTED ▸', ");
    expect(TS).toContain('if (said) said.textContent = aloud;'); // (its fixed name would hide its changed words)
  });
});

describe("the address's twin and the fixes round it", () => {
  /** the block that opens at `head`, its own braces matched */
  const block = (head: string): string => {
    const at = CSS.indexOf(head);
    let depth = 0;
    for (let i = at + head.length - 1; i < CSS.length; i++) {
      if (CSS[i] === '{') depth++;
      else if (CSS[i] === '}' && --depth === 0) return CSS.slice(at, i);
    }
    return '';
  };

  it('is drawn behind the address from data-text, in outline, and is not read out twice', () => {
    const twin = /\.c-freq\[data-text\]::before \{([^}]*)\}/.exec(CSS)![1];
    expect(twin).toContain("content: attr(data-text) / '';");
    expect(twin).toContain('z-index: -1;');
    expect(twin).toContain('color: transparent;');
    expect(TS).toMatch(/scrambleEl\(freq, email\.toUpperCase\(\), 800\)\.then\(/);
  });

  it('the COPY button has a 44 px press area on touch', () => {
    const touch = block('@media (pointer: coarse) {');
    expect(touch).toMatch(/\.c-freq::after, \.c-copy::after, \.c-social::after \{[^}]*height: 44px/);
  });

  it('on a phone the address starts under both lines of the status line', () => {
    const phone = block('@media (max-width: 760px) and (pointer: coarse) {');
    expect(Number(/\.c-console \{ padding: (\d+)px/.exec(phone)![1])).toBeGreaterThanOrEqual(136 + 2 * 16 + 10);
  });

  it('the dead index rule is gone', () => {
    expect(CSS).not.toContain('.c-index');
  });
});

describe("the page's motion without a canvas", () => {
  it('every moving rule asks for MOTION ON (the caret keeps its own stop)', () => {
    const moving = CSS.split('}').map((r) => r.trim()).filter((r) => /animation(-delay)?:(?! none)/.test(r));
    expect(moving.length).toBeGreaterThan(6);
    for (const r of moving) {
      if (r.startsWith('.c-caret')) continue;
      for (const sel of r.slice(0, r.lastIndexOf('{')).split(',')) expect(sel.trim()).toMatch(/^html:not\(\.rvl-calm\) /);
    }
    expect(CSS).toContain('.rvl-calm .c-caret { animation: none; }');
  });

  it('nothing waits unseen with MOTION OFF', () => {
    for (const m of CSS.matchAll(/([^{}]*\.is-wait[^{}]*)\{/g))
      for (const sel of m[1].split(',')) expect(sel.trim()).toMatch(/^html:not\(\.rvl-calm\) /);
  });

  it('moves by transform, opacity and clip-path only', () => {
    const frames = [...CSS.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)].map((m) => m[1]).join(' ');
    const props = new Set([...frames.matchAll(/([a-z-]+):/g)].map((m) => m[1]));
    expect([...props].sort()).toEqual(['clip-path', 'opacity', 'translate']);
  });

  it('the stripe walks exactly one period, so its still picture is the stripe as it was', () => {
    const period = 18 * Math.SQRT2;
    expect(Number(/\.c-eof::before \{[^}]*left: -([\d.]+)px/.exec(CSS)![1])).toBeCloseTo(period, 2);
    expect(Number(/@keyframes c-march \{ to \{ translate: ([\d.]+)px 0/.exec(CSS)![1])).toBeCloseTo(period, 2);
  });
});
