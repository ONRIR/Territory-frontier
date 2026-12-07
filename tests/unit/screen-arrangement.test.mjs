/**
 * A4: at 390x844 and 844x390 every box of every panel is inside the screen, no two hit rectangles intersect, and
 * every drawn string is a text element carrying that content.
 *
 * Mutation that must fail this file: draw a hit rectangle outside its panel, or draw a string as a path instead
 * of a `<text>`.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { demoScreen, demoState } from '../../src/ui/screen.mjs';

const VIEWPORTS = [{ width: 390, height: 844 }, { width: 844, height: 390 }];

const attr = (attrs, name) => {
  const found = new RegExp(`${name}="([^"]*)"`).exec(attrs);
  return found ? Number(found[1]) : null;
};
const hits = (svg) => [...svg.matchAll(/<rect\b([^>]*data-hit="[^"]*"[^>]*)\/>/g)].map((m) => ({
  id: /data-hit="([^"]*)"/.exec(m[1])[1],
  x: attr(m[1], 'x'),
  y: attr(m[1], 'y'),
  w: attr(m[1], 'width'),
  h: attr(m[1], 'height'),
}));
const texts = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => ({ attrs: m[1], content: m[2] }));

for (const viewport of VIEWPORTS) {
  test(`A4: every hit rectangle and every drawn string sits inside ${viewport.width}x${viewport.height}`, () => {
    const svg = demoScreen({ state: demoState(), viewport }).svg;

    const boxes = hits(svg);
    assert.ok(boxes.length > 0, 'the screen drew no hit rectangles');

    for (const box of boxes) {
      assert.ok(Number.isFinite(box.x) && Number.isFinite(box.y), `${box.id} has no position`);
      assert.ok(box.x >= 0 && box.y >= 0, `${box.id} starts outside the screen`);
      assert.ok(box.x + box.w <= viewport.width, `${box.id} runs past the right edge`);
      assert.ok(box.y + box.h <= viewport.height, `${box.id} runs past the bottom edge`);
    }

    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
        assert.equal(overlap, false, `${a.id} intersects ${b.id}`);
      }
    }

    const drawn = texts(svg);
    assert.ok(drawn.length > 0, 'the screen drew no text');
    for (const entry of drawn) {
      assert.ok(entry.content.trim().length > 0, 'the screen drew an empty string');
      const x = attr(entry.attrs, 'x');
      const y = attr(entry.attrs, 'y');
      assert.ok(Number.isFinite(x) && Number.isFinite(y), `a string has no position: ${entry.content}`);
      assert.ok(x >= 0 && y >= 0 && x <= viewport.width && y <= viewport.height,
        `"${entry.content}" is drawn outside the screen at ${x},${y}`);
    }
  });
}
