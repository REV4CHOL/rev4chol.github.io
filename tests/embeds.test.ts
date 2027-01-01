import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { embedSrc, iframeSrc, playerSources, vimeoId, youtubeId } from '../src/lib/embeds';

describe('youtubeId', () => {
  it('parses common url shapes', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=aqz-KE-bpKQ')).toBe('aqz-KE-bpKQ');
    expect(youtubeId('https://youtu.be/aqz-KE-bpKQ')).toBe('aqz-KE-bpKQ');
    expect(youtubeId('https://www.youtube.com/shorts/aqz-KE-bpKQ')).toBe('aqz-KE-bpKQ');
    expect(youtubeId('https://www.youtube.com/embed/aqz-KE-bpKQ')).toBe('aqz-KE-bpKQ');
  });
  it('rejects junk', () => {
    expect(youtubeId('https://example.com/watch?v=nope')).toBeNull();
  });
});

describe('vimeoId', () => {
  it('parses plain and /video/ urls', () => {
    expect(vimeoId('https://vimeo.com/76979871')).toBe('76979871');
    expect(vimeoId('https://vimeo.com/video/76979871')).toBe('76979871');
  });
  it('rejects junk', () => {
    expect(vimeoId('https://vimeo.com/about')).toBeNull();
  });
});

describe('pasted embed codes', () => {
  // HOW-TO-EDIT promises `src` accepts the platform's full Share ▸ Embed
  // snippet verbatim — the id must come out of the surrounding iframe markup
  it('extracts the id from a pasted YouTube embed snippet', () => {
    expect(
      youtubeId(
        '<iframe width="560" height="315" src="https://www.youtube.com/embed/aqz-KE-bpKQ?si=x1Y_z" title="YouTube video player" frameborder="0" allowfullscreen></iframe>',
      ),
    ).toBe('aqz-KE-bpKQ');
  });
  it('extracts the id from a pasted Vimeo embed snippet', () => {
    expect(
      vimeoId(
        '<iframe src="https://player.vimeo.com/video/76979871?h=8272103f6e&badge=0" width="640" height="360" frameborder="0" allowfullscreen></iframe>',
      ),
    ).toBe('76979871');
  });
});

describe('the generic embed type — a known platform\'s iframe, verbatim', () => {
  const FB =
    '<iframe src="https://www.facebook.com/plugins/video.php?height=314&href=https%3A%2F%2Fwww.facebook.com%2Freel%2F1026445899822328%2F&show_text=false&width=560&t=0" width="560" height="314" style="border:none;overflow:hidden" scrolling="no" frameborder="0" allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowFullScreen="true"></iframe>';

  it('pulls the player url out of a pasted Facebook reel snippet', () => {
    expect(iframeSrc(FB)).toBe(
      'https://www.facebook.com/plugins/video.php?height=314&href=https%3A%2F%2Fwww.facebook.com%2Freel%2F1026445899822328%2F&show_text=false&width=560&t=0',
    );
  });

  it('passes a bare https url through untouched', () => {
    expect(iframeSrc('https://www.facebook.com/plugins/video.php?href=x')).toBe(
      'https://www.facebook.com/plugins/video.php?href=x',
    );
  });

  it('refuses non-https payloads', () => {
    expect(iframeSrc('http://evil.example/embed')).toBeNull();
    expect(iframeSrc('<iframe src="javascript:alert(1)"></iframe>')).toBeNull();
    expect(iframeSrc('just words')).toBeNull();
  });

  it('takes a player only from a platform the films play from (security review 2026-10-07)', () => {
    for (const url of [
      'https://www.facebook.com/plugins/video.php?href=x',
      'https://facebook.com/plugins/video.php?href=x',
      'https://www.tiktok.com/embed/v2/7212345678901234567',
      'https://www.instagram.com/reel/abc/embed',
      'https://player.vimeo.com/video/76979871',
      'https://www.youtube.com/embed/aqz-KE-bpKQ',
      'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ',
      'HTTPS://WWW.FACEBOOK.COM/plugins/video.php?href=x',
    ]) {
      expect(iframeSrc(url), url).toBe(url);
    }
    for (const url of [
      'https://player.example/embed/1',
      'https://www.facebook.com.player.example/plugins/video.php',
      'https://www.facebook.com@player.example/plugins/video.php',
      'https://player.example/?u=https://www.facebook.com/',
      'https://www.facebook.com:8443/plugins/video.php',
      'https://vimeo.com.player.example/video/1',
    ]) {
      expect(iframeSrc(url), url).toBeNull();
    }
    expect(iframeSrc('<iframe src="https://player.example/embed/1" allowfullscreen></iframe>')).toBeNull();
  });

  it('embedSrc serves the embed type verbatim from the pasted snippet', () => {
    expect(embedSrc({ type: 'embed', src: FB })).toBe(
      'https://www.facebook.com/plugins/video.php?height=314&href=https%3A%2F%2Fwww.facebook.com%2Freel%2F1026445899822328%2F&show_text=false&width=560&t=0',
    );
  });
});

describe('embedSrc', () => {
  it('builds privacy-friendly embed urls', () => {
    expect(embedSrc({ type: 'youtube', src: 'https://youtu.be/aqz-KE-bpKQ' })).toBe(
      'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?autoplay=1&rel=0',
    );
    expect(embedSrc({ type: 'vimeo', src: 'https://vimeo.com/76979871' })).toBe(
      'https://player.vimeo.com/video/76979871?autoplay=1',
    );
  });
  it('returns null for local films and unparseable urls', () => {
    expect(embedSrc({ type: 'local', src: 'film.mp4' })).toBeNull();
    expect(embedSrc({ type: 'youtube', src: 'https://example.com/x' })).toBeNull();
  });
  it("a film in parts (owner 2026-09-28): a part that waits has no autoplay, and each part's player talks", () => {
    const f = { type: 'youtube' as const, src: 'https://www.youtube.com/embed/60ga3V46lk4' };
    expect(embedSrc(f, { autoplay: false, origin: 'https://rev4chol.github.io' })).toBe(
      'https://www.youtube-nocookie.com/embed/60ga3V46lk4?autoplay=0&rel=0&enablejsapi=1&origin=https%3A%2F%2Frev4chol.github.io',
    );
    expect(embedSrc({ type: 'vimeo', src: 'https://vimeo.com/76979871' }, { autoplay: false })).toBe(
      'https://player.vimeo.com/video/76979871?autoplay=0',
    );
  });
});

