import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { filmPreload } from '../src/project/preload-list';

const m = {
  poster: '/content/projects/katara/poster.jpg',
  loop: '/content/projects/katara/preview.mp4',
  stills: ['/content/projects/katara/stills/01.jpg', '/content/projects/katara/stills/02.jpg'],
  thread: ['/content/projects/katara/thread/01.jpg'],
  players: ['https://www.youtube-nocookie.com', 'https://www.youtube-nocookie.com'],
};

describe("a film page's preload (owner, 2026-12-09)", () => {
  it('the poster decoded, the top loop in the page\'s own element, the hosts; then, once those have answered, the thread and every still in wall order', () => {
    const hero = {} as HTMLVideoElement;
    expect(filmPreload(m, false, hero)).toEqual([
      { kind: 'image', url: m.poster, decode: true },
      { kind: 'video', url: m.loop, el: hero },
      { kind: 'connect', origin: 'https://www.youtube-nocookie.com' },
      { kind: 'image', url: m.thread[0], later: true },
      { kind: 'image', url: m.stills[0], later: true },
      { kind: 'image', url: m.stills[1], later: true },
    ]);
  });
  it('a data saver or a 2g line: the first screen only (no thread, no stills)', () => {
    expect(filmPreload(m, true, null).map((i) => i.kind)).toEqual(['image', 'video', 'connect']);
  });
  it('a film with no loop: no video', () => {
    expect(filmPreload({ ...m, loop: null }, false, null).some((i) => i.kind === 'video')).toBe(false);
  });
  it('the page adopts what was preloaded: the hero keeps its address, runs its ready step at once, and hears an early error', () => {
    const page = readFileSync('src/pages/project.ts', 'utf8');
    expect(page).toContain("if (hero.getAttribute('src') !== chain[0]) hero.src = chain[0];");
    expect(page).toContain('if (hero.readyState >= 3) onCanPlay();');
    expect(page).toContain("if (hero.error) hero.dispatchEvent(new Event('error'));");
    expect(page).toContain("preloadTask('PRELOAD PAGE MEDIA'");
    // (the hero takes the film's shape under the screen, not as it fades; render does it again where no preload runs)
    expect(page).toMatch(/if \(!p\) return \[\];\s+dressHero\(p\);/);
    expect(page).toMatch(/\n  dressHero\(p\);\s+\/\/ The page chrome/);
    expect(page).toContain("if (!hero.paused) hero.dispatchEvent(new Event('playing'));");
    // (after the touch retry is declared: the playing handler removes its listeners, and a const read before its line throws)
    expect(page.indexOf("if (!hero.paused) hero.dispatchEvent(new Event('playing'));")).toBeGreaterThan(page.indexOf('const retry = () =>'));
  });
});
