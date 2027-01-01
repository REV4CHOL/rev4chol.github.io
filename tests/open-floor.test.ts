import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isBlank, parseFloor, parseJson, parseProjects } from '../src/lib/content';
import { CHANNELS, type ChannelKey, channelProjects } from '../src/works/channels';
import { listGroups } from '../src/works/index-list';
import { floorLayout, wallBox } from '../src/works/layout';
import { floorStream, OPEN_PLACES } from '../src/works/open-floor';
import { arrivalFilms, stripFilms, stripOrder } from '../src/works/reel';
import { chapterFloor } from './chapter-floor';
import { opened } from './floor-view';
import { stage } from './teddy-stage';

// (owner, 2026-12-31: "Develop a new section call "Coder" ... I code a lot of apps. This section is supposed to bring them
// onto our platform. But we will get into this later. Just make the section for me first"; of three pictures of what stands
// there until then: "C: Open floor")
const raw = parseJson(readFileSync('public/content/projects.json', 'utf8'), 'projects.json');

describe('CODER, with nothing in it yet', () => {
  it('holds no film, whatever a film\'s role line says', () => {
    expect(channelProjects(parseProjects(raw), 'coder')).toEqual([]);
    expect(channelProjects([{ category: 'machine' as const, role: 'Coder / AI Generalist' }], 'coder')).toEqual([]);
  });
  it('keeps the room of a wall, three by three, and draws none of it: gaps, in no file and in no count', () => {
    const open = floorStream([]), wall = floorLayout(open), box = wallBox(wall);
    expect(open).toHaveLength(OPEN_PLACES);
    expect(open.every((it) => isBlank(it) && it.gap)).toBe(true);
    expect(new Set(open.map((it) => it.slug)).size).toBe(OPEN_PLACES);
    expect(new Set(wall.map((b) => b.row)).size).toBe(3);
    expect(box.u0 + box.u1).toBeCloseTo(0, 6); expect(box.v0 + box.v1).toBeCloseTo(0, 6);
  });
  it('gives way to the first entry the category gets', () => {
    const one = parseFloor(raw).slice(0, 1);
    expect(floorStream(one)).toBe(one);
  });
  it('opens about as near as the other tabs: its floor, its god and its robots are their size', () => {
    for (const [w, h, fine] of [[2560, 1300, true], [1440, 790, true], [1366, 939, false], [820, 1180, false]] as const) {
      const near = (key: ChannelKey) => opened(chapterFloor(key), w, h, fine).scale, at = CHANNELS.filter((c) => c.key !== 'coder').map((c) => near(c.key)), coder = near('coder');
      expect(coder / Math.max(...at), `${w} x ${h}`).toBeLessThan(1.2);
      expect(coder / Math.min(...at), `${w} x ${h}`).toBeGreaterThan(1);
    }
  });
  // (the god's rails run through the open middle: sitting there he had the city run through him)
  it.each([[2560, 1300, true, 1], [1440, 790, true, 2], [1366, 939, false, 3]] as const)('the teddy keeps to the ground he has on the other tabs, round the wall, %i x %i', (w, h, fine, seed) => {
    const f = chapterFloor('coder'), s = stage('coder', w, h, fine, seed), acts = new Set<string>();
    expect(f.panes).toEqual([]);
    for (let i = 0; i < 14_400; i++) { // (twenty minutes)
      s.step();
      const b = s.bear.bear; acts.add(b.act);
      if (f.round.some((r) => b.u > r.u0 && b.u < r.u1 && b.v > r.v0 && b.v < r.v1)) throw new Error(`${b.act} ${b.clip} at ${i}: in the middle of the floor`);
    }
    expect(acts.size, 'and he has plenty to do there').toBeGreaterThan(8);
  });
  it('the god has no plate over him and the focus from the start: there is no film to have it', () => {
    const world = readFileSync('src/works/world.ts', 'utf8'), deep = readFileSync('src/works/overseer/deep.ts', 'utf8');
    expect(world).toContain('const sheets = (bare ? [] : wallSheets(placed)).map(');
    expect(world).toContain('w.seat.at, bare ? null : floorToWorld(');
    expect(deep).toContain('const rest = mid === null ? 0 : SOFT.open * awayFrom(seat, view, mid);');
  });
  it('on a phone it is a strip with no pane, which nothing sets moving', () => {
    expect(stripFilms(channelProjects(parseProjects(raw), 'coder'), 'coder')).toEqual([]);
    expect([stripOrder([], 2), arrivalFilms([])]).toEqual([[], []]);
    expect(readFileSync('src/works/reel-view.ts', 'utf8')).toContain('document.hidden || !lanes.length) return;');
  });
  it('has its tab after AI\'s, and no heading in THE LIST until something stands under it', () => {
    expect(CHANNELS[1]).toEqual({ key: 'coder', name: 'CODER' });
    expect(listGroups(parseProjects(raw)).map((g) => g.key)).toEqual(['machine', 'human', 'editor']);
  });
});
