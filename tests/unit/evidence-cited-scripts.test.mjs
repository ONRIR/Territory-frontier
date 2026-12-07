/**
 * Every command a document tells a reader to run has to run from the repository alone.
 *
 * A-057's defect: `docs/design/decisions.md` and the statement cite
 * `node agents/muse/evidence/t017a-border-corners.mjs`, and that script imported `./t017a-irregular-geometry.mjs`,
 * which was never committed. The command the record rests on died with ERR_MODULE_NOT_FOUND before it measured
 * anything - the numbers were right and the measurement could not be repeated, which is the same defect as the A4
 * output that was a round-1 run.
 *
 * This test reads every `node <path>.mjs` a document under docs/ or agents/ cites, and checks two things: the script
 * is in the repository, and every relative import it makes resolves to a file that is in the repository too. It does
 * not run them - several need a browser, and the question here is whether the record is repeatable at all, not
 * whether the machine happens to have Chrome.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

function markdownUnder(dir) {
  const out = [];
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...markdownUnder(path));
    else if (entry.name.endsWith('.md')) out.push(path);
  }
  return out;
}

/** Every `node <relative path>.mjs` a document cites, with the documents that cite it. */
function citedScripts() {
  const cited = new Map();
  for (const doc of [...markdownUnder('docs'), ...markdownUnder('agents')]) {
    const text = readFileSync(join(ROOT, doc), 'utf8');
    for (const match of text.matchAll(/node\s+([\w./-]+\.mjs)/g)) {
      const script = match[1];
      if (!cited.has(script)) cited.set(script, []);
      cited.get(script).push(doc);
    }
  }
  return cited;
}

/** The relative imports of a module: static `from '...'` and side-effect `import '...'`. */
function relativeImports(file) {
  const text = readFileSync(join(ROOT, file), 'utf8');
  const specifiers = [];
  for (const match of text.matchAll(/\bfrom\s+['"](\.[^'"]+)['"]/g)) specifiers.push(match[1]);
  for (const match of text.matchAll(/\bimport\s+['"](\.[^'"]+)['"]/g)) specifiers.push(match[1]);
  return specifiers;
}

test('every script a document cites is in the repository', () => {
  const cited = citedScripts();
  assert.ok(cited.size > 0, 'no document cites a script, so this test would prove nothing');
  for (const [script, docs] of cited) {
    assert.ok(existsSync(join(ROOT, script)), `${script} is cited by ${docs.join(', ')} but is not in the repository`);
  }
});

test('every relative import of a cited script resolves inside the repository', () => {
  for (const [script] of citedScripts()) {
    if (!existsSync(join(ROOT, script))) continue; // the previous test owns that failure
    for (const specifier of relativeImports(script)) {
      const target = resolve(dirname(join(ROOT, script)), specifier);
      assert.ok(target.startsWith(ROOT), `${script} imports ${specifier}, which leaves the repository`);
      assert.ok(existsSync(target), `${script} imports ${specifier}, which is not in the repository (${relative(ROOT, target)})`);
    }
  }
});
