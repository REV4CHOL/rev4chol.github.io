import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cueKicker, cueState } from '../src/lib/swipe-nav';
import { switchLabel } from '../src/shell/switches';

// The owner's testers, 2026-09-30: "they dont know how to navigate the website or click or do actions, and they feel
// lost". The review walked two simulated first visits through the live site (agents given only the screen: a laptop,
// a phone). What they met in the page's chrome: text printed on text wherever a page scrolled under the fixed header;
// switches that read as a status line; decoration shaped like buttons; a scroll cue riding over the text being read.

const css = (file: string) => readFileSync(`src/styles/${file}.css`, 'utf8');
/** A top-level rule's body (top-level rules start their line; the phone overrides inside @media are indented). */
const rule = (sheet: string, sel: string) => {
  const at = sheet.indexOf(`\n${sel} {`);
  return at < 0 ? '' : sheet.slice(at, sheet.indexOf('}', at));
};

describe("the header's veil, on every page", () => {
  const c = css('components');

  it('the fade of the page\'s own black stands behind the header everywhere, not only on the homepage and the floor', () => {
    expect(rule(c, '.nav')).toContain('position: fixed');
    expect(c).toMatch(/\n\.nav \{\s+background: linear-gradient\(180deg, var\(--void\) 0%/);
    expect(c).not.toMatch(/\.page-work \.nav,\s*\.page-home \.nav \{/);
  });

  it('full ink and the void halo on the wordmark, the links and the switches, on every page', () => {
    expect(c).toContain('\n.nav-links a { color: var(--bone); }');
    expect(c).toMatch(/\n\.brand, \.nav-links a, \.hud-tr \{\s+text-shadow: 0 0 4px rgba\(6, 6, 6, 0\.95\)/);
  });

  it('once a page has scrolled under the header, the veil holds dark through the switches\' row', () => {
    expect(c).toContain('.rvl-scrolled .nav::before { opacity: 1; }');
    expect(readFileSync('src/shell/shell.ts', 'utf8')).toContain("classList.toggle('rvl-scrolled', window.scrollY > 8)");
  });

  it("the switches stand above the header's veil, never dimmed by it", () => {
    const z = (sel: string) => Number(/z-index: (\d+)/.exec(rule(c, sel))?.[1]);
    expect(z('.hud-tr')).toBeGreaterThan(z('.nav'));
  });

  it("the switch row's own veil stands on touch screens only: a PC keeps its row as it was", () => {
    // (the review's walkthroughs, 2026-11-25: on a phone and a tablet MUSIC OFF vanished over a bright picture. The
    // owner's word for STORY's hint, 2026-11-24, was a veil for touch and none on a PC; the row follows it.)
    expect(c).not.toMatch(/\n\.hud-tr::before \{/);
    const at = c.indexOf('  .hud-tr::before {');
    expect(at).toBeGreaterThan(0);
    expect(c.slice(c.lastIndexOf('\n@media', at), at)).toMatch(/^\n@media \(pointer: coarse\) \{\r?\n$/);
    expect(c.slice(at, c.indexOf('}', at))).toContain('box-shadow: 0 0 12px 10px rgba(6, 6, 6, 0.85)');
  });

  it("ABOUT's rail tag that travels with its section stops under the veil, not inside it", () => {
    expect(rule(css('about'), '.a-rail-tag')).toContain('top: 136px');
  });

  // (owner 2026-11-25, of SYN: sliding down its rail: "the "SYN" should stay in its place, and not move with the user's
  // scrolling action") A film page's tags stand still at their section's head, so there is no veil to stop under.
  // (SYN: left the page with the synopsis, owner 2026-11-25; the rule holds REC:, the one rail tag now.)
  it("a film page's rail tag does not travel: it stands at its section's head", () => {
    const tag = rule(css('project'), '.p-rail-tag');
    expect(tag).not.toContain('sticky');
    expect(tag).not.toContain('top:');
  });
});

describe('the switches say their state', () => {
  it('in words: a 5 px dot, filled or hollow, was the whole state', () => {
    expect(switchLabel('SFX', true)).toBe('SFX ON');
    expect(switchLabel('MUSIC', false)).toBe('MUSIC OFF');
    const hud = readFileSync('src/shell/hud.ts', 'utf8');
    expect(hud).not.toMatch(/[●○]/);
    expect(hud).toContain("switchLabel('MOTION', !calmActive())");
  });

  it('a switch that is off looks off', () => {
    expect(css('components')).toContain('.hud button[aria-pressed="false"]');
  });
});

describe("a phone's chrome", () => {
  const c = css('components');
  const phone = c.slice(c.indexOf("/* A PHONE'S CHROME"));

  it('drops the bottom readouts on every page (they were printed over the page\'s text)', () => {
    expect(phone).toContain('.hud-bl, .hud-br { display: none; }');
  });

  it("holds the scrolled veil solid through the switches' row (the page's text showed through them as a ghost)", () => {
    expect(phone).toContain('.nav::before { height: 184px; background: linear-gradient(180deg, var(--void) 0%, var(--void) 70%, transparent 100%); }');
  });

  it('gives the switches a thumb\'s target', () => {
    expect(phone).toMatch(/\.hud-tr button \{ padding: 10px 4px 14px; margin: -10px 0 -14px; \}/);
  });

  it('no page is wider than its screen: the body clips what reaches past it', () => {
    expect(rule(css('base'), 'body')).toContain('overflow-x: clip');
  });

  it("the contact page's first line stands under the switches, not on their row", () => {
    expect(css('contact')).toMatch(/\.c-status \{ left: 16px; right: 16px; top: 136px; \}/);
  });

  it("the city's one line of instructions stands under the switches: its phone rule comes after the rule it overrides", () => {
    const s = css('story');
    const base = s.indexOf('\n.a3-hint {');
    const over = s.search(/\n[ \t]+\.a3-hint \{ top: /);
    expect(base).toBeGreaterThan(-1);
    expect(over).toBeGreaterThan(base);
  });
});

describe('nothing unseen is worked out again and again (2026-12-29: a third of an old laptop went on it)', () => {
  const c = css('components').replace(/\r\n/g, '\n');

  it("the foot's readouts are written in boxes of their own, over an unseen line that keeps their place; their halo is not cut", () => {
    const box = rule(c, '#hud-coords, #hud-tc');
    for (const p of ['position: absolute;', 'inset: 0;', 'z-index: -1;', 'contain: size layout;', 'white-space: nowrap;']) expect(box).toContain(p);
    expect(box).not.toMatch(/paint|strict|style/);
    // (letter for letter what each says as the page opens, or the tag after the timecode would stand elsewhere)
    const says = (id: string): string => new RegExp(`id="${id}">([^<]*)<`).exec(readFileSync('src/shell/hud.ts', 'utf8'))![1];
    expect(c).toContain(`\n.hud-bl::before { content: '${says('hud-coords')}'; visibility: hidden; }`);
    expect(c).toContain(`\n.hud-br::before { content: '${says('hud-tc')}'; visibility: hidden; }`);
  });

  it("the chapter ident's plates jump without end only while it shows, and once as it goes", () => {
    const endless = [...c.matchAll(/\n([^\n{}]*) \{[^{}]*animation: ch-(?:slice|ident|idx)[^;]* infinite/g)].map((m) => m[1]);
    expect(endless.length).toBe(4);
    for (const sel of endless) expect(sel).toMatch(/^\.ch-static\.on /);
    // (as it goes: longer than the fade, on the other's steps, so that it starts anew; then the plate's own last step)
    const fade = Number(/transition: opacity ([\d.]+)s/.exec(rule(c, '.ch-static'))![1]);
    for (const [side, steps] of [['before', 'b'], ['after', 'a']]) {
      const own = c.slice(c.indexOf(`\n.ch-ident-name::${side} { color`)).split('}')[0], last = (c.split(`@keyframes ch-slice-${side === 'before' ? 'a' : 'b'} {`)[1].match(/100% \{ ([^}]*) \}/) as RegExpMatchArray)[1];
      const once = new RegExp(`animation: ch-slice-${steps} ([\\d.]+)s steps\\(1\\);`).exec(own)!;
      expect(Number(once[1])).toBeGreaterThan(fade);
      expect(own).toContain(last);
    }
  });
});

describe('the scroll cue', () => {
  it('names the next page only when scrolling on would leave for it', () => {
    expect(cueState(true, 0)).toBe('next');
    expect(cueState(true, 900)).toBe('next');
  });

  it('on a page with more of itself below, it is a plain scroll hint at the top', () => {
    expect(cueState(false, 0)).toBe('scroll');
    expect(cueState(false, 40)).toBe('scroll');
  });

  it('it stands down while the visitor reads mid-page (it rode over the text)', () => {
    expect(cueState(false, 41)).toBe('hidden');
    expect(cueState(false, 5000)).toBe('hidden');
  });

  it('the page wires it, and a press in the hint state scrolls a screen instead of leaving', () => {
    const src = readFileSync('src/lib/swipe-nav.ts', 'utf8');
    expect(src).toContain('cue.dataset.state = cueState(may(1), top());');
    expect(src).toContain("if (cue.dataset.state === 'scroll') {");
    const c = css('components');
    expect(c).toContain('.swipe-cue[data-state="hidden"] { opacity: 0; pointer-events: none; }');
    expect(c).toContain('.swipe-cue[data-state="scroll"] .swc-label { display: none; }');
  });

  it('a touch screen is told what the word at its foot is: NEXT PAGE over the page\'s name, nothing over a plain scroll hint', () => {
    expect(cueKicker(true)).toBe('SCROLL DOWN ▾');
    expect(cueKicker(false)).toBe('NEXT PAGE');
    expect(readFileSync('src/lib/swipe-nav.ts', 'utf8')).toContain('kicker.textContent = cueKicker(finePointer());');
    const c = css('components');
    expect(c).toMatch(/\n\.swipe-cue \.swc-kicker \{ display: block;/);
    expect(c).toContain('@media (pointer: coarse) { .swipe-cue[data-state="scroll"] .swc-kicker { display: none; } }');
  });

  it('it can be read: 11 px, full ink, the void halo (it was 9 px at 80 % over a moving picture)', () => {
    const cue = rule(css('components'), '.swipe-cue');
    expect(cue).toContain('font-size: 11px');
    expect(cue).toContain('text-shadow: 0 0 4px rgba(6, 6, 6, 0.95)');
    expect(cue).not.toContain('opacity: 0.8');
  });

  it("the contact page's end mark stands clear of it", () => {
    expect(rule(css('contact'), '.c-eof')).toContain('padding: 56px 28px 96px');
  });
});

describe('only what can be pressed looks pressable', () => {
  it("a genre is a tag, not the site's pill button", () => {
    const pill = rule(css('project'), '.p-pill');
    expect(pill).toContain('border: 1px dotted');
    expect(pill).not.toContain('border-radius: 999px');
  });

  it('a skill row no longer fills on hover, as the real links do', () => {
    expect(css('about')).not.toContain('.a-bar:hover');
  });

  it('a line beside the photo does not end in the arrow the buttons wear', () => {
    const lines = /const callouts[^=]*= \[([\s\S]*?)\n  \];/.exec(readFileSync('src/pages/about.ts', 'utf8').replace(/\r\n/g, '\n'))![1];
    expect(lines).toContain("['ALIAS',"); expect(lines).not.toContain('▸');
  });

  it('the crosshair boxes itself over every link and button, labelled or not', () => {
    expect(readFileSync('src/shell/cursor.ts', 'utf8')).toContain("c.classList.toggle('on-link', !!(e.target as Element).closest?.('a, button'))");
    expect(css('base')).toContain('#cursor.has-label .x, #cursor.on-link .x {');
  });
});

describe('small words', () => {
  it("the homepage's one plain line, who this is, is no longer its smallest type", () => {
    expect(rule(css('components'), '.home-data')).toContain('font-size: 13px');
  });

  it("the city's dials are readable and a thumb can hit them", () => {
    const s = css('story');
    expect(rule(s, '.a3-fly button')).toContain('font-size: var(--t-xs)');
    expect(rule(s, '.a3-tod button')).toContain('font-size: var(--t-xs)');
    expect(s).toMatch(/\.a3-fly button, \.a3-tod button \{ min-height: 44px;/);
  });
});
