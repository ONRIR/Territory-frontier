/**
 * A4: at 390x844 and 844x390 every box of every panel is inside its own panel, no two panels intersect, and
 * every drawn string is a text element carrying that content.
 *
 * T-014's O-11: the first version of this file checked the boxes against the viewport's edges and the hits
 * against each other, so a box drawn in the wrong panel, and two panels drawn over each other, both passed.
 * The drawing now says which panel a box is in - each panel's drawing sits in a `<g data-panel="...">`, and
 * every hit rectangle carries `data-panel` - so this file checks each box against the panel it belongs to.
 *
 * Mutations that must fail this file: start `layoutCard`'s contents 30 px above their own panel (O-11's own
 * mutation), move a hit rectangle into another panel, or draw a string as a path instead of a `<text>`.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { demoScreen, demoState } from '../../src/ui/screen.mjs';

const VIEWPORTS = [{ width: 390, height: 844 }, { width: 844, height: 390 }];
const PANELS = ['strip', 'card', 'leaderboard', 'actionBar', 'rail', 'minimap', 'toast'];

const attr = (attrs, name) => {
  const found = new RegExp(`\\b${name}="([^"]*)"`).exec(attrs);
  return found ? Number(found[1]) : null;
};
const attrText = (attrs, name) => {
  const found = new RegExp(`\\b${name}="([^"]*)"`).exec(attrs);
  return found ? found[1] : null;
};
const box = (attrs) => ({ x: attr(attrs, 'x'), y: attr(attrs, 'y'), w: attr(attrs, 'width'), h: attr(attrs, 'height') });
const inside = (inner, outer) => inner.x >= outer.x - 0.01 && inner.y >= outer.y - 0.01
  && inner.x + inner.w <= outer.x + outer.w + 0.01 && inner.y + inner.h <= outer.y + outer.h + 0.01;
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const label = (b) => `x=${b.x} y=${b.y} w=${b.w} h=${b.h}`;

/** The seven panel rectangles, by the panel name the drawing gives them. */
function panelRects(svg) {
  const found = new Map();
  for (const m of svg.matchAll(/<rect\b([^>]*)\/>/g)) {
    const attrs = m[1];
    if (!/data-panel="/.test(attrs) || /data-hit="/.test(attrs)) continue;
    found.set(attrText(attrs, 'data-panel'), box(attrs));
  }
  return found;
}

/** Every hit rectangle, with the panel it says it belongs to. */
const hitRects = (svg) => [...svg.matchAll(/<rect\b([^>]*data-hit="[^"]*"[^>]*)\/>/g)].map((m) => ({
  id: attrText(m[1], 'data-hit'),
  panel: attrText(m[1], 'data-panel'),
  ...box(m[1]),
}));

/** Every panel's drawing as a group, so a text element can be attributed to the panel it sits in. */
const groups = (svg) => [...svg.matchAll(/<g data-panel="([^"]+)">\n([\s\S]*?)\n<\/g>/g)]
  .map((m) => ({ panel: m[1], body: m[2] }));

/** A drawn string, as the box its own attributes claim: its x, its baseline, and the width it was fitted to. */
const textsIn = (body) => [...body.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => {
  const size = attr(m[1], 'font-size');
  const x = attr(m[1], 'x');
  const y = attr(m[1], 'y');
  return {
    content: m[2],
    size,
    x,
    y,
    w: attr(m[1], 'textLength') ?? 0,
    h: size,
    box: { x, y: y - size, w: attr(m[1], 'textLength') ?? 0, h: size },
  };
});

for (const viewport of VIEWPORTS) {
  const where = `${viewport.width}x${viewport.height}`;

  test(`A4 (${where}): every box of every panel is inside its own panel`, () => {
    const svg = demoScreen({ state: demoState(), viewport }).svg;
    const panels = panelRects(svg);

    assert.deepEqual([...panels.keys()].sort(), [...PANELS].sort(), 'the screen did not draw all seven panels');
    for (const [name, rect] of panels) {
      assert.ok(rect.w > 0 && rect.h > 0, `panel ${name} has no area: ${label(rect)}`);
    }

    const drawn = groups(svg);
    assert.equal(drawn.length, PANELS.length, 'a panel is drawn without its own group, so its strings cannot be placed');
    let strings = 0;
    for (const group of drawn) {
      const panel = panels.get(group.panel);
      assert.ok(panel, `the drawing has a group for ${group.panel}, which is not one of the seven panels`);
      for (const entry of textsIn(group.body)) {
        strings += 1;
        assert.ok(entry.content.trim().length > 0, `${group.panel} drew an empty string`);
        assert.ok(Number.isFinite(entry.x) && Number.isFinite(entry.y), `${group.panel} drew "${entry.content}" with no position`);
        assert.ok(inside(entry.box, panel),
          `"${entry.content}" is drawn outside the ${group.panel} panel: ${label(entry.box)} is not inside ${label(panel)}`);
      }
    }
    assert.ok(strings > 0, 'the screen drew no strings inside any panel');

    const hits = hitRects(svg);
    assert.ok(hits.length > 0, 'the screen drew no hit rectangles');
    for (const hit of hits) {
      const panel = panels.get(hit.panel);
      assert.ok(panel, `${hit.id} does not say which panel it belongs to`);
      assert.ok(inside(hit, panel), `${hit.id} is drawn outside the ${hit.panel} panel: ${label(hit)} is not inside ${label(panel)}`);
    }
  });

  test(`A4 (${where}): no two panels intersect, and everything drawn is inside the screen`, () => {
    const svg = demoScreen({ state: demoState(), viewport }).svg;
    const panels = [...panelRects(svg)];
    for (let i = 0; i < panels.length; i += 1) {
      for (let j = i + 1; j < panels.length; j += 1) {
        assert.equal(overlap(panels[i][1], panels[j][1]), false,
          `panel ${panels[i][0]} intersects panel ${panels[j][0]}: ${label(panels[i][1])} and ${label(panels[j][1])}`);
      }
    }

    const screen = { x: 0, y: 0, w: viewport.width, h: viewport.height };
    for (const [name, rect] of panels) assert.ok(inside(rect, screen), `panel ${name} runs off the screen: ${label(rect)}`);
    for (const hit of hitRects(svg)) assert.ok(inside(hit, screen), `${hit.id} runs off the screen: ${label(hit)}`);
    for (const group of groups(svg)) {
      for (const entry of textsIn(group.body)) {
        assert.ok(inside(entry.box, screen), `"${entry.content}" runs off the screen: ${label(entry.box)}`);
      }
    }
  });
}
