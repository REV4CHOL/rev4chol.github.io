// What CONTACT's page and its pictures promise each other (the radar beside the address, the courier on the hazard
// stripe). The page owns the hosts: their markup, size, place and z-order, each one `aria-hidden` and deaf to the
// pointer. The art module (`./art.ts`, loaded lazily after the page's content is up) owns everything drawn inside
// them and nothing outside.

/** The hosts' ids, written by `contact.html`. */
export const CONTACT_ART_HOSTS = {
  /** the radar's square screen (the canvas goes in here; the page gives it its size) */
  radarScreen: 'c-radar-screen',
  /** lies exactly over the screen: the art module puts one small label per blip in here */
  radarLabels: 'c-radar-labels',
  /** a low box directly above the hazard stripe: the courier's lane */
  courier: 'c-courier',
} as const;

/** The address's own blip. */
export const FREQ_KEY = 'freq';

/** One blip: the address (`FREQ_KEY`, label `FREQ`) or an AUX channel (its key and label from `site.json`). */
export interface ContactChannel {
  key: string;
  label: string;
}

export interface ContactArt {
  /** The blip to hold lit while its link is pointed at or focused; null for none. */
  hot(key: string | null): void;
  /** The address was copied: one ring out from the address's blip. */
  ping(): void;
  /** The address was copied: the courier runs the stripe once. */
  dash(): void;
  /** The page's layout changed in a way no resize announces: measure again. */
  resync(): void;
  destroy(): void;
}

export interface ContactArtModule {
  /** Mounts every picture whose host is in the page. Null when there is nothing to mount. Never throws. */
  mountContactArt(channels: ContactChannel[]): ContactArt | null;
}
