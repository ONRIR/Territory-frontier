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
  // T-003 D-010: the page's drawing is one function call into the same export the tests call.
  // T-014's D-006: the page draws a state, so it calls the screen with one.
  // T-017: the page mounts the screen through `mountScreen`, and `mountScreen` is what draws through `demoScreen`,
  // so both halves of the chain are asserted rather than only the call the page no longer makes itself.
  assert.ok(committed.includes('mountScreen({ window, document, state: demoState(DEMO) })'),
    'the page does not mount the screen through mountScreen({ window, document, state: demoState(DEMO) })');
  assert.ok(committed.includes('function mountScreen('), 'the page does not inline the screen mount');
  assert.ok(committed.includes('function viewportOf('), 'the page does not inline the viewport reader');
  // T-017b: `mountScreen` holds the state it is showing and the selection it was mounted with, so the call names
  // them; the chain is the same one - the page draws through `mountScreen`, and `mountScreen` draws through
  // `demoScreen`, which is the export the tests call.
  assert.ok(readFileSync(join(root, 'src', 'ui', 'viewport.mjs'), 'utf8').includes('demoScreen({ state: current, viewport: last, selected })'),
    'mountScreen does not draw through demoScreen, so the page and the tests no longer share one drawing call');
  assert.ok(committed.includes('function demoState('), 'the page does not inline the demo state builder');
  assert.ok(committed.includes('function demoScreen('), 'the page does not inline the screen');
});
