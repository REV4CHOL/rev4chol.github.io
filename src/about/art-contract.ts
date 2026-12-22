// What ABOUT's page and its pictures promise each other (the orrery in the hero, the scope beside the file, the
// courier on the finale's rule). The page owns the hosts: their markup, size, place and z-order, each one
// `aria-hidden` and deaf to the pointer. The art module (`./art.ts`, loaded lazily after the page's content is up)
// owns everything drawn inside them and nothing outside.

/** The hosts' ids, written by `about.html`. */
export const ABOUT_ART_HOSTS = {
  /** fills the hero, under its content: the orbits and the cast */
  orrery: 'a-orrery',
  /** the scope's screen (the canvas goes in here; the page gives it its shape) */
  scopeScreen: 'a-scope-screen',
  /** the word in the scope's header that names the mode in view (`WFM`, `RGB PARADE`, `VECTOR`) */
  scopeMode: 'a-scope-mode',
  /** a low box on the finale's top rule: the courier's lane */
  courier: 'a-courier',
} as const;

/** An element of the hero that carries this attribute is kept clear: the orrery draws nothing inside its box.
 *  The page marks every worded element of the hero with it. The portrait's figure (`#a-portrait`) is always kept
 *  clear and is the orbits' centre. */
export const ART_KEEP = 'data-art-keep';

export interface AboutArt {
  /** The page's layout changed in a way no resize announces (the entrance ended, the faces loaded): measure again. */
  resync(): void;
  destroy(): void;
}

export interface AboutArtModule {
  /** Mounts every picture whose host is in the page. Null when there is nothing to mount. Never throws. */
  mountAboutArt(): AboutArt | null;
}
