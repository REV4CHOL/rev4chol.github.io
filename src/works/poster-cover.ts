/** NOTHING IS DRAWN UNDER A FILM THAT HIDES IT. A pane's film (its own loop, or its tile of the wall) is opaque and just as
 *  large as the poster it lies on, so the poster under it is drawing nobody sees. Pure: when that is so.
 *
 *  The poster goes with the film's NEXT frame, never sooner: until a frame of it is on the card the film may be an empty
 *  picture, and the poster is what shows through it. It is back in the same call the moment the film no longer lies there,
 *  or the card has let the film's picture go. A browser that cannot say when a frame is presented always draws it. */
export interface Film {
  /** the film's video */
  resource: Partial<Pick<HTMLVideoElement, 'requestVideoFrameCallback'>>;
  on(event: 'unload', fn: () => void): unknown;
  off(event: 'unload', fn: () => void): unknown;
}

export class PosterCover {
  private film: Film | null = null;

  constructor(private readonly draw: (on: boolean) => void) {}

  /** the film that hides the poster now; null when none does, or when it would show through (a dimmed floor) */
  under(film: Film | null): void {
    if (film === this.film) return;
    this.film?.off('unload', this.bare);
    this.film = film;
    film?.on('unload', this.bare);
    this.wait();
  }

  private readonly bare = (): void => this.wait();

  private wait(): void {
    const film = this.film;
    this.draw(true);
    film?.resource.requestVideoFrameCallback?.(() => { if (this.film === film) this.draw(false); });
  }
}
