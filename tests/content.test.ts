import { describe, expect, it } from 'vitest';
import {
  aspectRatio,
  ContentError,
  getSlugFromSearch,
  isBlank,
  loopSrcChain,
  parseFloor,
  parseJson,
  parseProjects,
  parseSite,
  projectAssetUrl,
} from '../src/lib/content';
import { embedSrc } from '../src/lib/embeds';

const validProject = () => ({
  slug: 'neon-dream',
  title: 'Neon Dream',
  year: 2025,
  role: 'Director / DoP',
  runtime: '12:40',
  tags: ['short film'],
  accent: '#C8FF00',
  tileSize: 'large',
  credits: [{ role: 'Director', name: 'Revachol' }],
  film: { type: 'vimeo', src: 'https://vimeo.com/76979871' },
  stills: ['01.jpg', '02.jpg'],
  position: { col: 0, row: 0 },
});

const validSite = () => ({
  name: 'REVACHOL',
  tagline: 'cinematic filmmaker',
  email: 'mail@example.com',
  nav: [
    { label: 'HOMEPAGE', href: '/index.html' },
    { label: 'WORK', href: '/works.html' },
  ],
  socials: [{ label: 'INSTAGRAM', href: 'https://instagram.com/x' }],
});

describe('parseSite', () => {
  it('accepts a full valid site', () => {
    const s = parseSite(validSite());
    expect(s.name).toBe('REVACHOL');
    expect(s.nav).toHaveLength(2);
    expect(s.socials[0].label).toBe('INSTAGRAM');
  });

  it('defaults tagline, email, socials', () => {
    const s = parseSite({ name: 'X', nav: [{ label: 'A', href: '/a' }] });
    expect(s.tagline).toBe('');
    expect(s.email).toBe('');
    expect(s.socials).toEqual([]);
  });

  it('rejects missing name and empty nav', () => {
    expect(() => parseSite({ nav: [{ label: 'A', href: '/a' }] })).toThrow(ContentError);
    expect(() => parseSite({ name: 'X', nav: [] })).toThrow(/nav/);
  });

  it('takes a link only as a path on this site, https or mailto (security review 2026-10-07)', () => {
    const withNav = (href: string) => ({ name: 'X', nav: [{ label: 'A', href }] });
    for (const href of ['/works.html', 'https://www.instagram.com/x', 'HTTPS://example.com/', 'mailto:mail@example.com']) {
      expect(parseSite(withNav(href)).nav[0].href).toBe(href);
    }
    for (const href of [
      'javascript:void(0)', 'JavaScript:void(0)', ' javascript:void(0)', 'java\tscript:void(0)', 'data:text/html,x',
      'http://example.com/', '//example.com/x', '/\\example.com/x', 'works.html', '/works.html\n', '',
    ]) {
      expect(() => parseSite(withNav(href)), JSON.stringify(href)).toThrow(/nav\[0\]\.href/);
    }
    expect(() => parseSite({ ...validSite(), socials: [{ label: 'X', href: 'javascript:void(0)' }] })).toThrow(
      /socials\[0\]\.href/,
    );
  });
});