// An unlisted Vimeo video plays only with the code its links carry after the number (`h`): without it Vimeo shows
// its "does not exist" error where the film should be. The share link carries the code as a path part, the Share ▸
// Embed code as `h=`; the player wants it first in its address (review, 2026-12-09).
describe('playerSources: what a film page may hold in a frame', () => {
  it('each player by its own address, once; a film of the owner\'s own file, or none that can be read, brings nothing', () => {
    expect(playerSources([
      { type: 'youtube', src: 'https://youtu.be/dQw4w9WgXcQ' }, { type: 'youtube', src: 'https://youtu.be/aaaaaaaaaaa' },
      { type: 'vimeo', src: 'https://vimeo.com/123456789' }, { type: 'local', src: 'film.mp4' }, { type: 'youtube', src: 'junk' },
    ])).toEqual(['https://player.vimeo.com', 'https://www.youtube-nocookie.com']);
    expect(playerSources([])).toEqual([]);
  });

  it('Facebook sends a phone on to another name of its own (m.facebook.com): that platform brings all its names', () => {
    expect(playerSources([{ type: 'embed', src: '<iframe src="https://www.facebook.com/plugins/video.php?href=x"></iframe>' }]))
      .toEqual(['https://*.facebook.com', 'https://www.facebook.com']);
  });
});

describe('an unlisted Vimeo film keeps its code', () => {
  const vimeo = (src: string, autoplay = false) => embedSrc({ type: 'vimeo', src }, { autoplay });
  const PLAYER = 'https://player.vimeo.com/video/123456789?h=abcdef1234&autoplay=0';

  it("from the share link, with or without Vimeo's own ending", () => {
    expect(vimeo('https://vimeo.com/123456789/abcdef1234')).toBe(PLAYER);
    expect(vimeo('https://vimeo.com/123456789/abcdef1234?share=copy')).toBe(PLAYER);
    expect(vimeo('https://vimeo.com/123456789/abcdef1234/')).toBe(PLAYER);
  });

  it('from the pasted embed code, its ampersands written as &amp; or not, and from the bare player address', () => {
    expect(
      vimeo(
        '<iframe src="https://player.vimeo.com/video/123456789?h=abcdef1234&amp;badge=0&amp;autopause=0&amp;player_id=0&amp;app_id=58479" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" title="Film"></iframe>',
      ),
    ).toBe(PLAYER);
    expect(vimeo('https://player.vimeo.com/video/123456789?h=abcdef1234')).toBe(PLAYER);
    expect(vimeo('https://player.vimeo.com/video/123456789?badge=0&amp;h=abcdef1234&amp;autopause=0')).toBe(PLAYER);
    expect(vimeo('https://player.vimeo.com/video/123456789?badge=0&h=abcdef1234')).toBe(PLAYER);
    expect(
      vimeo('<iframe src="https://player.vimeo.com/video/76979871?h=8272103f6e&badge=0" width="640" height="360" frameborder="0" allowfullscreen></iframe>', true),
    ).toBe('https://player.vimeo.com/video/76979871?h=8272103f6e&autoplay=1');
  });

  it('a public link stays as it was', () => {
    expect(vimeo('https://vimeo.com/76979871')).toBe('https://player.vimeo.com/video/76979871?autoplay=0');
    expect(vimeo('https://vimeo.com/video/76979871', true)).toBe('https://player.vimeo.com/video/76979871?autoplay=1');
    expect(vimeo('https://player.vimeo.com/video/76979871?badge=0&autopause=0')).toBe(
      'https://player.vimeo.com/video/76979871?autoplay=0',
    );
  });

  it('only a whole code of plain letters a to f and digits is taken: never a cut one, never markup', () => {
    for (const src of [
      'https://vimeo.com/123456789/abcdef1234xyz', // (a part of the path that is not a code)
      'https://vimeo.com/123456789/likes',
      'https://player.vimeo.com/video/123456789?h=abcdef1234xyz',
      'https://player.vimeo.com/video/123456789?h=',
      'https://player.vimeo.com/video/123456789?hh=abcdef1234',
      'https://player.vimeo.com/video/123456789?th=abcdef1234',
    ]) {
      expect(vimeo(src), src).toBe('https://player.vimeo.com/video/123456789?autoplay=0');
    }
    expect(vimeo('https://vimeo.com/123456789/abcdef1234"><script>alert(1)</script>')).toBe(PLAYER);
  });

  it("the owner's guide names the unlisted share link, and its example keeps its code", () => {
    const guide = readFileSync('HOW-TO-EDIT.md', 'utf8').replace(/\r\n/g, '\n').replace(/\s+/g, ' ');
    const said = /[Uu]nlisted Vimeo[^.]*`(vimeo\.com\/\d+\/[0-9a-f]+)`/.exec(guide);
    expect(said, 'the guide says how to link an unlisted Vimeo video').not.toBeNull();
    expect(vimeo(`https://${said![1]}`)).toMatch(/^https:\/\/player\.vimeo\.com\/video\/\d+\?h=[0-9a-f]+&autoplay=0$/);
  });
});
