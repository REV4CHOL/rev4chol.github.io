/** THE FLOOR'S KEYS (pages/works.ts): an arrow pans the floor a step and Enter opens the pane under the pointer.
 *  An arrow held with Alt, Ctrl or Cmd belongs to the browser (Alt+Left and Alt+Right are Back and Forward on Windows
 *  and Linux, Cmd+Left and Cmd+Right in Chrome on a Mac, and AltGr reads as Ctrl+Alt). The floor neither pans for it
 *  nor cancels it, because a key the page cancels never reaches the browser's own shortcut. Shift with an arrow pans
 *  as a bare arrow does, and Enter keeps every modifier, as before. */

/** One arrow's step, in screen px. */
export const FLOOR_STEP = 140;

/** A step to pan the floor by, 'enter' to open the pointed pane, or null for a key the floor leaves alone. */
export type FloorKey = { dx: number; dy: number } | 'enter' | null;

export function floorKey(e: { key: string; altKey: boolean; ctrlKey: boolean; metaKey: boolean }): FloorKey {
  if (e.key === 'Enter') return 'enter';
  if (e.altKey || e.ctrlKey || e.metaKey) return null;
  switch (e.key) {
    case 'ArrowLeft': return { dx: FLOOR_STEP, dy: 0 };
    case 'ArrowRight': return { dx: -FLOOR_STEP, dy: 0 };
    case 'ArrowUp': return { dx: 0, dy: FLOOR_STEP };
    case 'ArrowDown': return { dx: 0, dy: -FLOOR_STEP };
    default: return null;
  }
}