describe('parseProjects', () => {
  it('accepts a full valid project', () => {
    const [p] = parseProjects([validProject()]);
    expect(p.slug).toBe('neon-dream');
    expect(p.tileSize).toBe('large');
    expect(p.film).toEqual({ type: 'vimeo', src: 'https://vimeo.com/76979871' });
    expect(p.position).toEqual({ col: 0, row: 0 });
  });

  it('fills defaults for optional fields', () => {
    const [p] = parseProjects([{ slug: 'a-b', title: 'AB', year: 2024 }]);
    expect(p.role).toBe('');
    expect(p.runtime).toBe('');
    expect(p.tags).toEqual([]);
    expect(p.accent).toBe('#C8FF00');
    expect(p.tileSize).toBe('normal');
    expect(p.credits).toEqual([]);
    expect(p.film).toBeNull();
    expect(p.stills).toEqual([]);
    expect(p.position).toBeNull();
  });

  it('rejects bad slugs, duplicate slugs, bad accent, bad year, bad film type, bad tileSize', () => {
    expect(() => parseProjects([{ ...validProject(), slug: 'Neon Dream' }])).toThrow(/slug/);
    expect(() => parseProjects([validProject(), validProject()])).toThrow(/duplicate/);
    expect(() => parseProjects([{ ...validProject(), accent: 'green' }])).toThrow(/accent/);
    expect(() => parseProjects([{ ...validProject(), year: 'yesterday' }])).toThrow(/year/);
    expect(() => parseProjects([{ ...validProject(), film: { type: 'dvd', src: 'x' } }])).toThrow(/film.type/);
    expect(() => parseProjects([{ ...validProject(), tileSize: 'huge' }])).toThrow(/tileSize/);
  });

  it('rejects non-array root and empty array', () => {
    expect(() => parseProjects({})).toThrow(/array/);
    expect(() => parseProjects([])).toThrow(/at least one/);
  });

  it('names the offending project in the error', () => {
    try {
      parseProjects([{ ...validProject(), year: -1 }]);
      expect.unreachable();
    } catch (e) {
      expect((e as ContentError).message).toContain('neon-dream');
    }
  });
});

// (owner 2026-09-27: "leave the original panes as they left blank, i am about to fill in two more")
describe('held places on the floor (blank entries)', () => {
  const blank = (extra: Record<string, unknown> = {}) => ({ blank: true, category: 'human', tileSize: 'large', ...extra });

  it('parseFloor keeps films and held places in json order; a held place is keyed blank-<json index>', () => {
    const floor = parseFloor([validProject(), blank(), { ...validProject(), slug: 'b' }, blank({ tileSize: undefined })]);
    expect(floor.map((it) => it.slug)).toEqual(['neon-dream', 'blank-1', 'b', 'blank-3']);
    expect(floor.map(isBlank)).toEqual([false, true, false, true]);
    const b = floor[1];
    expect(b).toEqual({ blank: true, gap: false, slug: 'blank-1', category: 'human', tileSize: 'large', position: null });
    expect(floor[3]).toMatchObject({ tileSize: 'normal', category: 'human' }); // the same defaults a film gets
  });

  it('parseProjects is films only — no dossier, count or chain ever sees a held place', () => {
    const films = parseProjects([validProject(), blank(), { ...validProject(), slug: 'b' }]);
    expect(films.map((p) => p.slug)).toEqual(['neon-dream', 'b']);
  });

  it('refuses a bad held place, a film squatting a blank-N key, and a floor of held places only', () => {
    expect(() => parseFloor([validProject(), blank({ category: 'robot' })])).toThrow(/category/);
    expect(() => parseFloor([validProject(), blank({ tileSize: 'huge' })])).toThrow(/tileSize/);
    expect(() => parseProjects([blank(), { ...validProject(), slug: 'blank-0' }])).toThrow(/duplicate|blank-0/);
    expect(() => parseProjects([blank()])).toThrow(/at least one/);
  });
});

// (owner 2026-09-27: "remove the pane where MISTCHILD once stood" — the place keeps its turn in the fill order, so
//  no neighbour slides into it, and nothing is drawn there)
describe('open gaps on the floor (gap entries)', () => {
  const gap = (extra: Record<string, unknown> = {}) => ({ gap: true, category: 'human', ...extra });

  it('parseFloor reads a gap as a floor item that is no film, keyed gap-<json index>, normal-sized by default', () => {
    const floor = parseFloor([validProject(), gap(), { ...validProject(), slug: 'b' }]);
    expect(floor.map((it) => it.slug)).toEqual(['neon-dream', 'gap-1', 'b']);
    expect(floor.map(isBlank)).toEqual([false, true, false]);
    expect(floor[1]).toEqual({ blank: true, gap: true, slug: 'gap-1', category: 'human', tileSize: 'normal', position: null });
  });

  it('parseProjects never sees a gap', () => {
    const films = parseProjects([validProject(), gap(), { ...validProject(), slug: 'b' }]);
    expect(films.map((p) => p.slug)).toEqual(['neon-dream', 'b']);
  });

  it('refuses a bad gap and a film squatting a gap-N key', () => {
    expect(() => parseFloor([validProject(), gap({ category: 'robot' })])).toThrow(/category/);
    expect(() => parseProjects([validProject(), { ...validProject(), slug: 'gap-7' }])).toThrow(/reserved/);
  });
});

