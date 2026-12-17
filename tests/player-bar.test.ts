import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { barView, captionCommand, fitSaid, fullWords, handshake, HANDSHAKE_MS, knownTrack, levelLabel, loadedBand, lockFor, mountBig, phaseOf, seekTo, STALE_MS, staleAfterSeek, stillStale, timeText, volumeCommands, volumeKey } from '../src/project/player-bar';
import { GREETING_MS, GREETINGS, mergeInfo, NO_INFO, ytInfo } from '../src/project/parts';
import { embedSrc } from '../src/lib/embeds';

// The owner, 2026-11-24, shown the choice as a picture, chose "2160p + site's own controls": the same 2160p-size player,
// YouTube's shrunken controls hidden, and the site's own play, seek, sound and fullscreen bar at normal size.

describe("the player's level, in the site's words", () => {
  it('names each level YouTube reports by its height', () => {
    expect(levelLabel('hd2160')).toBe('2160P');
    expect(levelLabel('hd1440')).toBe('1440P');
    expect(levelLabel('hd1080')).toBe('1080P');
    expect(levelLabel('hd720')).toBe('720P');
    expect(levelLabel('large')).toBe('480P');
    expect(levelLabel('medium')).toBe('360P');
    expect(levelLabel('small')).toBe('240P');
    expect(levelLabel('tiny')).toBe('144P');
  });

  it('says nothing until it is known', () => {
    for (const q of ['unknown', 'auto', '', null, undefined]) expect(levelLabel(q)).toBeNull();
  });
});

describe('time, as the bar writes it', () => {
  it('minutes and seconds, hours when a film runs that long', () => {
    expect(timeText(0)).toBe('0:00');
    expect(timeText(7.9)).toBe('0:07');
    expect(timeText(260)).toBe('4:20');
    expect(timeText(3723)).toBe('1:02:03');
  });

  it('nothing sensible in, zero out', () => {
    expect(timeText(NaN)).toBe('0:00');
    expect(timeText(-3)).toBe('0:00');
  });
});

describe("reading the player's messages", () => {
  it('reads time, duration, sound, volume, level and state from an info delivery', () => {
    expect(ytInfo('{"event":"infoDelivery","info":{"currentTime":7.02,"duration":260,"muted":false,"volume":100,"playerState":1,"playbackQuality":"hd2160"}}'))
      .toEqual({ time: 7.02, duration: 260, muted: false, volume: 100, state: 1, level: 'hd2160' });
  });

  it('a delivery carries only what changed', () => {
    expect(ytInfo({ event: 'infoDelivery', info: { currentTime: 9.5 } })).toEqual({ time: 9.5 });
    expect(ytInfo({ event: 'infoDelivery', info: { muted: true, volume: 40 } })).toEqual({ muted: true, volume: 40 });
  });

  it('the first delivery, a state change and a level change say the same things', () => {
    expect(ytInfo({ event: 'initialDelivery', info: { playerState: 5, currentTime: 0, duration: 260, muted: false, volume: 100, playbackQuality: 'unknown' } }))
      .toEqual({ state: 5, time: 0, duration: 260, muted: false, volume: 100, level: 'unknown' });
    expect(ytInfo({ event: 'onStateChange', info: 2 })).toEqual({ state: 2 });
    expect(ytInfo({ event: 'onPlaybackQualityChange', info: 'hd1440' })).toEqual({ level: 'hd1440' });
  });

  it('anything else is no news', () => {
    expect(ytInfo('{"event":"onReady","info":null}')).toBeNull();
    expect(ytInfo('not json')).toBeNull();
    expect(ytInfo(null)).toBeNull();
  });

  it('a part has started once it plays or buffers towards playing, and stays started', () => {
    let s = mergeInfo(NO_INFO, { state: 5, duration: 260 });
    expect(s.started).toBe(false);
    s = mergeInfo(s, { state: 3 });
    expect(s.started).toBe(true);
    s = mergeInfo(s, { state: 2 });
    expect(s.started).toBe(true);
    expect(s.duration).toBe(260);
  });
});

