/**
 * A4: at 390x844 and 844x390 every box of every panel is inside its own panel, no two panels intersect, and
 * every drawn string is a text element carrying that content.
 *
 * T-014's O-11: the first version of this file checked the boxes against the viewport's edges and the hits
 * against each other, so a box drawn in the wrong panel, and two panels drawn over each other, both passed.
 * The drawing now says which panel a box is in - each panel's drawing sits in a `<g data-panel="...">`, and
 * every hit rectangle carries `data-panel` - so this file checks each box against the panel it belongs to.
 *
 * T-016's O-14, two blind spots this file used to have:
 *
 *  - a panel's body was found with `/<g data-panel="X">\n([\s\S]*?)\n<\/g>/`, which ends at the first `</g>` it
 *    meets. The leaderboard draws a `<g data-leaderboard-row="N">` per row, so the capture ended at the first
 *    row's close and three of the panel's seven strings were never checked;
 *  - only the strings and the hit rectangles were checked. Every other rect - the strip's chip backgrounds, the
 *    card's boxes, the action bar's, the rail's and the minimap's 432 tiles - was checked against nothing, so the
 *    reviewer's `translate(0,120)` on the minimap's scene moved the whole map out of its panel and left the file
 *    green: a group's transform does not change the x/y of the rects inside it.
 *
 * Both are closed by walking each body by `<g>` depth, applying the transforms of the groups it sits in (D-001),
 * and accounting for every rect in the file (D-003).
 *
 * Mutations that must fail this file, each run and reverted:
 *  - `translate(0,120)` on the minimap's scene group: the tiles land 120 px below their panel, and the failure
 *    names the minimap (T-016's A3, the reviewer's own mutation);
 *  - move the strip's first chip background 20 px up (`y - 20`): the failure names the strip;
 *  - put the first-close regex back: the leaderboard reads 4 strings instead of 7;
 *  - drop the `</g>` that closes the minimap's own `<g data-minimap="1">` (draw.mjs:357): the body absorbs everything
 *    drawn after it, and the failure is the exact count - "the minimap panel's body holds 456 rects where the whole
 *    body has 434". 456 since T-017b's code round (7613cc4) moved one rect across the minimap's boundary; 455 before
 *    it. "Drop one `</g>`" is not this recipe and this line used to say it was: the result group's close (:402), the
 *    map-offset group's (:467) and the `<g data-hud="1">` group's (:471) can each be dropped on its own, and this file
 *    stays green - 6 pass, 0 fail;
 *  - drop the minimap panel's own close, the `</g>` that `group('minimap', ...)` emits (draw.mjs:419), and the
 *    `<g data-hud="1">` group's close (draw.mjs:471) together: every failure reads "the minimap panel's group never
 *    closes" - 6 failures, 0 pass, at both viewports, run on 2026-12-09. The wording this line used to carry, "the
 *    `group('minimap', ...)` call", named the wrong thing and was measured producing a different run: dropping the
 *    call instead of the `</g>` it emits also gives 6 failures, but four read "the drawing has no group for the
 *    minimap panel" and two read "the screen did not draw all eight panels", which is not the failure this recipe
 *    claims;
 *  - start `layoutCard`'s contents 30 px above their own panel (O-11's own mutation), or draw a string as a path
 *    instead of a `<text>`.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { demoScreen, demoState } from '../../src/ui/screen.mjs';

const VIEWPORTS = [{ width: 390, height: 844 }, { width: 844, height: 390 }];
const PANELS = ['strip', 'card', 'leaderboard', 'actionBar', 'rail', 'minimap', 'toast'];
/**
 * D-006: the eighth panel is the map's own band. It is a surface and nothing else - it draws one rect and
 * no strings - so it is counted wherever the drawing's rects are accounted for, and left out of the loops
 * that require a panel to print something or that require two panels not to touch.
 */
const MAP_BAND = 'mapArea';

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

/** The eight panel rectangles, by the panel name the drawing gives them. */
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

/**
 * The `translate()` a group tag carries, as [dx, dy] - or [0, 0] when it carries none. A transform this cannot
 * read is a failure, not a skip: a group the test walks away from is coverage that shrinks exactly where the
 * drawing gets interesting, and the reviewer's minimap mutation is a transform on a group (D-001).
 */
