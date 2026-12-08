import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

// A PHONE'S WORK PAGE LOADED PIXI THOUGH A PHONE NEVER BUILDS THE FLOOR. The page imported the floor (works/world.ts)
// statically, so the built works.html preloaded Pixi's chunk (about 106 KB gzipped) and the browser had to fetch and
// evaluate it before the page's entry ran: on a cold phone, before the loading screen could show. The floor is now a
// dynamic import, asked for in the boot's poster task (not on a phone) and when the floor is built. These walk the
// page's static imports, as the bundler follows them into the entry's chunk, and find no Pixi. (The real gate is the
// build's: works.html carries no modulepreload of Pixi's chunk.)

/** The modules a file imports for their values, as written: every import and re-export but `import type` and
 *  `export type` (a type-only import is erased and loads nothing; any other is kept as loading its module, the
 *  careful reading). Dynamic imports are not followed: they load when they run. */
function staticImports(file: string): string[] {
  const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
  const out: string[] = [];
  for (const s of src.statements) {
    if (ts.isImportDeclaration(s) && !s.importClause?.isTypeOnly && ts.isStringLiteral(s.moduleSpecifier)) out.push(s.moduleSpecifier.text);
    if (ts.isExportDeclaration(s) && !s.isTypeOnly && s.moduleSpecifier && ts.isStringLiteral(s.moduleSpecifier)) out.push(s.moduleSpecifier.text);
  }
  return out;
}

/** Everything a module brings in statically: the source files of the site, and the packages by name. */
function graph(entry: string): { files: Set<string>; packages: Set<string> } {
  const files = new Set<string>(), packages = new Set<string>();
  const walk = (file: string) => {
    if (files.has(file)) return;
    files.add(file);
    for (const spec of staticImports(file)) {
      if (!spec.startsWith('.')) { packages.add(spec); continue; }
      const base = resolve(dirname(file), spec.split('?')[0]);
      const found = [`${base}.ts`, resolve(base, 'index.ts'), base].find((p) => p.endsWith('.ts') && existsSync(p));
      if (found) walk(found); // (a stylesheet, a JSON file or a picture brings in no code of its own)
    }
  };
  walk(resolve(entry));
  return { files, packages };
}

const pixi = (pkgs: Set<string>) => [...pkgs].filter((p) => p === 'pixi.js' || p.startsWith('pixi.js/') || p.startsWith('pixi-filters') || p.startsWith('@pixi/'));
const rel = (files: Set<string>) => [...files].map((f) => f.replace(/\\/g, '/').replace(/^.*?\/src\//, 'src/'));

describe("WORK's page brings in no Pixi until a floor is built", () => {
  it("the floor itself does (the walk sees Pixi where it is): so the page's walk below finds what is there", () => {
    const floor = graph('src/works/world.ts');
    expect(pixi(floor.packages)).toContain('pixi.js');
  });

  it("the page's static imports reach neither the floor nor Pixi", () => {
    const page = graph('src/pages/works.ts');
    expect(rel(page.files)).not.toContain('src/works/world.ts');
    expect(rel(page.files)).not.toContain('src/works/tile.ts');
    expect(pixi(page.packages)).toEqual([]);
  });

  it('the page names the floor by its type alone, and loads it with a dynamic import', () => {
    const page = readFileSync('src/pages/works.ts', 'utf8');
    expect(page).toContain("import type { WorksWorld } from '../works/world';");
    expect(page).toContain("import('../works/world')");
    expect(page).not.toMatch(/^import \{[^}]*\bWorksWorld\b[^}]*\} from '\.\.\/works\/world';/m);
  });

  it("the floor's module, a chunk of its own now, still imports Pixi without eval first (the site's CSP allows none)", () => {
    const first = staticImports('src/works/world.ts')[0];
    expect(first).toBe('pixi.js/unsafe-eval');
  });
});
