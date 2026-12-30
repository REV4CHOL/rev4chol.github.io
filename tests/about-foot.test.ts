import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// ABOUT WITHOUT WHAT IT REPEATED (owner, 2026-12-29: "Remove all of these in About page. Keep only Initiate Contact";
// "These are uncenssary stuff that has been repeated, and clog up our space").
const html = readFileSync('about.html', 'utf8'), page = readFileSync('src/pages/about.ts', 'utf8'), css = readFileSync('src/styles/about.css', 'utf8');
const about = JSON.parse(readFileSync('public/content/about/about.json', 'utf8')) as { facts: { k: string; v: string }[]; skills: { creative: string[]; technical: string[] } };

describe('ABOUT', () => {
  it('its foot is one way on: INITIATE CONTACT, with no question, address, channels or end mark', () => {
    expect(page).toContain('data-cursor="SEND ▸">INITIATE CONTACT</a></div>');
    for (const gone of ['TRANSMIT?', 'YES ▸', 'DIRECT LINE', 'EOF', 'socials']) expect(html + page, gone).not.toContain(gone);
  });
  it('the plate under the name and the line of colour codes are gone, and nothing still dresses them', () => {
    for (const gone of ['OP-FILE', 'SGN//', 'CAL ▸', 'a-name-plate', 'a-cal-label', 'a-transmit-q', 'a-mail', 'a-social', 'a-eof']) expect(html + page + css, gone).not.toContain(gone);
    expect(html).toContain('class="a-cal-bars"'); // (the colour bars themselves stay)
  });
  it('the facts: no DELIVERS, and no STATUS anywhere on the page (owner 2026-12-30: "Remove status active")', () => {
    expect(about.facts.map((f) => f.k)).toEqual(['BASE', 'BORN', 'ACTIVE SINCE']);
    expect(page).not.toContain("'STATUS'");
  });
  it("the skills: the owner's own words, A to Z from the top, in the file and on the page", () => {
    expect(about.skills.creative).toEqual(['Cinematography', 'Coding', 'Colorist', 'Directing']);
    expect(about.skills.technical).toEqual(['Adobe After Effects', 'Adobe Photoshop', 'Claude', 'DaVinci Resolve']);
    expect(page).toContain('[...items].sort(A_TO_Z.compare)');
  });
});