describe('parseJson', () => {
  it('wraps syntax errors as ContentError with the file name', () => {
    try {
      parseJson('{ "a": ', 'projects.json');
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ContentError);
      expect((e as ContentError).file).toBe('projects.json');
      expect((e as ContentError).detail).toContain('JSON');
    }
  });
});

describe('helpers', () => {
  it('builds asset urls', () => {
    expect(projectAssetUrl('neon-dream', 'preview.mp4')).toBe('/content/projects/neon-dream/preview.mp4');
  });

  it('aspect: defaults 16:9, accepts 4:3 and 2.39:1, rejects junk', () => {
    expect(parseProjects([validProject()])[0].aspect).toBe('16:9');
    expect(parseProjects([{ ...validProject(), aspect: '4:3' }])[0].aspect).toBe('4:3');
    expect(parseProjects([{ ...validProject(), aspect: '2.39:1' }])[0].aspect).toBe('2.39:1');
    expect(() => parseProjects([{ ...validProject(), aspect: 'wide' }])).toThrow(ContentError);
  });

  it('client: defaults empty, accepts a name', () => {
    expect(parseProjects([validProject()])[0].client).toBe('');
    expect(parseProjects([{ ...validProject(), client: 'Garena' }])[0].client).toBe('Garena');
  });

  // the owner, 2026-11-24, of XIÊU LÒNG: "I need the following info: Artist: … Production House: …", then "Underneath
  // PRODUCTION HOUSE, write Director: Khadarec [XPOKIT]"
  it('artist, productionHouse and director: default empty, accept a name, reject junk', () => {
    const [bare] = parseProjects([validProject()]);
    expect([bare.artist, bare.productionHouse, bare.director]).toEqual(['', '', '']);
    const named = { artist: 'Dung Hoang Pham / PHUCNAM', productionHouse: 'XPOKIT', director: 'Khadarec [XPOKIT]' };
    const [p] = parseProjects([{ ...validProject(), ...named }]);
    expect([p.artist, p.productionHouse, p.director]).toEqual(['Dung Hoang Pham / PHUCNAM', 'XPOKIT', 'Khadarec [XPOKIT]']);
    expect(() => parseProjects([{ ...validProject(), artist: 7 }])).toThrow(ContentError);
    expect(() => parseProjects([{ ...validProject(), productionHouse: ['XPOKIT'] }])).toThrow(ContentError);
    expect(() => parseProjects([{ ...validProject(), director: { name: 'Khadarec' } }])).toThrow(ContentError);
  });

  it("film.type embed: accepted, carrying a listed platform's iframe verbatim", () => {
    const [p] = parseProjects([
      { ...validProject(), film: { type: 'embed', src: '<iframe src="https://www.facebook.com/plugins/video.php?x=1"></iframe>' } },
    ]);
    expect(p.film?.type).toBe('embed');
  });

  it('filmPending: defaults false, accepts true, rejects junk', () => {
    expect(parseProjects([validProject()])[0].filmPending).toBe(false);
    expect(parseProjects([{ ...validProject(), filmPending: true }])[0].filmPending).toBe(true);
    expect(() => parseProjects([{ ...validProject(), filmPending: 'yes' }])).toThrow(ContentError);
  });

  it('focus: where the subject sits, "X% Y%" (owner 2026-10-20: a focus point per film for the phone\'s crop)', () => {
    expect(parseProjects([validProject()])[0].focus).toBe('50% 50%');
    expect(parseProjects([{ ...validProject(), focus: '35% 50%' }])[0].focus).toBe('35% 50%');
    expect(parseProjects([{ ...validProject(), focus: ' 0%   100% ' }])[0].focus).toBe('0% 100%');
    expect(parseProjects([{ ...validProject(), focus: '62.5% 40%' }])[0].focus).toBe('62.5% 40%');
    for (const bad of ['35%', '35 50', 'left', '35% 50% 10%', '101% 50%', '50% 120%', '-5% 50%', '']) {
      expect(() => parseProjects([{ ...validProject(), focus: bad }]), bad).toThrow(/focus must look like "35% 50%"/);
    }
    expect(() => parseProjects([{ ...validProject(), focus: 35 }])).toThrow(ContentError);
  });

  it('aspect 9:16, a vertical film (owner 2026-09-28: "a special vertical pane … vertical stills for all vertical projects")', () => {
    expect(parseProjects([{ ...validProject(), aspect: '9:16' }])[0].aspect).toBe('9:16');
    expect(aspectRatio('9:16')).toBeCloseTo(0.5625, 6);
    expect(() => parseProjects([{ ...validProject(), aspect: '1:1' }])).toThrow(ContentError);
  });

  // (owner 2026-12-17, of HANOI PREMIUM's 4:5 footage, shown it whole, cropped into the 9:16 pane, and inside the 9:16
  //  pane with bars: "A: 4:5 whole")
  it('aspect 4:5, a portrait film shown whole in its own shape: vertical like 9:16, at 0.8', () => {
    expect(parseProjects([{ ...validProject(), aspect: '4:5' }])[0].aspect).toBe('4:5');
    expect(aspectRatio('4:5')).toBe(0.8);
    expect(aspectRatio('4:5')).toBeLessThan(1); // (every surface that stands a vertical film upright reads ratio < 1)
    for (const bad of ['5:4', '4:5 ', '0.8', '4/5'])
      expect(() => parseProjects([{ ...validProject(), aspect: bad }]), bad).toThrow(/aspect must be "16:9", "4:3", "3:2", "2.39:1", "9:16" or "4:5"/);
    // the shapes before it read as they did
    expect(aspectRatio('9:16')).toBe(9 / 16);
    expect(aspectRatio('16:9')).toBe(16 / 9);
  });

  // (owner 2026-11-24, asked with pictures, of XIÊU LÒNG's 3:2 picture: "Keep 3:2, add that pane")
  it('aspect 3:2, a film in its own 3:2 ratio: the pane, the hero and the wall at 1.5', () => {
    expect(parseProjects([{ ...validProject(), aspect: '3:2' }])[0].aspect).toBe('3:2');
    expect(aspectRatio('3:2')).toBe(1.5);
    expect(() => parseProjects([{ ...validProject(), aspect: '3:1' }])).toThrow(ContentError);
    expect(() => parseProjects([{ ...validProject(), aspect: 'wide' }])).toThrow(/aspect must be "16:9", "4:3", "3:2", "2.39:1", "9:16" or "4:5"/);
  });

  it('film as a list (owner 2026-09-28: "one watch will spawn two"): every part in order as films, the first as film', () => {
    const [p] = parseProjects([{ ...validProject(), film: [
      { type: 'youtube', src: 'https://www.youtube.com/embed/hfq64ykkQs4', label: 'Digital Ad #1' },
      { type: 'youtube', src: 'https://www.youtube.com/embed/60ga3V46lk4', label: 'Digital Ad #2' },
    ] }]);
    expect(p.films.map((f) => [f.src.slice(-11), f.label])).toEqual([['hfq64ykkQs4', 'Digital Ad #1'], ['60ga3V46lk4', 'Digital Ad #2']]);
    expect(p.film).toBe(p.films[0]);
    // one object is a one-part list, none an empty one
    expect(parseProjects([validProject()])[0].films).toEqual([{ type: 'vimeo', src: 'https://vimeo.com/76979871' }]);
    expect(parseProjects([{ ...validProject(), film: null }])[0].films).toEqual([]);
    expect(() => parseProjects([{ ...validProject(), film: [] }])).toThrow(/film list is empty/);
    // (the first part's link is one the page can read, so each refusal is for the field it names)
    expect(() => parseProjects([{ ...validProject(), film: [{ type: 'youtube', src: 'https://youtu.be/aqz-KE-bpKQ' }, { type: 'tv', src: 'y' }] }])).toThrow(/film\[1\]\.type/);
    expect(() => parseProjects([{ ...validProject(), film: [{ type: 'youtube', src: 'https://youtu.be/aqz-KE-bpKQ', label: 7 }] }])).toThrow(/film\[0\]\.label/);
  });

  it('filmPrivate: defaults false, accepts true, rejects junk — and never beside filmPending (owner 2026-09-28)', () => {
    // a real film that will never be online (MIEN VIEN: the director keeps it off the public web)
    expect(parseProjects([validProject()])[0].filmPrivate).toBe(false);
    expect(parseProjects([{ ...validProject(), film: null, filmPrivate: true }])[0].filmPrivate).toBe(true);
    expect(() => parseProjects([{ ...validProject(), filmPrivate: 'yes' }])).toThrow(ContentError);
    // "private for good" and "link coming soon" say opposite things
    expect(() => parseProjects([{ ...validProject(), film: null, filmPending: true, filmPrivate: true }])).toThrow(/filmPending and filmPrivate/);
  });

  it('loop chain: preview.mp4 first, then the loop spellings — pane and hero share it', () => {
    expect(loopSrcChain('x')).toEqual([
      '/content/projects/x/preview.mp4',
      '/content/projects/x/loop.mp4',
      '/content/projects/x/loop_1.mp4',
      '/content/projects/x/loop-1.mp4',
    ]);
  });

  it('reads slug from search strings', () => {
    expect(getSlugFromSearch('?p=neon-dream')).toBe('neon-dream');
    expect(getSlugFromSearch('?x=1')).toBeNull();
    expect(getSlugFromSearch('')).toBeNull();
  });
});