function offsetOf(tag, where) {
  const found = /transform="([^"]*)"/.exec(tag);
  if (!found) return [0, 0];
  const value = found[1].trim();
  let dx = 0;
  let dy = 0;
  let read = 0;
  for (const token of value.split(/\s+(?=[a-z])/)) {
    const moved = /^translate\(\s*(-?[\d.]+)\s*[,\s]\s*(-?[\d.]+)\s*\)$/.exec(token);
    if (!moved) {
      throw new Error(`${where}: the test cannot read the transform "${value}" - a transform it cannot place is a failure, not a skip (D-001)`);
    }
    dx += Number(moved[1]);
    dy += Number(moved[2]);
    read += 1;
  }
  assert.ok(read > 0, `${where}: the group carries an empty transform`);
  return [dx, dy];
}

/**
 * One panel's drawing, found by `<g>` depth from `<g data-panel="NAME">` to its matching close: its rects and its
 * strings, each moved by the `translate()`s of the groups it sits in. A body that never closes comes back
 * `unclosed`, so it fails as a body that does not close rather than passing as an empty one.
 */
function bodyOf(svg, name) {
  const marker = `<g data-panel="${name}">`;
  const start = svg.indexOf(marker);
  assert.ok(start >= 0, `the drawing has no group for the ${name} panel`);
  const offsets = [[0, 0]];
  const rects = [];
  const texts = [];
  const groups = [];
  let depth = 1;
  let i = start + marker.length;

  const collect = (chunk) => {
    const [dx, dy] = offsets[offsets.length - 1];
    for (const m of chunk.matchAll(/<rect\b([^>]*)\/>/g)) {
      const raw = box(m[1]);
      rects.push({ ...raw, x: raw.x + dx, y: raw.y + dy, raw });
    }
    for (const m of chunk.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)) {
      const size = attr(m[1], 'font-size');
      const x = attr(m[1], 'x') + dx;
      const baseline = attr(m[1], 'y') + dy;
      texts.push({
        content: m[2],
        size,
        x,
        y: baseline,
        box: { x, y: baseline - size, w: attr(m[1], 'textLength') ?? 0, h: size },
      });
    }
  };

  while (depth > 0) {
    const nextOpen = svg.indexOf('<g', i);
    const nextClose = svg.indexOf('</g>', i);
    if (nextClose === -1) return { unclosed: true, rects, texts, groups };
    if (nextOpen !== -1 && nextOpen < nextClose) {
      collect(svg.slice(i, nextOpen));
      const end = svg.indexOf('>', nextOpen);
      const tag = svg.slice(nextOpen, end + 1);
      assert.equal(tag.endsWith('/>'), false, `the ${name} panel draws a self-closing group, which this walk cannot place`);
      const [dx, dy] = offsetOf(tag, `the ${name} panel`);
      const parent = offsets[offsets.length - 1];
      offsets.push([parent[0] + dx, parent[1] + dy]);
      groups.push(tag);
      depth += 1;
      i = end + 1;
    } else {
      collect(svg.slice(i, nextClose));
      offsets.pop();
      depth -= 1;
      i = nextClose + 4;
    }
  }
  return { unclosed: false, rects, texts, groups };
}

/** The scene's shape count, which is one minimap tile each, from the drawing's own root element. */
const shapeCount = (svg) => Number(/data-shapes="(\d+)"/.exec(svg)[1]);

/** Where the group opening at `openIndex` closes, by the same depth count as `bodyOf`. -1 if it never closes. */
function closeOf(svg, openIndex) {
  let depth = 1;
  let i = svg.indexOf('>', openIndex) + 1;
  while (depth > 0) {
    const nextOpen = svg.indexOf('<g', i);
    const nextClose = svg.indexOf('</g>', i);
    if (nextClose === -1) return -1;
    if (nextOpen !== -1 && nextOpen < nextClose) {
      const tagEnd = svg.indexOf('>', nextOpen);
      if (!svg.slice(nextOpen, tagEnd + 1).endsWith('/>')) depth += 1;
      i = tagEnd + 1;
    } else {
      depth -= 1;
      i = nextClose + 4;
    }
  }
  return i;
}