// The owner, 2026-11-24, ticked "Captions always off: Turn YouTube's captions off on every film, so no caption box ever
// appears over the picture" and "A captions switch: A CC button in the bar, so a visitor can turn captions on or off
// where a film has them". The player says what captions it has when its captions module loads (measured: an
// `apiInfoDelivery` about 0.65 s after the start, `captions.track` the auto-generated English track on GALAXY part 1,
// `{}` on XIÊU LÒNG; `tracklist` was empty on both).
describe("the player's captions", () => {
  const api = (captions: unknown) => ({ event: 'apiInfoDelivery', info: { namespaces: ['captions'], captions } });

  it('a captions delivery names the track the player offers', () => {
    expect(ytInfo(api({ track: { languageCode: 'en', kind: 'asr' }, tracklist: [] }))).toEqual({ captions: 'en' });
    expect(ytInfo(api({ track: {}, tracklist: [{ languageCode: 'vi' }] }))).toEqual({ captions: 'vi' });
  });

  it('a captions delivery with no track says so: the module loaded, nothing to show', () => {
    expect(ytInfo(api({ track: {}, tracklist: [] }))).toEqual({ captions: null });
  });

  it('another namespace is no news', () => {
    expect(ytInfo({ event: 'apiInfoDelivery', info: { namespaces: ['other'] } })).toBeNull();
  });

  it('each load of the module is counted, and a track once offered stays known (the off the page sends empties it)', () => {
    let s = mergeInfo(NO_INFO, { captions: 'en' });
    expect(s.captions).toBe('en');
    expect(s.captionLoads).toBe(1);
    s = mergeInfo(s, { captions: null });
    expect(s.captions).toBe('en');
    expect(s.captionLoads).toBe(2);
    s = mergeInfo(s, { time: 3 });
    expect(s.captionLoads).toBe(2);
  });
});

describe('the big frame asks for no controls of its own', () => {
  const film = { type: 'youtube' as const, src: 'https://www.youtube.com/embed/wZNPHtoPZzk' };
  it('controls=0 only when asked', () => {
    expect(embedSrc(film, { autoplay: false, origin: 'https://x.test', controls: false })).toBe(
      'https://www.youtube-nocookie.com/embed/wZNPHtoPZzk?autoplay=0&rel=0&controls=0&enablejsapi=1&origin=https%3A%2F%2Fx.test',
    );
    expect(embedSrc(film, { autoplay: false, origin: 'https://x.test' })).not.toContain('controls');
  });
  it('another platform takes no such parameter', () => {
    expect(embedSrc({ type: 'vimeo', src: 'https://vimeo.com/76979871' }, { autoplay: false, controls: false })).toBe('https://player.vimeo.com/video/76979871?autoplay=0');
  });
});