// A link the film page cannot make a player of left an empty box under the film's thread while the hero still said
// PLAY, and a film with a link and filmPrivate played while THE LIST called it a private film (review, 2026-12-08).
// The parser reads each link the way the page does (lib/embeds.ts) and refuses, by its field, what the page cannot play.
describe('a film link the page cannot play is refused, naming the film and the field', () => {
  const withFilm = (film: unknown, extra: Record<string, unknown> = {}) => [{ ...validProject(), film, ...extra }];
  const SRC_REFUSED = /^\[projects\.json\] project "neon-dream" film\.src: /;
  /** links the page reads a player from */
  const READABLE: [string, string][] = [
    ['youtube', 'https://youtu.be/aqz-KE-bpKQ?si=x1Y_z'], // (YouTube's Share link)
    ['youtube', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=10s'],
    ['youtube', 'https://m.youtube.com/watch?v=aqz-KE-bpKQ'],
    ['youtube', 'https://www.youtube.com/embed/aqz-KE-bpKQ'],
    ['youtube', 'https://www.youtube.com/shorts/aqz-KE-bpKQ'],
    ['youtube', '<iframe width="560" height="315" src="https://www.youtube.com/embed/aqz-KE-bpKQ?si=x1Y_z" title="YouTube video player" frameborder="0" allowfullscreen></iframe>'],
    ['vimeo', 'https://vimeo.com/76979871'],
    ['vimeo', '<iframe src="https://player.vimeo.com/video/76979871?h=8272103f6e&badge=0" width="640" height="360" frameborder="0" allowfullscreen></iframe>'],
    ['vimeo', 'https://vimeo.com/76979871/8272103f6e'], // (an unlisted video's share link: the number, then its code)
    ['embed', '<iframe src="https://www.facebook.com/plugins/video.php?height=314&href=x&show_text=false" width="560" height="314"></iframe>'],
    ['embed', 'https://www.facebook.com/plugins/video.php?href=x'],
  ];
  /** links the page reads nothing from: the player's box stood empty */
  const UNREADABLE: [string, string][] = [
    ['youtube', 'https://www.youtube.com/watch?si=x&v=aqz-KE-bpKQ'], // (the video's number after another parameter)
    ['youtube', 'https://www.youtube.com/watch?app=desktop&v=aqz-KE-bpKQ'],
    ['youtube', 'https://www.youtube.com/live/aqz-KE-bpKQ?si=x'], // (YouTube's Share link for a live film)
    ['youtube', '<iframe src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?si=x"></iframe>'], // (privacy-enhanced embed code)
    ['youtube', 'x'],
    ['vimeo', 'https://vimeo.com/channels/staffpicks/76979871'],
    ['vimeo', 'https://vimeo.com/about'],
    ['embed', '<iframe src="https://www.dailymotion.com/embed/video/x8abcde"></iframe>'], // (a platform not in EMBED_HOSTS)
    ['embed', '<iframe src="http://www.facebook.com/plugins/video.php?x=1"></iframe>'],
    ['embed', 'just words'],
  ];

  it('a YouTube, Vimeo or pasted player link the page cannot read is refused as film.src', () => {
    for (const [type, src] of UNREADABLE) {
      expect(() => parseProjects(withFilm({ type, src })), `${type} ${src}`).toThrow(SRC_REFUSED);
    }
  });

  it('a film in parts names the part whose link cannot be read', () => {
    const parts = [
      { type: 'youtube', src: 'https://www.youtube.com/embed/hfq64ykkQs4', label: 'Digital Ad #1' },
      { type: 'youtube', src: 'https://www.youtube.com/live/60ga3V46lk4', label: 'Digital Ad #2' },
    ];
    expect(() => parseProjects(withFilm(parts))).toThrow(/^\[projects\.json\] project "neon-dream" film\[1\]\.src: /);
  });

  it('the parser takes a link exactly when the page can make a player of it', () => {
    for (const [type, src] of [...READABLE, ...UNREADABLE]) {
      const playable = embedSrc({ type: type as 'youtube' | 'vimeo' | 'embed', src }) !== null;
      let taken = true;
      try {
        parseProjects(withFilm({ type, src }));
      } catch (e) {
        if (!(e instanceof ContentError)) throw e;
        taken = false;
      }
      expect(taken, `${type} ${src}`).toBe(playable);
    }
    for (const [type, src] of READABLE) expect(parseProjects(withFilm({ type, src }))[0].film, src).toEqual({ type, src });
  });

  it("the owner's own file is a name in the film's folder, not an address: it is taken as it is", () => {
    expect(parseProjects(withFilm({ type: 'local', src: 'film.mp4' }))[0].film).toEqual({ type: 'local', src: 'film.mp4' });
  });

  it('a film with a link is never private: a private film has "film": null', () => {
    expect(() => parseProjects(withFilm({ type: 'vimeo', src: 'https://vimeo.com/76979871' }, { filmPrivate: true }))).toThrow(
      /^\[projects\.json\] project "neon-dream" .*filmPrivate/,
    );
    expect(() => parseProjects(withFilm({ type: 'local', src: 'film.mp4' }, { filmPrivate: true }))).toThrow(/filmPrivate/);
    expect(parseProjects(withFilm(null, { filmPrivate: true }))[0].filmPrivate).toBe(true);
  });
});
