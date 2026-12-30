/** CONTACT'S PATTERNS, DRAWN ONCE AHEAD. The first time a browser draws a kind of gradient it stops to make a program for
 *  it: on a first visit the radar's ticks, the meter's lines and the hazard stripe held the flight through the hole for
 *  some 200 ms (CONTACT's own visitor never sees it, for the loading screen is up). So the same kinds are drawn once
 *  early, too faint to be seen, and the browser keeps what it made. They must stand in the page, under its grain, as
 *  CONTACT's do: drawn anywhere else they made other programs, and the wait was the same (measured, 2026-12-30). */
const at = ['0 0 / 14px 1px', '0 0 / 1px 14px', '100% 0 / 14px 1px', '100% 0 / 1px 14px', '0 100% / 14px 1px', '0 100% / 1px 14px', '100% 100% / 14px 1px', '100% 100% / 1px 14px'];
const LIKE = [
  // (styles/contact.css: .c-radar::after, .c-meter::after, .c-eof::before)
  at.map((a) => `linear-gradient(#060606, #060606) ${a} no-repeat`).join(', '),
  'repeating-linear-gradient(to top, transparent 0 calc(12.5% - 2px), #060606 calc(12.5% - 2px) 12.5%)',
  'repeating-linear-gradient(45deg, rgba(6, 6, 6, 0.55) 0 8px, transparent 8px 18px)',
];

let done = false;

/** Best called as the page comes up, while its loading screen fades; a later call does nothing more. */
export function warmPatterns(): void {
  if (done) return;
  done = true;
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;left:0;top:0;width:440px;z-index:930;opacity:0.004;pointer-events:none';
  for (const background of LIKE) {
    const one = document.createElement('div');
    one.style.cssText = 'height:440px';
    one.style.background = background;
    box.append(one);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 1500);
}
