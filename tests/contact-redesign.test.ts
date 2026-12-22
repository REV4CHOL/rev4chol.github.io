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
  it('the hosts stand in the page, deaf to a screen reader, the radar between the line and the meter', () => {
    for (const id of Object.values(CONTACT_ART_HOSTS)) expect(HTML, id).toContain(`id="${id}"`);
    expect(HTML).toContain('<div class="c-radar" id="c-radar" aria-hidden="true">');
    expect(HTML).toContain('<div class="c-courier" id="c-courier" aria-hidden="true"></div>');
    const at = ['class="c-vow"', 'id="c-radar"', 'id="c-meter"', 'id="c-courier"', '<footer'].map((s) => HTML.indexOf(s));
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it('are deaf to the pointer, and loaded lazily, in a real browser only, with a failure let go', () => {
    expect(CSS).toMatch(/\.c-radar-screen \{[^}]*pointer-events: none/);
    expect(CSS).toMatch(/\.c-courier \{[^}]*pointer-events: none/);
    expect(TS).not.toMatch(/^import (?!type)[^;]*contact\/art'/m);
    expect(TS).toMatch(/typeof IntersectionObserver !== 'undefined'[\s\S]*import\('\.\.\/contact\/art'\)[\s\S]*\.catch\(/);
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