describe("the bar's states", () => {
  const at = (o: Partial<typeof NO_INFO>) => mergeInfo(NO_INFO, o);

  it('waiting until the player has answered: nothing of the bar is trusted yet', () => {
    expect(phaseOf(false, at({ state: 1 }))).toBe('waiting');
    expect(barView(false, NO_INFO).mark).toBe(false);
  });

  it('resting: the play mark stands as a picture, no catcher, no time (the site shows no running time before a film plays)', () => {
    const v = barView(true, at({ state: 5, duration: 260 }));
    expect(v.phase).toBe('resting');
    expect(v.mark).toBe(true);
    expect(v.catcher).toBe(false);
    expect(v.time).toBeNull();
    expect(v.seekable).toBe(false);
    expect(v.play.aria).toBe('Play');
  });

  it('playing: the catcher covers the picture, the time shows, the button pauses', () => {
    const v = barView(true, at({ state: 1, time: 7, duration: 260, level: 'hd2160' }));
    expect(v.phase).toBe('playing');
    expect(v.mark).toBe(false);
    expect(v.catcher).toBe(true);
    expect(v.time).toEqual({ elapsed: '0:07', total: '4:20' });
    expect(v.progress).toBeCloseTo(7 / 260, 6);
    expect(v.seekable).toBe(true);
    expect(v.play.aria).toBe('Pause');
    expect(v.level).toBe('2160P');
  });

  it('paused: nothing is drawn over the picture (a colorist\'s paused frame stays clean)', () => {
    const v = barView(true, mergeInfo(at({ state: 1, time: 30, duration: 260 }), { state: 2 }));
    expect(v.phase).toBe('paused');
    expect(v.mark).toBe(false);
    expect(v.catcher).toBe(true);
    expect(v.play.aria).toBe('Play');
  });

  it('ended: a press plays it again from the start', () => {
    const v = barView(true, mergeInfo(at({ state: 1, duration: 260 }), { state: 0, time: 260 }));
    expect(v.phase).toBe('ended');
    expect(v.play.aria).toBe('Play again');
    expect(v.progress).toBe(1);
  });

  it('the sound button says the sound as it stands', () => {
    expect(barView(true, at({ state: 1, muted: false })).sound).toEqual({ label: 'SOUND ON', aria: 'Sound', pressed: true });
    expect(barView(true, at({ state: 1, muted: true })).sound).toEqual({ label: 'SOUND OFF', aria: 'Sound', pressed: false });
  });

  // A toggle keeps one name and says its state through aria-pressed (WAI-ARIA's button pattern): "Mute, pressed" read
  // to a screen reader while the sound was ON, and "Turn captions off, pressed" the same way. The pressed state also
  // dims the OFF words (project.css), so it stays. SOUND's name is its visible word, which speech input can say; CC's
  // name, Captions, does not hold the word CC (as the old names did not either).
  it('a toggle keeps one name in both states: its state is said by aria-pressed alone', () => {
    for (const s of [1, 2, 0]) {
      const on = barView(true, at({ state: s, muted: false })).sound, off = barView(true, at({ state: s, muted: true })).sound;
      expect(on.aria).toBe(off.aria);
      expect([on.pressed, off.pressed]).toEqual([true, false]);
    }
    const ccOn = barView(true, at({ state: 1 }), undefined, { track: 'en', cc: true }).cc!;
    const ccOff = barView(true, at({ state: 1 }), undefined, { track: 'en', cc: false }).cc!;
    expect(ccOn.aria).toBe(ccOff.aria);
    expect([ccOn.pressed, ccOff.pressed]).toEqual([true, false]);
    // the first paint says the same as the bar's repaint
    const bar = readFileSync('src/project/player-bar.ts', 'utf8');
    expect(bar).toContain('aria-label="Sound" aria-pressed="true"');
    expect(bar).toContain('aria-label="Captions" aria-pressed="false"');
  });

  it('the level readout is hidden until known', () => {
    expect(barView(true, at({ state: 1, level: 'unknown' })).level).toBeNull();
  });

  it('the CC switch stands only on a started film whose player offered a track, off unless the visitor turned it on', () => {
    expect(barView(true, at({ state: 1 })).cc).toBeNull();
    expect(barView(true, at({ state: 5, captions: 'en' }), undefined, { track: 'en' }).cc).toBeNull();
    expect(barView(true, at({ state: 1 }), undefined, { track: 'en' }).cc).toEqual({ label: 'CC OFF', aria: 'Captions', pressed: false });
    expect(barView(true, mergeInfo(at({ state: 1 }), { state: 2 }), undefined, { track: 'en', cc: true }).cc).toEqual({ label: 'CC ON', aria: 'Captions', pressed: true });
  });

  it('the volume slider draws the player\'s own volume, and nothing while muted', () => {
    expect(barView(true, at({ state: 1, volume: 40 })).volume).toEqual({ value: 40, text: '40%' });
    expect(barView(true, at({ state: 1, volume: 40, muted: true })).volume).toEqual({ value: 0, text: 'muted' });
    expect(barView(true, NO_INFO).volume).toEqual({ value: 100, text: '100%' });
  });
});

describe('the volume slider', () => {
  it('arrows step 5, Home and End go to the ends, inside 0..100', () => {
    expect(volumeKey('ArrowUp', 40)).toBe(45);
    expect(volumeKey('ArrowRight', 98)).toBe(100);
    expect(volumeKey('ArrowDown', 40)).toBe(35);
    expect(volumeKey('ArrowLeft', 3)).toBe(0);
    expect(volumeKey('Home', 40)).toBe(0);
    expect(volumeKey('End', 40)).toBe(100);
    expect(volumeKey('a', 40)).toBeNull();
  });

  it('above 0 it sets the volume and unmutes; at 0 it mutes and keeps the last level for SOUND ON', () => {
    expect(volumeCommands(60, false)).toEqual([['setVolume', [60]]]);
    expect(volumeCommands(60, true)).toEqual([['setVolume', [60]], ['unMute', []]]);
    expect(volumeCommands(0, false)).toEqual([['mute', []]]);
    expect(volumeCommands(0, true)).toEqual([]);
    expect(volumeCommands(33.6, false)).toEqual([['setVolume', [34]]]);
  });
});

