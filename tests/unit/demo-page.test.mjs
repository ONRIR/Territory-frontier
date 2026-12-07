/**
 * A11: the committed page is the built page, and it needs nothing from the network.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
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

  // The page is also run, not only read: its script is executed in a bare context with a stub
  // document, which is what proves the runtime guarantee and not only the byte comparison.
  const script = committed.slice(
    committed.indexOf('<script type="module">') + '<script type="module">'.length,
    committed.lastIndexOf('</script>'),
  );
  const sandbox = {
    document: {
      getElementById: () => ({ set innerHTML(value) { sandbox.__drawn = value; } }),
    },
  };
  runInNewContext(script, sandbox);
  const drawn = sandbox.__drawn;
  assert.equal(typeof drawn, 'string', 'running the page script drew nothing');
  assert.ok(drawn.startsWith('<svg '), 'the page script drew something that is not an svg element');
  const polygons = (drawn.match(/<polygon /g) || []).length;
  assert.equal(polygons, 24 * 18, `the page drew ${polygons} tiles, not 432`);
  for (const match of drawn.matchAll(/points="([^"]+)"/g)) {
    for (const pair of match[1].split(' ')) {
      const [x, y] = pair.split(',').map(Number);
      assert.ok(x >= 0 && x <= 844 && y >= 0 && y <= 390, `the page drew a point at ${x},${y}, outside its viewport`);
    }
  }
  assert.ok(/data-owner="p1"/.test(drawn) && /data-owner="p2"/.test(drawn), 'the page drew no owned tile');
});
