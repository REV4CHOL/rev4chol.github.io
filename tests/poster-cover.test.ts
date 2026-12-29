import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { PosterCover, type Film } from '../src/works/poster-cover';

// NOTHING IS DRAWN UNDER SOMETHING THAT HIDES IT (the round of 2026-12-29): the poster under its own playing film was 7 to
// 10 % of the floor's drawing. It goes only under a film that has presented a frame since it came to lie there, and it is
// back in the same call the moment none does.

type Fn = () => void;
class FakeFilm implements Film {
  waiting: Fn[] = [];
  gone = new Set<Fn>();
  resource = { requestVideoFrameCallback: (f: Fn) => { this.waiting.push(f); return this.waiting.length; } } as Film['resource'];
  on(_: 'unload', f: Fn): void { this.gone.add(f); }
  off(_: 'unload', f: Fn): void { this.gone.delete(f); }
  /** the decoder puts a frame on the screen */
  present(): void { for (const f of this.waiting.splice(0)) f(); }
  /** the card lets the film's picture go */
  unload(): void { for (const f of [...this.gone]) f(); }
}

let drawn = true, told = 0;
let cover: PosterCover;
beforeEach(() => { drawn = true; told = 0; cover = new PosterCover((on) => { drawn = on; told++; }); });

describe('when a poster may stay undrawn', () => {
  it('under a film, from its next frame on: never before one', () => {
    const film = new FakeFilm();
    cover.under(film);
    expect(drawn).toBe(true);
    film.present();
    expect(drawn).toBe(false);
  });

  it('it is back in the very call that takes the film away', () => {
    const film = new FakeFilm();
    cover.under(film); film.present();
    cover.under(null);
    expect(drawn).toBe(true);
    film.present(); // (a frame that was on its way hides nothing)
    expect(drawn).toBe(true);
    expect(film.gone.size).toBe(0);
  });

  it('another film in its place hides it only from a frame of its own', () => {
    const own = new FakeFilm(), wall = new FakeFilm();
    cover.under(wall); wall.present();
    cover.under(own);
    expect(drawn).toBe(true);
    wall.present();
    expect(drawn).toBe(true);
    own.present();
    expect(drawn).toBe(false);
  });

  it('told of the same film again it does nothing, and asks for no second frame', () => {
    const film = new FakeFilm();
    cover.under(film); cover.under(film);
    expect(film.waiting).toHaveLength(1);
    film.present();
    const was = told;
    cover.under(film);
    expect([drawn, told]).toEqual([false, was]);
  });

  it("a film the card has let go of (the page left, a lost context) shows nothing: the poster stands until its next frame", () => {
    const film = new FakeFilm();
    cover.under(film); film.present();
    film.unload();
    expect(drawn).toBe(true);
    film.present();
    expect(drawn).toBe(false);
    film.unload(); film.present();
    expect(drawn).toBe(false);
  });

  it('in a browser that cannot say when a frame is on the screen it is always drawn', () => {
    const film = new FakeFilm();
    film.resource = {} as Film['resource'];
    cover.under(film);
    film.present();
    expect(drawn).toBe(true);
    cover.under(null);
    expect(drawn).toBe(true);
  });
});

describe('where the floor says so (pins)', () => {
  const world = readFileSync('src/works/world.ts', 'utf8').replace(/\r\n/g, '\n');
  const tile = readFileSync('src/works/tile.ts', 'utf8').replace(/\r\n/g, '\n');

  it("every dim of the films' layer is told first: its light is multiplied into each poster and the film over it", () => {
    for (const dim of ['gsap.to(this.tilesLayer, { alpha: 0.62, duration: 0.35 });', 'gsap.to(this.tilesLayer, { alpha: 0, duration: 0.3 });']) {
      const at = world.indexOf(dim);
      expect(at).toBeGreaterThan(0);
      expect(world.slice(at - 260, at)).toContain('this.cover(false);');
    }
    expect(world.match(/gsap\.to\(this\.tilesLayer/g)).toHaveLength(4); // (the two dims, the light back up, the landing)
  });

  it('and it is over only when the light is back at 1, with no film awake or opening', () => {
    expect(world).toContain('gsap.to(this.tilesLayer, { alpha: 1, duration: 0.3, onComplete: () => this.cover(true) });');
    expect(world).toMatch(/private cover\(on: boolean\): void \{[^\n]*!this\.hoveredSlug && !this\.entering && !this\.exiting/);
  });

  it('the pane keeps the films in one place: nothing else shows or hides its film or its poster', () => {
    expect(tile.match(/videoSprite\.visible = /g)).toHaveLength(1);
    expect(tile.match(/posterSprite\.visible = /g)).toHaveLength(1);
  });
});