describe('the CC switch, as commands', () => {
  it('on asks for the offered track, off for none', () => {
    expect(captionCommand(true, 'en')).toEqual(['setOption', ['captions', 'track', { languageCode: 'en' }]]);
    expect(captionCommand(false, 'en')).toEqual(['setOption', ['captions', 'track', {}]]);
    expect(captionCommand(true, null)).toEqual(['setOption', ['captions', 'track', {}]]);
  });

  // measured: the player may remember the page's off across loads (after the off, a reload offered `track: {}` on
  // GALAXY part 1 in the one run measured), so the page remembers, per film, the track its player once offered
  it('a track once offered is remembered for that film; a film never offering one has none', () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    expect(knownTrack(store, 'hfq64ykkQs4', 'en')).toBe('en');
    expect(knownTrack(store, 'hfq64ykkQs4', null)).toBe('en');
    expect(knownTrack(store, 'wZNPHtoPZzk', null)).toBeNull();
    expect(knownTrack(null, 'x', 'fr')).toBe('fr');
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(knownTrack(broken, 'x', 'fr')).toBe('fr');
    expect(knownTrack(broken, 'x', null)).toBeNull();
  });
});

// The owner, 2026-11-25: "Player: Should've a preload indicator like YouTube, so user can know and not try to skip the
// playhead past it and ended up lagging themselves". Measured (XIÊU LÒNG, headless, a real press): every infoDelivery
// carries `videoLoadedFraction`, the end of what is loaded around the playhead as a fraction of the film (0 at rest;
// 0.077 then 0.118 over the first 16 s; 0.748 just after a seek to 70 %; 0.158 after a seek back to 10 %); a delivery
// in the middle of a seek carried it as null, and once it fell while playing (0.077 to 0.066).
describe('the loaded part of the film', () => {
  const at = (o: Partial<typeof NO_INFO>) => mergeInfo(NO_INFO, o);

  it('read from the delivery as the player says it, kept inside 0..1', () => {
    expect(ytInfo({ event: 'infoDelivery', info: { videoLoadedFraction: 0.0769, currentTime: 1.4 } })).toEqual({ loaded: 0.0769, time: 1.4 });
    expect(ytInfo({ event: 'infoDelivery', info: { videoLoadedFraction: 1.02 } })).toEqual({ loaded: 1 });
    expect(ytInfo({ event: 'infoDelivery', info: { videoLoadedFraction: -0.1 } })).toEqual({ loaded: 0 });
  });

  it('a null in the middle of a seek is "not known", not the old value', () => {
    expect(ytInfo({ event: 'infoDelivery', info: { videoLoadedFraction: null } })).toEqual({ loaded: null });
    expect(mergeInfo(at({ state: 1, loaded: 0.118 }), { loaded: null }).loaded).toBeNull();
    expect(ytInfo({ event: 'infoDelivery', info: { videoLoadedFraction: 'x' } })).toBeNull();
    expect(NO_INFO.loaded).toBeNull();
  });

  it('follows what is said, down as well as up (a seek back, a level change)', () => {
    let s = at({ state: 1, duration: 260, loaded: 0.748 });
    s = mergeInfo(s, { loaded: 0.158 });
    expect(barView(true, s).loaded).toBeCloseTo(0.158, 6);
  });

  it('nothing before the film has started, nor while it is not known', () => {
    expect(barView(false, at({ state: 1, duration: 260, loaded: 0.5 })).loaded).toBeNull();
    expect(barView(true, at({ state: 5, duration: 260, loaded: 0.2 })).loaded).toBeNull();
    expect(barView(true, at({ state: 1, duration: 260 })).loaded).toBeNull();
    expect(barView(true, at({ state: 1, loaded: 0.3 })).loaded).toBeNull(); // (no duration: no track)
  });

  it('shown while playing, paused and ended', () => {
    expect(barView(true, at({ state: 1, duration: 260, time: 9, loaded: 0.098 })).loaded).toBeCloseTo(0.098, 6);
    expect(barView(true, mergeInfo(at({ state: 1, duration: 260, loaded: 0.3 }), { state: 2 })).loaded).toBeCloseTo(0.3, 6);
    expect(barView(true, mergeInfo(at({ state: 1, duration: 260, loaded: 1 }), { state: 0 })).loaded).toBe(1);
  });

  // a seek BACK (the track, the keys, AGAIN from the end) moves the playhead at once, but the old fraction stands until
  // the player's next word: it was the end of the run around the OLD playhead, so until the player says anew the band
  // is drawn no further than the playhead. A seek forward inside the run keeps it true (the run is one piece from the
  // old playhead to its end); past it, the band lies under the played part anyway.
  it('after a seek back, the old fraction is not drawn ahead of the playhead until the player says anew', () => {
    expect(loadedBand(0.748, 0.1, true)).toBeNull();
    expect(loadedBand(0.158, 0.1, false)).toEqual({ from: 0.1, to: 0.158 });
    expect(loadedBand(null, 0.5, false)).toBeNull();
  });

  // the fraction tells only where the run around the playhead ENDS, not where it starts (measured: 0.748 just after a
  // seek to 70 %, the stretch from 0.12 to 0.70 never loaded); so the band runs from where the film stands to that end.
  // Under the played part that looks the same as a band from 0; while a finger or the mouse holds the rail (the fill
  // drawn back to the held place) it claims nothing between the held place and the playhead.
  it('runs from the playhead to the loaded end, and is nothing where the end lies behind the playhead', () => {
    expect(loadedBand(0.77, 0.72, false)).toEqual({ from: 0.72, to: 0.77 });
    expect(loadedBand(0.3, 0.5, false)).toBeNull();
    expect(loadedBand(0.5, 0.5, false)).toBeNull();
    expect(loadedBand(1, 0, false)).toEqual({ from: 0, to: 1 });
  });

  it('drawn from --ls to --l', () => {
    const css = readFileSync('src/styles/project.css', 'utf8');
    const rule = /\.p-bar-load \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(rule).toContain('var(--ls');
  });

  it('a seek is stale only backward, until a new fraction is said or STALE_MS pass', () => {
    const s = staleAfterSeek(0.748, 182, 26, 1000);
    expect(s).toEqual({ was: 0.748, until: 1000 + STALE_MS });
    expect(staleAfterSeek(0.118, 15, 182, 1000)).toBeNull();
    expect(stillStale(s, 0.748, 1500)).toBe(true);
    expect(stillStale(s, 0.158, 1500)).toBe(false);
    expect(stillStale(s, null, 1500)).toBe(true);
    expect(stillStale(s, 0.748, 1000 + STALE_MS + 1)).toBe(false);
    expect(stillStale(null, 0.748, 1500)).toBe(false);
  });

  it('drawn on the seek rail under the played part, hidden until known, its own colour (not the film\'s accent)', () => {
    const bar = readFileSync('src/project/player-bar.ts', 'utf8');
    expect(bar).toContain('<span class="p-bar-rail"><span class="p-bar-load" hidden></span><span class="p-bar-fill">');
    const css = readFileSync('src/styles/project.css', 'utf8');
    const rule = /\.p-bar-load \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(rule).toContain('var(--l');
    expect(rule).not.toContain('--film-acc');
    expect(css).toMatch(/\.p-bar-load\[hidden\] \{ display: none; \}/);
  });
});

