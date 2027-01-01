import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SMALL_ROWS, copyFor, outgrown, readSmall, smallName, smallRowsFor, type SmallMap } from '../src/lib/small-loops';
import { chapterFilms, scanSmall } from '../src/lib/wall-scan';
import { NEAR, behind, catchUp } from '../src/works/catch-up';
import { mp4Facts, mp4Size } from './mp4-facts';

// SMALL LOOPS (owner, 2027-01-01: WORK's video lighter "without a visible drop in quality"; "Yes, small first").

const root = fileURLToPath(new URL('../public/content/', import.meta.url));
const REBUILD = 'run "npm run walls" and commit public/content/small/';

describe('which copy a pane plays', () => {
  const copies = [{ rows: 400, url: 'b' }, { rows: 270, url: 'a' }];
  it('is the lightest that fills it, and none where only the loop does', () => {
    expect(copyFor(copies, 143)?.url).toBe('a');
    expect(copyFor(copies, 297)?.url).toBe('a'); // (a tenth over its own size: nothing an eye finds)
    expect(copyFor(copies, 298)?.url).toBe('b');
    expect(copyFor(copies, 440)?.url).toBe('b');
    expect(copyFor(copies, 441)).toBeNull();
    expect(copyFor([], 100)).toBeNull();
    expect([outgrown(270, 297), outgrown(270, 298)]).toEqual([false, true]);
  });
  it('a copy is made at both heights, twice as tall for a vertical film, never near the loop it comes from', () => {
    expect(smallRowsFor(1280, 720)).toEqual([...SMALL_ROWS]);
    expect(smallRowsFor(1280, 534)).toEqual([270, 400]);
    expect(smallRowsFor(720, 1280)).toEqual([540, 800]);
    expect(smallRowsFor(640, 360)).toEqual([270]);
    expect(smallRowsFor(480, 270)).toEqual([]);
  });
  it('the manifest is read as data: what is not a copy is left out', () => {
    expect(readSmall({ a: [[270, '0123abcd'], [400, 'nope'], ['270', '0123abcd'], null], b: [], c: 'x' })).toEqual({ a: [[270, '0123abcd']] });
    for (const bad of [null, undefined, 3, 'x', [1]]) expect(readSmall(bad)).toEqual({});
  });
});

describe('the shipped copies', () => {
  const map = JSON.parse(readFileSync(`${root}small/small.json`, 'utf8')) as SmallMap;
  const films = chapterFilms(root);
  it('every film has its copies, made from the loop that is on disk now', () => {
    const listed = scanSmall(root);
    expect(films.map((f) => f.slug).filter((s) => !listed[s]), `a loop changed, or a film is new: ${REBUILD}`).toEqual([]);
    expect(Object.keys(map).sort(), REBUILD).toEqual(films.map((f) => f.slug).sort());
  });
  it('the folder holds those files and no other', () => {
    const want = Object.entries(map).flatMap(([slug, f]) => f.copies.map(([rows]) => smallName(slug, rows)));
    expect(readdirSync(`${root}small`).sort()).toEqual([...want, 'small.json'].sort());
  });
  for (const [slug, f] of Object.entries(map)) {
    it(`${slug}: the loop's own shape and length, playing before the whole file is in, and lighter than the loop`, () => {
      const loop = `${root}projects/${slug}/${f.loop.file}`, [w, h] = mp4Size(loop)!, whole = mp4Facts(loop);
      // (a copy that came out no lighter than its loop is not kept: MISTCHILD's larger one, all leaves and grain)
      expect(smallRowsFor(w, h)).toEqual(expect.arrayContaining(f.copies.map(([rows]) => rows)));
      expect(f.copies.length).toBeGreaterThan(0);
      for (const [rows, version] of f.copies) {
        const path = `${root}small/${smallName(slug, rows)}`, facts = mp4Facts(path), size = mp4Size(path)!;
        expect(size[1]).toBe(rows);
        expect(Math.abs(size[0] - (rows * w) / h)).toBeLessThanOrEqual(1);
        expect(facts.seconds).toBeCloseTo(whole.seconds, 1);
        expect(facts.boxes.indexOf('moov')).toBeLessThan(facts.boxes.indexOf('mdat'));
        expect(facts.bytes).toBeLessThan(whole.bytes);
        expect(createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 8), 'the version in its address').toBe(version);
      }
    });
  }
  it('a category opens under 8 MB on an ordinary window (21.5 MB before)', () => {
    const light = (wall: string) => films.filter((f) => f.walls.includes(wall as never)).reduce((n, f) => {
      const rows = Math.min(...map[f.slug].copies.map(([r]) => r));
      return n + mp4Facts(`${root}small/${smallName(f.slug, rows)}`).bytes;
    }, 0) / 1e6;
    expect(light('machine')).toBeLessThan(8);
    expect(light('human')).toBeLessThan(10); // (COLORIST's fifteen and EDITOR's three more)
    expect(existsSync(`${root}small/small.json`)).toBe(true);
  });
});

