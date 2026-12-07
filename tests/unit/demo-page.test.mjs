/**
 * A11: the committed page is the built page, and it needs nothing from the network.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPage, PAGE_MODULES } from '../../demo/build.mjs';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const pagePath = join(root, 'demo', 'index.html');

test('the committed demo page is the built page and needs nothing from the network', () => {
  assert.ok(existsSync(pagePath), 'demo/index.html is missing; run node demo/build.mjs');
  const committed = readFileSync(pagePath, 'utf8');
  const built = buildPage({ root });

  assert.equal(committed, built, 'demo/index.html differs from what demo/build.mjs produces; run node demo/build.mjs');

  for (const needle of ['import', 'fetch(', 'src=', 'href=']) {
    assert.ok(!committed.includes(needle), `demo/index.html contains ${needle}`);
  }
  assert.ok(committed.includes('<script type="module">'), 'the page has no inline module script');
  assert.equal((committed.match(/<script/g) || []).length, 1, 'the page has more than one script element');

  for (const name of PAGE_MODULES) {
    assert.ok(existsSync(join(root, 'src', name)), `PAGE_MODULES names src/${name}, which does not exist`);
    const source = readFileSync(join(root, 'src', name), 'utf8');
    assert.ok(committed.includes(`/* ---- src/${name} ---- */`), `the page does not inline src/${name}`);
    assert.ok(source.length > 0);
  }
  assert.ok(committed.includes('generateMap({ width: 24, height: 18, seed: 7 })'), 'the page does not build the demo map');
  assert.ok(committed.includes('toSvg(scene)'), 'the page does not draw the scene');
});