// The owner, 2026-11-25: "Player: FULL SCREEN should be FULLSCREEN". One word, in what the button shows and what it
// says to a screen reader; the markup and the bar's repaint take their words from one place.
describe('the fullscreen button, in one word', () => {
  it('reads FULLSCREEN out of fullscreen, EXIT in it, and its labels say the same word', () => {
    expect(fullWords(false)).toEqual({ aria: 'Fullscreen', icon: 'full', word: 'FULLSCREEN' });
    expect(fullWords(true)).toEqual({ aria: 'Exit fullscreen', icon: 'exit', word: 'EXIT' });
  });
  it('no "full screen" in two words is left in the bar', () => {
    const bar = readFileSync('src/project/player-bar.ts', 'utf8');
    // (in a string or the markup: the owner's own words are quoted in a comment)
    expect(bar).not.toMatch(/['`>][^'`<\n]*full screen[^'`<\n]*['`<]/i);
    expect(bar).not.toMatch(/aria-label="[^"]*full screen/i);
    expect(bar).toContain('fullWords(false)');
    expect(bar).toContain('fullWords(on)');
  });
});

describe('the seek track, by key', () => {
  it('arrows step 5 s, Home and End go to the ends, inside the film', () => {
    expect(seekTo('ArrowRight', 10, 260)).toBe(15);
    expect(seekTo('ArrowLeft', 3, 260)).toBe(0);
    expect(seekTo('ArrowRight', 258, 260)).toBe(260);
    expect(seekTo('Home', 100, 260)).toBe(0);
    expect(seekTo('End', 100, 260)).toBe(260);
    expect(seekTo('a', 100, 260)).toBeNull();
  });
});

// Safari and every browser that could not be tested: the site's bar is trusted only once the player has answered the
// page. A big frame whose player has not answered within 15 s of its load, counted only while the page is seen, is
// swapped for the plain frame with YouTube's own controls, and the bar goes. Never the other way round.
// (6 s of clock time until the owner's "YouTube player is appearing now wtf", 2026-11-24: a tab loaded in the
//  background, or a slow line, must not cost the film its player.)
describe('the handshake', () => {
  afterEach(() => vi.useRealTimers());

  it('a player that answers keeps the big frame', () => {
    vi.useFakeTimers();
    let answered = false;
    const fail = vi.fn();
    const h = handshake({ talks: () => answered, fail });
    h.loaded();
    vi.advanceTimersByTime(2000);
    answered = true;
    vi.advanceTimersByTime(10000);
    expect(fail).not.toHaveBeenCalled();
  });

  it('a player silent 15 s after its load falls back, once, and says how long it waited', () => {
    vi.useFakeTimers();
    const fail = vi.fn();
    const h = handshake({ talks: () => false, fail });
    expect(HANDSHAKE_MS).toBe(15000);
    h.loaded();
    vi.advanceTimersByTime(14700);
    expect(fail).not.toHaveBeenCalled();
    vi.advanceTimersByTime(600);
    expect(fail).toHaveBeenCalledTimes(1);
    expect(fail.mock.calls[0][0]).toBeGreaterThanOrEqual(15000);
    h.loaded(); // (the plain frame's own load)
    vi.advanceTimersByTime(20000);
    expect(fail).toHaveBeenCalledTimes(1);
  });

  it('time the page is not seen does not count (a tab loaded in the background)', () => {
    vi.useFakeTimers();
    let seen = false;
    const fail = vi.fn();
    const h = handshake({ talks: () => false, fail, visible: () => seen });
    h.loaded();
    vi.advanceTimersByTime(120000);
    expect(fail).not.toHaveBeenCalled();
    seen = true;
    vi.advanceTimersByTime(14000);
    expect(fail).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1500);
    expect(fail).toHaveBeenCalledTimes(1);
  });

  it('an answer ends the wait for good: a player that has spoken is never swapped', () => {
    vi.useFakeTimers();
    let answered = false;
    const fail = vi.fn();
    const h = handshake({ talks: () => answered, fail });
    h.loaded();
    vi.advanceTimersByTime(3000);
    answered = true;
    vi.advanceTimersByTime(1000);
    answered = false;
    vi.advanceTimersByTime(60000);
    expect(fail).not.toHaveBeenCalled();
  });

  it('the greeting outlasts the wait: a silent player is still spoken to when the wait ends', () => {
    expect(GREETINGS * GREETING_MS).toBeGreaterThanOrEqual(HANDSHAKE_MS * 2);
    const link = readFileSync('src/project/parts.ts', 'utf8');
    expect(link).toContain('document.hidden'); // (greetings sent to a page nobody sees are not counted)
  });

  it('the count starts afresh at each load, and a stopped handshake never fires', () => {
    vi.useFakeTimers();
    const fail = vi.fn();
    const h = handshake({ talks: () => false, fail });
    h.loaded();
    vi.advanceTimersByTime(10000);
    h.loaded();
    vi.advanceTimersByTime(10000);
    expect(fail).not.toHaveBeenCalled();
    h.stop();
    vi.advanceTimersByTime(10000);
    expect(fail).not.toHaveBeenCalled();
  });
});