describe('one video takes the place of another', () => {
  type Fn = () => void;
  class Clip {
    at = 0; duration = 8; seeks: number[] = []; playing = false; frame: Fn | null = null;
    private on = new Map<string, Set<Fn>>();
    get currentTime(): number { return this.at; }
    set currentTime(t: number) { this.at = t; this.seeks.push(+t.toFixed(3)); }
    play(): Promise<void> { this.playing = true; return Promise.resolve(); }
    addEventListener(t: string, f: Fn): void { if (!this.on.has(t)) this.on.set(t, new Set()); this.on.get(t)!.add(f); }
    removeEventListener(t: string, f: Fn): void { this.on.get(t)?.delete(f); }
    fire(t: string): void { for (const f of [...(this.on.get(t) ?? [])]) f(); }
    requestVideoFrameCallback(f: Fn): number { this.frame = f; return 1; }
    show(): void { const f = this.frame; this.frame = null; f?.(); }
    get heard(): number { return [...this.on.values()].reduce((n, s) => n + s.size, 0); }
  }
  const pair = () => {
    const from = new Clip(), to = new Clip(), said: string[] = [];
    const stop = catchUp(from as never, to as never, () => said.push('done'), () => said.push('fail'));
    return { from, to, said, stop };
  };
  it('the lag is read the short way round the loop', () => {
    expect(behind(1, 0.5, 8)).toBeCloseTo(0.5);
    expect(behind(0.1, 7.9, 8)).toBeCloseTo(0.2);
    expect(behind(7.9, 0.1, 8)).toBeCloseTo(-0.2);
    expect(behind(3, 1, NaN)).toBe(2);
  });
  it('waits until both show the same moment, aiming further ahead by what the last try lacked', () => {
    const { from, to, said } = pair();
    from.at = 2;
    to.fire('loadedmetadata');
    expect(to.seeks).toEqual([2.1]);
    from.at = 2.5; to.fire('seeked'); to.show(); // (the seek took half a second: 0.4 behind)
    expect([said, to.seeks.at(-1)]).toEqual([[], 3]);
    from.at = 3.02; to.fire('seeked'); to.show();
    expect(Math.abs(from.at - to.at)).toBeLessThanOrEqual(NEAR);
    expect(said).toEqual(['done']);
    expect(to.heard, 'it listens to nothing any more').toBe(0);
  });
  it('a seek past the end comes round', () => {
    const { from, to } = pair();
    from.at = 7.95; to.fire('loadedmetadata');
    expect(to.seeks).toEqual([0.05]);
  });
  it('a slow line ends after a few tries, a broken file says so once, and a call-off is silent', () => {
    const slow = pair();
    slow.to.fire('loadedmetadata');
    for (let i = 0; i < 9; i++) { slow.from.at += 1.3 * (i + 1); slow.to.fire('seeked'); slow.to.show(); }
    expect(slow.said).toEqual(['done']);
    const broken = pair();
    broken.to.fire('error'); broken.to.fire('error');
    expect(broken.said).toEqual(['fail']);
    const off = pair();
    off.to.fire('loadedmetadata'); off.to.fire('seeked'); off.stop(); off.to.show(); off.to.fire('error');
    expect(off.said).toEqual([]);
  });
});
