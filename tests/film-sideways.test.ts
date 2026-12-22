import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The overnight audit, 2026-12-23. The film page on a phone held on its side (css-01, audit-phone-01).
const css = readFileSync('src/styles/project.css', 'utf8').replace(/\r\n/g, '\n');

describe('a film page on a phone held on its side', () => {
  const at = css.indexOf('  @media (orientation: landscape) and (max-height: 480px) {');
  const block = css.slice(at, css.indexOf('\n  }\n', at));

  it('has its own rules, for a finger only: inside the bar\'s touch block, after the rules they answer', () => {
    expect(at).toBeGreaterThan(0);
    expect(css.lastIndexOf('/* narrow: ', at)).toBe(css.lastIndexOf('/* narrow: touch */\n@media (pointer: coarse) {', at));
    expect(at).toBeGreaterThan(css.indexOf('\n.p-player {'));
    expect(at).toBeGreaterThan(css.indexOf('.p-callouts:has('));
  });

  it("the readouts leave the title's place", () => {
    expect(block).toContain('.p-callouts { display: none; }');
  });

  it("the player and the site's own bar stand whole under the header; vertical footage and a film in parts keep their sizes", () => {
    const rule = /\.p-player:not\(\.p-player--tall\):has\(> \.p-film--android\) \{([^}]*)\}/.exec(block)?.[1] ?? '';
    expect(rule).toContain('width: min(100%, calc((100svh - 112px) * var(--player-ratio, 1.7778)));');
    expect(rule).toContain('scroll-margin-top: 66px;');
    expect(readFileSync('src/pages/project.ts', 'utf8')).toContain("player.classList.toggle('p-player--tall', aspectRatio(p.aspect) < 1);");
  });
});
