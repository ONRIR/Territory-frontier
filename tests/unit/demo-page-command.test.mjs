/**
 * The page a phone opens, pressed once (2026-12-19).
 *
 * The owner reported that the demo page threw on every command. It did: `demo/index.html` inlined the engine but not
 * `src/core/attrition.mjs`, and `step()` asks `attritionFor` on every step, so the first press in the page threw
 * `ReferenceError` - and the gate was green, because nothing in it took a step inside the built page. The page test
 * compared the committed bytes with the built bytes, and the run test mounted the page and stopped there.
 *
 * Two tests, aimed at the two ways this comes back:
 *
 * 1. **A press in the built page runs.** The page's own inline script is run in a sandbox with the smallest window a
 *    press needs, and the send control is pressed at the centre of the rectangle the page itself drew. The turn has to
 *    move, which is the whole step - commands, economy, army, attrition - coming back without a missing name. The
 *    press is a dispatched `pointerdown`, the same event a finger sends, so the test cannot pass by calling the
 *    handler the page would have called.
 * 2. **Nothing the page inlines imports something it does not inline.** A press only reaches the paths one command
 *    touches. This one holds every import of every inlined module, so the next module the engine grows fails here even
 *    before a control reaches it.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPage, PAGE_MODULES } from '../../demo/build.mjs';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/**
 * The page as a phone opens it, with a window that takes a press.
 *
 * The element is the one `#map` in the page: it holds the drawing, records the listeners the page binds to it, and
 * reports the box the drawing is drawn into. The window binds its own listeners (`resize`, `orientationchange`) the
 * same way. There is no `requestAnimationFrame`, so the front's loop does not run: this test is about the press, and a
 * timer would only make it depend on the clock.
 */
function openPage({ width = 844, height = 390 } = {}) {
  const page = buildPage({ root });
  const script = page.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(script, 'the page has no inline module script');

  const listeners = new Map();
  const record = (name, handler) => {
    if (!listeners.has(name)) listeners.set(name, []);
    listeners.get(name).push(handler);
  };

  let drawn = '';
  const element = {
    get innerHTML() { return drawn; },
    set innerHTML(value) { drawn = String(value); },
    addEventListener: record,
    removeEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width, height }),
    querySelector: () => null,
  };
  const document = {
    documentElement: { clientWidth: width, clientHeight: height },
    getElementById: (id) => (id === 'map' ? element : null),
  };
  const window = {
    innerWidth: width, innerHeight: height, document, addEventListener: record, removeEventListener() {},
  };

  vm.runInNewContext(script[1], { document, window, console }, { timeout: 30000 });
  return { element, listeners };
}

/** The hit rectangles a drawing carries, by the id each one names. */
function hitsOf(svg) {
  const hits = new Map();
  for (const [tag] of svg.matchAll(/<rect [^>]*data-hit="[^"]+"[^>]*>/g)) {
    const id = /data-hit="([^"]+)"/.exec(tag)[1];
    const number = (name) => Number(new RegExp(`\\b${name}="([-\\d.]+)"`).exec(tag)[1]);
    hits.set(id, {
      x: number('x'), y: number('y'), w: number('width'), h: number('height'),
    });
  }
  return hits;
}

/** The turn the strip reads, out of the drawing rather than out of an object the page kept. */
function turnOf(svg) {
  const field = /data-field="turn"[^>]*>([^<]*)</.exec(svg);
  assert.ok(field, 'the drawing has no turn field');
  const number = /(\d+)/.exec(field[1]);
  assert.ok(number, `the turn field reads "${field[1]}", which has no number in it`);
  return Number(number[1]);
}

test('a press on the page\'s own send control takes a step in the built page', () => {
  const page = openPage();
  const before = page.element.innerHTML;
  assert.ok(before.startsWith('<svg'), 'the page drew no SVG');

  const send = hitsOf(before).get('action-send');
  assert.ok(send, 'the page drew no send control to press');
  const presses = page.listeners.get('pointerdown') ?? [];
  assert.equal(presses.length, 1, 'the page is not listening for a press');

  const turnBefore = turnOf(before);
  for (const press of presses) {
    press({ clientX: send.x + send.w / 2, clientY: send.y + send.h / 2, pointerType: 'touch' });
  }

  const after = page.element.innerHTML;
  assert.notEqual(after, before, 'the press left the drawing unchanged');
  assert.equal(turnOf(after), turnBefore + 1, 'the press did not take a step');
});

test('every module the page inlines has the modules it imports inlined too', () => {
  const inlined = new Set(PAGE_MODULES);
  const missing = [];
  for (const name of PAGE_MODULES) {
    const source = readFileSync(join(root, 'src', name), 'utf8');
    for (const match of source.matchAll(/(^|\n)[ \t]*import\b[^;\n]*?from[ \t]*['"]([^'"\n]+)['"]/g)) {
      const specifier = match[2];
      const resolved = specifier.startsWith('.')
        ? posix.normalize(posix.join(posix.dirname(name), specifier))
        : specifier;
      if (!inlined.has(resolved)) {
        missing.push(`${name} imports ${specifier}, and PAGE_MODULES does not inline ${resolved}`);
      }
    }
  }
  assert.deepEqual(missing, [], `the page would throw ReferenceError on a name it never inlined:\n${missing.join('\n')}`);
});