describe('the page wires it', () => {
  const page = readFileSync('src/pages/project.ts', 'utf8');
  it('the big frame is decided once, at mount, from the film and the browser: never from the quality tier', () => {
    expect(page).toContain('plainReason({');
    expect(page).not.toContain('quality.tier()');
    expect(page).not.toMatch(/\blite\s*:/);
  });
  // (measured in the Claude browser pane, 2026-11-24: a film page loaded in a tab not yet laid out got YouTube's own
  //  player for the whole visit, because the big player gave up on a box without a size)
  it('a box without a size at mount still gets the site\'s player: mountBig never gives up', () => {
    const bar = readFileSync('src/project/player-bar.ts', 'utf8');
    const mount = bar.slice(bar.indexOf('export function mountBig('), bar.indexOf('export function armBar('));
    expect(mount).toContain('): BigFilm {');
    expect(mount).not.toContain('return null');
    expect(mount).not.toContain('.remove()');
  });
  it('every player leaves its record, and the readout shows it', () => {
    expect(page).toContain('recordPlayer(');
    expect(page).toContain('rvlPlayer');
    expect(readFileSync('src/shell/stats.ts', 'utf8')).toContain('playerLine(playerRecords())');
  });
  it("the plain frame's address is today's", () => {
    expect(page).toContain('embedSrc(film, { autoplay: false, origin: location.origin })');
    expect(page).toContain('controls: false');
  });
});

