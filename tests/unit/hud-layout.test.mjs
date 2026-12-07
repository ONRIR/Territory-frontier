/**
 * A1, A2, A3, A9, A10, A11: the geometry, measured rather than described.
 *
 * A1 and A3 are asserted at both viewports, and so are the three strip criteria: the layout has
 * two rules, and a portrait strip whose controls overlap would otherwise pass every test in this
 * file (the round-2 review's third note).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { layoutHud, MIN_TYPE, PAD, SHARES } from '../../src/ui/layout.mjs';

const LANDSCAPE = { width: 844, height: 390 };
const PORTRAIT = { width: 390, height: 844 };
const VIEWPORTS = [LANDSCAPE, PORTRAIT];
const PANELS = ['strip', 'rail', 'leaderboard', 'actionBar', 'minimap', 'card', 'toast'];

const right = (b) => b.x + (b.w ?? b.width);
const bottom = (b) => b.y + (b.h ?? b.height);

function overlaps(a, b) {
  const w = (c) => c.w ?? c.width;
  const h = (c) => c.h ?? c.height;
  return a.x < right(b) && b.x < right(a) && a.y < bottom(b) && b.y < bottom(a) && w(a) > 0 && h(a) > 0 && w(b) > 0 && h(b) > 0;
}

function inside(inner, outer) {
  return inner.x >= outer.x && inner.y >= outer.y
    && right(inner) <= right(outer) && bottom(inner) <= bottom(outer);
}

const share = (part, whole) => part / whole;

/** Every text box the layout returns, wherever it sits in the tree. */
function textBoxes(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (['x', 'y', 'w', 'h', 'size'].every((field) => typeof node[field] === 'number')) out.push(node);
  for (const value of Object.values(node)) {
    if (value && typeof value === 'object') textBoxes(value, out);
  }
  return out;
}

test('A1: at 844x390 every panel is inside the viewport, no two panels overlap, and the map area equals the viewport', () => {
  const hud = layoutHud({ viewport: LANDSCAPE });
  assert.equal(hud.orientation, 'landscape');
  assert.deepEqual(hud.mapArea, { x: 0, y: 0, width: LANDSCAPE.width, height: LANDSCAPE.height },
    'the map area is not the whole viewport (D-002)');
  assert.ok(hud.mapArea.width * hud.mapArea.height > 0, 'the map area has no area');

  for (const name of PANELS) {
    const panel = hud.panels[name];
    assert.ok(panel, `the layout has no ${name}`);
    assert.ok(inside(panel, hud.mapArea), `${name} is not inside the viewport: ${JSON.stringify(panel)}`);
  }
  for (let i = 0; i < PANELS.length; i += 1) {
    for (let j = i + 1; j < PANELS.length; j += 1) {
      const a = hud.panels[PANELS[i]];
      const b = hud.panels[PANELS[j]];
      assert.equal(overlaps(a, b), false, `${PANELS[i]} overlaps ${PANELS[j]}`);
    }
  }
});

test('A2: every panel is within three percentage points of the mockup\'s share and anchored to the same edge', () => {
  const hud = layoutHud({ viewport: LANDSCAPE });
  const { width: vw, height: vh } = LANDSCAPE;
  const { panels } = hud;
  const close = (actual, expected, what) => assert.ok(Math.abs(actual - expected) <= 0.03,
    `${what} is ${(actual * 100).toFixed(1)}% of the screen, the mockup's share is ${(expected * 100).toFixed(1)}%`);

  close(share(panels.strip.h, vh), SHARES.strip, 'the strip height');
  assert.equal(panels.strip.y, 0, 'the strip is not anchored to the top');
  assert.equal(panels.strip.x, 0, 'the strip does not start at the left edge');
  assert.equal(panels.strip.w, vw, 'the strip is not full width');

  close(share(panels.rail.w, vw), SHARES.rail, 'the rail width');
  assert.equal(panels.rail.x, 0, 'the rail is not anchored to the left edge');
  assert.ok(panels.rail.y >= bottom(panels.strip), 'the rail does not start below the strip');

  close(share(panels.leaderboard.w, vw), SHARES.leaderboard[0], 'the leaderboard width');
  close(share(panels.leaderboard.h, vh), SHARES.leaderboard[1], 'the leaderboard height');
  assert.equal(right(panels.leaderboard), vw, 'the leaderboard is not anchored to the right edge');
  assert.ok(panels.leaderboard.y >= bottom(panels.strip), 'the leaderboard is not under the strip');

  close(share(panels.actionBar.w, vw), SHARES.actionBar[0], 'the action bar width');
  close(share(panels.actionBar.h, vh), SHARES.actionBar[1], 'the action bar height');
  assert.equal(bottom(panels.actionBar), vh, 'the action bar is not anchored to the bottom');
  assert.ok(Math.abs(panels.actionBar.x + panels.actionBar.w / 2 - vw / 2) <= 1, 'the action bar is not centred');

  close(share(panels.minimap.w, vw), SHARES.minimap[0], 'the minimap width');
  close(share(panels.minimap.h, vh), SHARES.minimap[1], 'the minimap height');
  assert.equal(right(panels.minimap), vw, 'the minimap is not anchored to the right edge');
  assert.equal(bottom(panels.minimap), vh, 'the minimap is not anchored to the bottom');

  close(share(panels.card.w, vw), SHARES.card[0], 'the card width');
  close(share(panels.card.h, vh), SHARES.card[1], 'the card height');
  assert.equal(panels.card.x, 0, 'the card is not anchored to the left edge');
  assert.equal(bottom(panels.card), vh, 'the card is not anchored to the bottom');

  close(share(panels.toast.w, vw), SHARES.toast[0], 'the toast width');
  close(share(panels.toast.h, vh), SHARES.toast[1], 'the toast height');
  assert.equal(right(panels.toast), vw, 'the toast is not anchored to the right edge');
  assert.ok(bottom(panels.toast) <= panels.minimap.y, 'the toast is not above the minimap');
});