/** The nation rows the leaderboard drew: one group each, three strings a row. */
const leaderboardRows = (svg) => [...svg.matchAll(/<g data-leaderboard-row="/g)].length;

for (const viewport of VIEWPORTS) {
  const where = `${viewport.width}x${viewport.height}`;

  test(`A4 (${where}): every string of every panel is inside its own panel, and the body is the whole body`, () => {
    const svg = demoScreen({ state: demoState(), viewport }).svg;
    const panels = panelRects(svg);

    assert.deepEqual([...panels.keys()].sort(), [...PANELS, MAP_BAND].sort(), 'the screen did not draw all eight panels');
    for (const [name, rect] of panels) {
      assert.ok(rect.w > 0 && rect.h > 0, `panel ${name} has no area: ${label(rect)}`);
    }

    const rows = leaderboardRows(svg);
    assert.ok(rows >= 2, `the leaderboard drew ${rows} rows, so this file proves nothing about a nested group`);

    const seen = new Set();
    let strings = 0;
    for (const name of PANELS) {
      const panel = panels.get(name);
      const body = bodyOf(svg, name);
      assert.equal(body.unclosed, false, `the ${name} panel's group never closes: a body that does not close is a failure, not an empty panel`);
      assert.ok(body.texts.length > 0, `the ${name} panel's body holds no strings, so it was found empty`);

      // A1: the leaderboard's body is the whole body. It draws a title and three strings per row, and the old
      // first-close regex found four of the seven - which is what O-14 was raised for.
      if (name === 'leaderboard') {
        assert.equal(body.texts.length, 1 + 3 * rows,
          `the leaderboard's body holds ${body.texts.length} strings where the whole body has ${1 + 3 * rows}`);
        assert.equal(body.texts.length, 7, 'the demo draws two nations, so the leaderboard holds seven strings');
      }

      for (const entry of body.texts) {
        strings += 1;
        assert.ok(entry.content.trim().length > 0, `${name} drew an empty string`);
        assert.ok(Number.isFinite(entry.x) && Number.isFinite(entry.y), `${name} drew "${entry.content}" with no position`);
        assert.ok(inside(entry.box, panel),
          `"${entry.content}" is drawn outside the ${name} panel: ${label(entry.box)} is not inside ${label(panel)}`);
      }
      seen.add(name);
    }
    assert.equal(seen.size, PANELS.length, 'a panel was not walked');
    assert.ok(strings > 0, 'the screen drew no strings inside any panel');

    const hits = hitRects(svg);
    assert.ok(hits.length > 0, 'the screen drew no hit rectangles');
    for (const hit of hits) {
      const panel = panels.get(hit.panel);
      assert.ok(panel, `${hit.id} does not say which panel it belongs to`);
      assert.ok(inside(hit, panel), `${hit.id} is drawn outside the ${hit.panel} panel: ${label(hit)} is not inside ${label(panel)}`);
    }
  });

  test(`A4 (${where}): every rect of every panel is inside its own panel, and every rect in the file is accounted for`, () => {
    const svg = demoScreen({ state: demoState(), viewport }).svg;
    const panels = panelRects(svg);
    const rows = leaderboardRows(svg);
    const shapes = shapeCount(svg);

    // A2: the exact count each body draws, so a body found empty (or short) cannot pass. The toast is why this is
    // per panel: its body is one rect - its own background - and two strings (O-3).
    const expected = new Map([
      // T-017b's D-001 added the send control's own box in its own row; T-025 A1 put the engine's nine rows in place of
      // T-017b's six chips, so the strip draws nine chip boxes, three controls, the send box and its own panel.
      ['strip', 14],
      ['leaderboard', 1 + rows],
      ['card', 7],
      ['actionBar', 6],
      ['rail', 6],
      ['minimap', shapes + 2],
      ['toast', 1],
    ]);
    assert.equal(rows, 2, 'the demo draws two nations, so the leaderboard holds three rects');
    assert.equal(shapes, 432, 'the demo scene is 432 shapes, so the minimap holds 434 rects');

    let inBodies = 0;
    for (const name of PANELS) {
      const panel = panels.get(name);
      const body = bodyOf(svg, name);
      assert.equal(body.unclosed, false, `the ${name} panel's group never closes`);
      assert.equal(body.rects.length, expected.get(name),
        `the ${name} panel's body holds ${body.rects.length} rects where the whole body has ${expected.get(name)}`);
      for (const rect of body.rects) {
        assert.ok(inside(rect, panel),
          `a rect in the ${name} panel is drawn outside it: ${label(rect)} is not inside ${label(panel)}`);
      }
      inBodies += body.rects.length;
    }

    // D-006: the map band draws exactly one rect, its own surface, and that rect is a panel body like any
    // other - counted once, in the panel-body class, so the identity below still adds up to the file's count.
    const bandBody = bodyOf(svg, MAP_BAND);
    assert.equal(bandBody.unclosed, false, "the mapArea panel's group never closes");
    assert.equal(bandBody.rects.length, 1, `the mapArea body holds ${bandBody.rects.length} rects where the whole body has 1`);
    assert.ok(inside(bandBody.rects[0], panels.get(MAP_BAND)), 'the map band draws outside its own panel');
    inBodies += bandBody.rects.length;

    // D-003: the identity. Every rect in the file is inside a panel body, a hit rectangle, a full-screen
    // background, or an overlay plate - and the four groups add up to the file's own count. A rect drawn outside
    // every panel therefore fails the file instead of slipping past it. D-006 added the eighth panel body, the
    // map's own band: the frame behind the map is a panel body like any other, counted once, in that one class,
    // and the two backgrounds and four plates are unchanged.
    const all = [...svg.matchAll(/<rect\b([^>]*)\/>/g)];
    const backgrounds = all.filter((m) => {
      const b = box(m[1]);
      return b.x === 0 && b.y === 0 && b.w === viewport.width && b.h === viewport.height;
    });
    const plates = all.filter((m) => {
      const at = svg.lastIndexOf('<g data-overlay', m.index);
      if (at === -1) return false;
      const end = closeOf(svg, at);
      assert.notEqual(end, -1, 'the overlay group never closes');
      return m.index < end;
    });
    const hits = hitRects(svg);
    assert.equal(backgrounds.length, 2, 'the screen no longer draws exactly two full-screen backgrounds');
    assert.equal(plates.length, 4, 'the overlay no longer draws exactly two plates and two swatches');
    assert.equal(inBodies + hits.length + backgrounds.length + plates.length, all.length,
      `the file draws ${all.length} rects and ${inBodies} + ${hits.length} + ${backgrounds.length} + ${plates.length} are accounted for`);
  });

  test(`A4 (${where}): no two panels intersect, and everything drawn is inside the screen`, () => {
    const svg = demoScreen({ state: demoState(), viewport }).svg;
    const panels = [...panelRects(svg)];
    // D-006: the map's band is the ground the map is drawn on, not a panel floating over the screen - in
    // landscape the map fills the device under the chrome - so it is not one of the rectangles that must not
    // intersect. Every other pair still must.
    const floating = panels.filter(([name]) => name !== MAP_BAND);
    for (let i = 0; i < floating.length; i += 1) {
      for (let j = i + 1; j < floating.length; j += 1) {
        assert.equal(overlap(floating[i][1], floating[j][1]), false,
          `panel ${floating[i][0]} intersects panel ${floating[j][0]}: ${label(floating[i][1])} and ${label(floating[j][1])}`);
      }
    }

    const screen = { x: 0, y: 0, w: viewport.width, h: viewport.height };
    for (const [name, rect] of panels) assert.ok(inside(rect, screen), `panel ${name} runs off the screen: ${label(rect)}`);
    for (const hit of hitRects(svg)) assert.ok(inside(hit, screen), `${hit.id} runs off the screen: ${label(hit)}`);
    for (const name of PANELS) {
      const body = bodyOf(svg, name);
      assert.equal(body.unclosed, false, `the ${name} panel's group never closes`);
      for (const entry of body.texts) {
        assert.ok(inside(entry.box, screen), `"${entry.content}" runs off the screen: ${label(entry.box)}`);
      }
      for (const rect of body.rects) assert.ok(inside(rect, screen), `a rect in the ${name} panel runs off the screen: ${label(rect)}`);
    }
  });
}