// The review's walkthroughs, 2026-11-25: on a PC, Tab from "ALL FILMS" went INTO the big frame and stayed there for
// seven presses with no visible ring (Shift+Tab too), and Space there started nothing; only then came the bar. Where the
// site's bar stands for the film, the frame is out of the Tab order (its insides with it: measured in a headless
// Chrome, forwards and backwards); a press inside it is untouched. Wherever no bar stands, the frame keeps its place.
describe("the keyboard's way to PLAY", () => {
  const bar = readFileSync('src/project/player-bar.ts', 'utf8');
  it('the big frame is out of the Tab order: the bar stands for it', () => {
    const mount = bar.slice(bar.indexOf('export function mountBig('), bar.indexOf('export function armBar('));
    expect(mount).toContain('frame.tabIndex = -1;');
  });
  it("the handshake's fallback gives the frame back to the keyboard (YouTube's own controls are then the only way)", () => {
    const fall = bar.slice(bar.indexOf('const fallBack = '));
    expect(fall).toContain("frame.removeAttribute('tabindex')");
  });
  it('a plain frame (a phone, a film that is not YouTube, a fallback) is never taken out of the Tab order', () => {
    const page = readFileSync('src/pages/project.ts', 'utf8');
    expect(page).not.toMatch(/tabIndex\s*=\s*-1|tabindex/);
  });
});

// The review's keyboard lens, 2026-12-09, calling the real mountBig: the clear catcher that takes the presses once a film
// has started (play or pause, a double press fullscreen; Space and Enter on it) is handed the focus at the start, when the
// hold's cover lifts and after a bar button pressed by pointer, yet it was a plain div with no role and no name, so a
// screen reader said nothing there, nor under a finger exploring the picture. It is named as SOUND and CC were, in plain
// words; it stays out of the Tab order and hidden at rest, and nothing of it is drawn.
describe("the film's catcher says what it is", () => {
  /** A stand-in element: enough of the DOM for mountBig in node. A box with no size yet (clientWidth 0) is left alone
   *  by the fit, so no window is needed. */
  class El {
    attrs = new Map<string, string>();
    kids: El[] = [];
    classes = new Set<string>();
    dataset: Record<string, string> = {};
    style = { setProperty: () => undefined } as unknown as CSSStyleDeclaration;
    tabIndex = 0;
    hidden = false;
    title = '';
    html = '';
    clientWidth = 0;
    clientHeight = 0;
    constructor(public tag: string) {}
    get className(): string { return [...this.classes].join(' '); }
    set className(v: string) { this.classes = new Set(v.split(/\s+/).filter(Boolean)); }
    get classList() { return { add: (c: string) => void this.classes.add(c) }; }
    setAttribute(k: string, v: string): void { this.attrs.set(k, String(v)); }
    getAttribute(k: string): string | null { return this.attrs.get(k) ?? null; }
    set innerHTML(v: string) { this.html = v; }
    append(...els: El[]): void { this.kids.push(...els); }
  }
  afterEach(() => vi.unstubAllGlobals());

  const mount = () => {
    vi.stubGlobal('document', { createElement: (t: string) => new El(t) });
    const frame = new El('iframe');
    frame.title = 'TEMPTATION';
    return mountBig(new El('section') as unknown as HTMLElement, frame as unknown as HTMLIFrameElement, { plainSrc: 'https://www.youtube-nocookie.com/embed/x', accent: '#c8ff00', ratio: 16 / 9 });
  };

  it('a button named "Play or pause"', () => {
    const film = mount();
    expect(film.catcher.getAttribute('role')).toBe('button');
    expect(film.catcher.getAttribute('aria-label')).toBe('Play or pause');
  });

  it('still the clear catcher it was: out of the Tab order, hidden until the film has started, no words drawn', () => {
    const film = mount();
    const c = film.catcher as unknown as El;
    expect(c.className).toBe('p-film-catch');
    expect(c.tabIndex).toBe(-1);
    expect(c.hidden).toBe(true);
    expect(c.html).toBe('');
    expect(c.kids).toEqual([]);
  });
});

