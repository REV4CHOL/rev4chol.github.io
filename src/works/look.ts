import { TextStyle } from 'pixi.js';

/** ONE STYLE PER LOOK. Pixi keeps the last thousand lines it has measured, each under the style OBJECT it was measured
 *  with: a pane that makes its own style has every line measured and kept again at every tab change (about 29 a change).
 *  Text that looks alike shares one style, for as long as the page lives. */
const FACE = 'Martian Mono';

/** A look never changes and never goes. So it takes no listeners (each text would hang one on it, and through it hold its
 *  pane, and the floor), and a text destroyed with its style leaves it whole for the next. */
class Look extends TextStyle {
  override on(): this { return this; }
  override destroy(): void { /* (shared: no pane's to destroy) */ }
}

const looks = new Map<string, TextStyle>();

/** The floor's small lettering. Until its typeface has come (the loading screen may open without it) nothing is shared: a
 *  line measured in the stand-in face would keep that face's width for the whole visit. */
export function micro(fontSize: number, fill: number | string, letterSpacing: number): TextStyle {
  const style = { fontFamily: FACE, fontSize, fill, letterSpacing };
  if (document.fonts?.check?.(`${fontSize}px "${FACE}"`) !== true) return new TextStyle(style);
  const key = `${fontSize}|${fill}|${letterSpacing}`;
  let look = looks.get(key);
  if (!look) looks.set(key, look = new Look(style));
  return look;
}