test('A3: at 390x844 every panel is inside the viewport, no two overlap, and the map area equals the viewport', () => {
  const hud = layoutHud({ viewport: PORTRAIT });
  assert.equal(hud.orientation, 'portrait');
  assert.deepEqual(hud.mapArea, { x: 0, y: 0, width: PORTRAIT.width, height: PORTRAIT.height });
  for (const name of PANELS) {
    const panel = hud.panels[name];
    assert.ok(inside(panel, hud.mapArea), `${name} spills off the portrait screen: ${JSON.stringify(panel)}`);
  }
  for (let i = 0; i < PANELS.length; i += 1) {
    for (let j = i + 1; j < PANELS.length; j += 1) {
      const a = hud.panels[PANELS[i]];
      const b = hud.panels[PANELS[j]];
      assert.equal(overlaps(a, b), false, `${PANELS[i]} overlaps ${PANELS[j]} in portrait`);
    }
  }
});

test('A9: the title starts at the strip\'s left edge plus its padding and clears the first chip', () => {
  for (const viewport of VIEWPORTS) {
    const hud = layoutHud({ viewport });
    const { strip } = hud;
    assert.equal(strip.title.x, strip.x + PAD, `at ${viewport.width}x${viewport.height} the title does not start at the strip's padding`);
    assert.ok(inside(strip.title, strip), 'the title box is not inside the strip');
    assert.equal(overlaps(strip.title, strip.chips[0]), false, 'the title overlaps the first resource chip');
    // In portrait the chips are on the strip's second row, so the two only share a row in landscape.
    if (strip.rows === 1) assert.ok(right(strip.title) <= strip.chips[0].x, 'the title runs into the first chip');
  }
});

test('A10: the strip carries the turn number and exactly two next-turn controls, each hit inside the strip', () => {
  for (const viewport of VIEWPORTS) {
    const hud = layoutHud({ viewport });
    const nextTurn = hud.strip.turn.nextTurn;
    assert.equal(nextTurn.length, 2, 'the strip does not carry exactly two next-turn controls');
    const hits = hud.hits.filter((hit) => hit.id === 'turn-prev' || hit.id === 'turn-next');
    assert.equal(hits.length, 2, 'the two next-turn controls do not each have a hit rectangle');
    for (const hit of hits) assert.ok(inside(hit, hud.strip), `${hit.id} is not inside the strip`);
    assert.equal(overlaps(hits[0], hits[1]), false, 'the two next-turn controls overlap each other');
    assert.equal(overlaps(hud.strip.turn.label, nextTurn[0]), false, 'the turn number runs into the first control');
    assert.ok(inside(hud.strip.turn.label, hud.strip), 'the turn number is not inside the strip');
  }
});

test('A11: the three top-bar controls carry their labels and their hit rectangles clear every other element', () => {
  for (const viewport of VIEWPORTS) {
    const hud = layoutHud({ viewport });
    const controls = hud.hits.filter((hit) => hit.id.startsWith('control-'));
    assert.equal(controls.length, 3, 'the strip does not carry three controls');
    assert.deepEqual(controls.map((hit) => hit.id), ['control-research', 'control-diplomacy', 'control-more']);
    for (const control of controls) {
      assert.ok(inside(control, hud.strip), `${control.id} is not inside the strip`);
      for (const chip of hud.strip.chips) assert.equal(overlaps(control, chip), false, `${control.id} overlaps a resource chip`);
      for (const other of hud.hits) {
        if (other.id === control.id) continue;
        if (other.id.startsWith('control-') || other.id === 'turn-prev' || other.id === 'turn-next') {
          assert.equal(overlaps(control, other), false, `${control.id} overlaps ${other.id}`);
        }
      }
    }
  }
});

test('every text box the layout returns is at least the stated minimum type size', () => {
  for (const viewport of VIEWPORTS) {
    const boxes = textBoxes(layoutHud({ viewport }));
    assert.ok(boxes.length > 40, `the layout returned only ${boxes.length} text boxes`);
    for (const box of boxes) {
      assert.ok(box.size >= MIN_TYPE, `a text box at ${viewport.width}x${viewport.height} is drawn at ${box.size}px, below the ${MIN_TYPE}px floor`);
    }
  }
});
