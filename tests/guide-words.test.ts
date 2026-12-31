import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// THE OWNER'S GUIDE SAYS WHAT THE PAGES SAY (review, 2026-12-09). HOW-TO-EDIT.md described six things the pages no
// longer show: a HUE chip, CODE and SIG and barcodes, `◂ RETURN TO FLOOR`, `(NEXT FILM) ▸`, an `MTN` button, and a
// stills wall that stopped at the first gap in the numbers. The owner reads the guide against the page, so each name it
// quotes is checked here against the code that draws it.
const read = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const guide = read('HOW-TO-EDIT.md');
const flat = guide.replace(/\s+/g, ' ');
const page = read('src/pages/project.ts');

describe("the owner's guide quotes the film page as it stands", () => {
  it('no word of what the pages no longer show', () => {
    for (const gone of [/HUE chip/, /CODE, SIG/, /barcodes/, /RETURN TO FLOOR/, /\(NEXT FILM\)/, /`MTN`/]) {
      expect(flat, String(gone)).not.toMatch(gone);
    }
  });

  it("the foot's two links, by the words the page writes", () => {
    expect(flat).toContain('`◂ BACK TO ALL FILMS` on the left');
    expect(page).toContain('>◂ BACK TO ALL FILMS</a>');
    expect(flat).toContain('`NEXT FILM ▸` and the next film\'s name on the right');
    expect(page).toContain('>NEXT FILM ▸ ${lockupHtml(next.title');
  });

  it("the small codes it names are the page's own: the film's place and each still's", () => {
    expect(flat).toContain('`P·03/20`');
    expect(page).toContain('const stamp = `P·${pad2(idx + 1)}/${pad2(all.length)}`;');
    expect(flat).toContain('`STL·`');
    expect(page).toContain('`STL·${stillCode(0, i + 1)}`');
  });

  it('the stills wall: gaps in the numbers are fine, every picture in the folder shows in number order', () => {
    expect(flat).not.toMatch(/without gaps|discovery stops at the first missing number/);
    expect(flat).toMatch(/[Gg]aps in the numbers are fine/);
    // (the build's listing of each stills folder: every picture, sorted by its number, nothing dropped at a gap)
    expect(read('vite.config.ts')).toContain(".sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));");
  });
});

describe("the owner's guide quotes the rest of the site as it stands", () => {
  it("the phone strip's pane: its title, the gold DIRECTED BY line when there is one, and its role", () => {
    expect(flat).not.toMatch(/only its \*\*title and its `role`\*\*/);
    expect(flat).toMatch(/\*\*title\*\*, the gold \*\*DIRECTED BY\*\* line when the film has one, and its \*\*`role`\*\*/);
    expect(read('src/works/reel-view.ts')).toContain("prepend(fillCrossed(el('span', 'rl-dir'), dir)");
  });

  // (owner, 2026-12-31: "remove the motion on-off button entirely from our website", "along with the motion on-off function too")
  it('no motion switch, in the guide or on the site', () => {
    expect(flat).toContain('There is no switch for it');
    expect(flat).not.toMatch(/MOTION O(N|FF)/);
  });
});
