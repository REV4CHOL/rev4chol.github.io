/** One picture out of a sheet of the overseer's, cut once for every floor of a visit (a name is on one sheet only). */
import { Rectangle, Texture } from 'pixi.js';

const cuts = new Map<string, Texture>();
export function cut(sheet: Texture, map: { pics: object }, name: string): Texture {
  let t = cuts.get(name);
  if (!t) {
    const [x, y, w, h] = (map.pics as Record<string, number[]>)[name];
    t = new Texture({ source: sheet.source, frame: new Rectangle(x, y, w, h) });
    cuts.set(name, t);
  }
  return t;
}
