import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { homeLoopUrl } from '../src/lib/content';

const src = (f: string) => readFileSync(f, 'utf8');

describe('each page preloads its own first screen (owner, 2026-12-09)', () => {
  it("the homepage: the reel's module and its first clip, adopted by the reel (one address for both)", () => {
    expect(homeLoopUrl('loop 1.mp4')).toBe('/content/home/loop%201.mp4');
    expect(src('src/home/hero.ts')).toContain('homeLoopUrl(f)');
    expect(src('src/home/hero.ts')).toContain("const v = adopted ?? document.createElement('video');");
    expect(src('src/home/hero.ts')).toContain('if (probe && !adopted) playOrNote(v);');
    expect(src('src/home/hero.ts')).toContain('if (v.readyState >= 1) onMeta();');
    expect(src('src/pages/index.ts')).toContain("preloadTask('PRELOAD PAGE MEDIA'");
  });
  it('ABOUT: the portrait, decoded', () => {
    expect(src('src/pages/about.ts')).toContain("preloadTask('PRELOAD PAGE MEDIA'");
    expect(src('src/pages/about.ts')).toContain("kind: 'image', url, decode: true");
  });
  it("STORY: the city's module where the city will be live, its still where it will not; never the city's build", () => {
    const s = src('src/pages/story.ts');
    expect(s).toContain("preloadTask('PRELOAD PAGE MEDIA'");
    expect(s).toContain("cityGate(probeGpu()) === 'live'");
  });
  it('WORK and CONTACT have no preload task (WORK keeps CACHE FLOOR POSTERS)', () => {
    expect(src('src/pages/works.ts')).not.toContain('preloadTask(');
    expect(src('src/pages/contact.ts')).not.toContain('preloadTask(');
  });
});
