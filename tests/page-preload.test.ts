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
    expect(s).toContain("gateNow() === 'live'");
    expect(s).toContain('gateAnswer ??= cityGate(probeGpu())'); // (asked once: each probe makes WebGL contexts)
  });
  it('the preload task stands LAST in each page\'s task list: the cap counts from the screen\'s start, and a task after it would wait for it', () => {
    const mark = "preloadTask('PRELOAD PAGE MEDIA'";
    /** the `{ label: ... }` tasks that stand after the preload inside the task list (the list ends at the first line
     *  after it that begins with `]`) */
    const after = (s: string): string[] => {
      const at = s.indexOf(mark);
      if (at < 0) return ['(no preload task)'];
      const rest = s.slice(at);
      const close = rest.search(/\n\s*\]/);
      return (close < 0 ? rest : rest.slice(0, close)).match(/\{\s*label:/g) ?? [];
    };
    for (const f of ['src/pages/project.ts', 'src/pages/about.ts', 'src/pages/index.ts', 'src/pages/story.ts', 'src/pages/works.ts']) expect(after(src(f)), f).toEqual([]);
    // (the check itself catches a task placed after the preload, and ignores what stands after the list)
    expect(after(`[\n  { label: 'A', run },\n  ${mark}, () => []),\n  { label: 'LATE', run },\n]);\nconst x = { label: 'not a task' };`)).toHaveLength(1);
    expect(after(`[\n  { label: 'A', run },\n  ${mark}, () => []),\n]);\nconst x = { label: 'not a task' };`)).toEqual([]);
  });
  it("WORK: the rest of the shown chapter's posters, after CACHE FLOOR POSTERS has the first; CONTACT has none", () => {
    const s = src('src/pages/works.ts');
    expect(s.indexOf("label: 'CACHE FLOOR POSTERS'")).toBeGreaterThan(0);
    expect(s.indexOf("preloadTask('PRELOAD PAGE MEDIA'")).toBeGreaterThan(s.indexOf("label: 'CACHE FLOOR POSTERS'"));
    expect(src('src/pages/contact.ts')).not.toContain('preloadTask(');
  });
});