// ANDROID (owner, 2026-11-25: "also why can't our custom Player go to Phone? Like the other platforms?"; told the reasons,
// they chose "Android only"). The site's bar over a frame at the box's own size (frame-size.ts, frameTarget).
describe("Android's player", () => {
  it('the record says what frame stands, in the same words on every platform', () => {
    expect(fitSaid({ width: 3840, height: 2159.9, scale: 0.3, rows: 2160, shown: 648 }, 1184, 666)).toBe('FRAME 3840 × 2160 AT 0.30');
    expect(fitSaid({ width: 731.2, height: 411.33, scale: 0.514, rows: 1080, shown: 555 }, 376, 212)).toBe('FRAME 731 × 411 AT 0.51');
    expect(fitSaid(null, 3840, 2160)).toBe('FRAME 3840 × 2160 AT ITS OWN SIZE');
  });

  it("the frame is fitted by the big frame's one rule, to its target's short side", () => {
    const bar = readFileSync('src/project/player-bar.ts', 'utf8');
    expect(bar).toMatch(/const f = bigFrame\(\{ width: w, height: h \}, window\.devicePixelRatio \|\| 1, posterZoom\(\), ratio, targetPx\(target\)\);/);
  });

  it('the page gives each big film its target, decided once at mount from the browser', () => {
    const page = readFileSync('src/pages/project.ts', 'utf8');
    expect(page).toContain('target: frameTarget(navigator.userAgent)');
  });

  // a design call (the coordinating session's, 2026-11-25): in fullscreen on Android the device is asked to turn to the
  // film's own shape; a refusal is swallowed. Only where the frame's target is Android: an iPad is a touch screen too,
  // and the ask was never run on Safari (iPhone, iPad and PC stay as they were)
  it("fullscreen on Android asks for the film's own orientation; never on another screen, a touch screen or not", () => {
    expect(lockFor(16 / 9, 'android')).toBe('landscape');
    expect(lockFor(3 / 2, 'android')).toBe('landscape');
    expect(lockFor(2.39, 'android')).toBe('landscape');
    expect(lockFor(9 / 16, 'android')).toBe('portrait');
    expect(lockFor(4 / 5, 'android')).toBe('portrait'); // (a 4:5 film, owner 2026-12-17: upright like 9:16)
    expect(lockFor(4 / 5, 'big')).toBeNull();
    expect(lockFor(1, 'android')).toBe('landscape');
    expect(lockFor(16 / 9, 'big')).toBeNull();
    expect(lockFor(9 / 16, 'big')).toBeNull();
  });

  it('the ask follows the film\'s own target, never the pointer', () => {
    const bar = readFileSync('src/project/player-bar.ts', 'utf8');
    expect(bar).toContain('lockFor(film.ratio, film.target)');
    expect(bar.slice(bar.indexOf('const turnFor = '), bar.indexOf('const onFs = '))).not.toContain('pointer: coarse');
  });

  it("the narrow bar's own rules stand only under the Android frame's class: a PC's and an iPad's bar are untouched", () => {
    const bar = readFileSync('src/project/player-bar.ts', 'utf8');
    expect(bar).toContain("if (target === 'android') root.classList.add('p-film--android');");
    const css = readFileSync('src/styles/project.css', 'utf8');
    const block = css.slice(css.indexOf('/* ANDROID'), css.indexOf('/* FULLSCREEN'));
    expect(block.length).toBeGreaterThan(0);
    const selectors = block.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+(?=\{)/g) ?? [];
    for (const sel of selectors.map((x) => x.trim()).filter((x) => !x.startsWith('@'))) {
      for (const one of sel.split(',')) expect(one.trim().startsWith('.p-film--android')).toBe(true);
    }
  });
});
