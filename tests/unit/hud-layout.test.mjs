/**
 * A1, A2, A3, A9, A10, A11: the geometry, measured rather than described.
 *
 * A1 and A3 are asserted at both viewports, and so are the three strip criteria: the layout has
 * two rules, and a portrait strip whose controls overlap would otherwise pass every test in this
 * file (the round-2 review's third note).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CARD_ARMY_ROW, CONTENT_MINIMUMS, GAP, LEADERBOARD, MINIMUMS, MIN_TYPE, PAD, SHARES, leaderboardContent,
  fittedMapRect, layoutHud, mapBands,
} from '../../src/ui/layout.mjs';
// T-025: the layout lays out the row set it is given, so a test that wants the shipped bar supplies its rows.
import { RESOURCE_ROWS } from '../../src/ui/snapshot.mjs';
import { fitCamera } from '../../src/render/camera.mjs';
import { DEMO, demoWorld, demoScreen } from '../../src/ui/screen.mjs';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

const LANDSCAPE = { width: 844, height: 390 };
const PORTRAIT = { width: 390, height: 844 };
const VIEWPORTS = [LANDSCAPE, PORTRAIT];
const PANELS = ['strip', 'rail', 'leaderboard', 'actionBar', 'minimap', 'card', 'toast'];
/**
 * D-006: the eighth panel is the map's own band, a surface and nothing else - it draws one rect and no
 * strings - so it is counted with the panels where the drawing's rects are accounted for, and left out
 * of the loops that require a panel to print something.
 */
const MAP_BAND = 'mapArea';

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
  const hud = layoutHud({ viewport: LANDSCAPE, resources: RESOURCE_ROWS });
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

test('A2: the strip is the three rows the nine-row bar needs, and every other panel is within three points of the mockup\'s share and anchored to the same edge', () => {
  const hud = layoutHud({ viewport: LANDSCAPE, resources: RESOURCE_ROWS });
  const { width: vw, height: vh } = LANDSCAPE;
  const { panels } = hud;
  const close = (actual, expected, what) => assert.ok(Math.abs(actual - expected) <= 0.03,
    `${what} is ${(actual * 100).toFixed(1)}% of the screen, the mockup's share is ${(expected * 100).toFixed(1)}%`);

  // T-025 (A-102, O-1): the bar carries nine rows, so the strip is three rows at landscape - 90 of 390 = 0.2308 - and
  // not the mockup's 0.077. The mockup's share is named here as the thing this deviates from, with its reason, rather
  // than deleted: the two assertions under it still prove the strip is anchored to the top and full width.
  assert.ok(Math.abs(share(panels.strip.h, vh) - 0.2308) < 1e-4, 'the strip is not the three rows the nine-row bar needs');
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
  // T-025 A8: the card is its share plus the one 14-pixel row the army's figures need, and the rail below it gives the row
  // up. The mockup's share is named as the thing this deviates from, with its reason, so the number cannot drift unseen.
  assert.equal(panels.card.h, Math.round(SHARES.card[1] * vh) + CARD_ARMY_ROW,
    `the card is ${panels.card.h} tall, not its ${Math.round(SHARES.card[1] * vh)}-pixel share plus the ${CARD_ARMY_ROW}-pixel army row`);
  assert.equal(panels.card.x, 0, 'the card is not anchored to the left edge');
  assert.equal(bottom(panels.card), vh, 'the card is not anchored to the bottom');

  close(share(panels.toast.w, vw), SHARES.toast[0], 'the toast width');
  close(share(panels.toast.h, vh), SHARES.toast[1], 'the toast height');
  assert.equal(right(panels.toast), vw, 'the toast is not anchored to the right edge');
  assert.ok(bottom(panels.toast) <= panels.minimap.y, 'the toast is not above the minimap');
});

test('A3: at 390x844 every panel is inside the viewport, no two overlap, and the map area equals the viewport', () => {
  const hud = layoutHud({ viewport: PORTRAIT, resources: RESOURCE_ROWS });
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
    const hud = layoutHud({ viewport, resources: RESOURCE_ROWS });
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
    const hud = layoutHud({ viewport, resources: RESOURCE_ROWS });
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
    const hud = layoutHud({ viewport, resources: RESOURCE_ROWS });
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
    const boxes = textBoxes(layoutHud({ viewport, resources: RESOURCE_ROWS }));
    assert.ok(boxes.length > 40, `the layout returned only ${boxes.length} text boxes`);
    for (const box of boxes) {
      assert.ok(box.size >= MIN_TYPE, `a text box at ${viewport.width}x${viewport.height} is drawn at ${box.size}px, below the ${MIN_TYPE}px floor`);
    }
  }
});

/* ---------------------------------------------------------------- T-007: the bands and the rows
 *
 * A1 and A2 are measured against the band the layout is given (O-1), not against a table: the
 * rectangle comes from `fitCamera` and `fittedMapRect`, the bands from `mapBands`, and the numbers
 * below are what those functions produce rather than numbers typed into the test.
 */

const { map: demoMap } = demoWorld(DEMO);

/** The fitted map rectangle at a viewport, from the same fit the page uses. */
function fitted(viewport) {
  const camera = fitCamera(demoMap, viewport, DEMO.padding);
  return fittedMapRect({ map: demoMap, camera, viewport });
}

/** The row height the panel's own height allows for `rows` rows (D-001). */
function rowHeightFor(panel, rows) {
  return Math.floor((panel.h - LEADERBOARD.pad * 2 - LEADERBOARD.title - 2 - LEADERBOARD.gap * (rows - 1)) / rows);
}

/** The rectangle two rectangles share, in square pixels. */
function shared(a, b) {
  const w = Math.min(right(a), right(b)) - Math.max(a.x, b.x);
  const h = Math.min(bottom(a), bottom(b)) - Math.max(a.y, b.y);
  return Math.max(0, w) * Math.max(0, h);
}

/** T-003's landscape composition, panel by panel, before this task. It must not move. */
const T003_LANDSCAPE = {
  // Re-baselined for T-017b's D-001: the strip carries the send control's row, so it is 60 at 844x390 instead of 30,
  // and the rail - which hangs from the strip - starts 30 lower and is 30 shorter. The leaderboard keeps its height
  // and moves with the strip. Everything else here is T-003's own number.
  // T-025 adds the bar's second chip row, so the strip is 90 at 844x390, the rail and the leaderboard start 30 lower,
  // and the rail is 30 shorter. Everything else here is still T-003's own number.
  strip: { x: 0, y: 0, w: 844, h: 90 },
  // T-025 A8: the card's army row is 14 pixels, taken from the rail's foot (Main's 05:10 ruling, Option 1a).
  rail: { x: 0, y: 96, w: 35, h: 176 },
  leaderboard: { x: 744, y: 96, w: 100, h: 117 },
  actionBar: { x: 275, y: 356, w: 295, h: 34 },
  minimap: { x: 738, y: 337, w: 106, h: 53 },
  card: { x: 0, y: 278, w: 186, h: 112 },
  toast: { x: 675, y: 308, w: 169, h: 23 },
};

/** T-003's portrait composition, the arrangement a layout gets when it is given no rectangle. */
const T003_PORTRAIT = {
  // Re-baselined for T-017b's D-001, on the same reasoning as the landscape composition above: the strip gains the
  // send control's row (60 -> 90 in portrait), and the rail and the leaderboard start 30 lower.
  // T-025: four rows in portrait now, 120 pixels, not T-017b's 90.
  strip: { x: 0, y: 0, w: 390, h: 120 },
  // T-025: the strip is four rows in portrait now (120 pixels, not 90), so every panel below it starts 30 lower and
  // the rail is 30 shorter. The arrangement is T-003's; only the strip's height moved.
  // T-025 A8: the same 14 pixels the card gains come off the rail's foot in portrait too.
  rail: { x: 0, y: 126, w: 28, h: 408 },
  leaderboard: { x: 262, y: 126, w: 128, h: 253 },
  actionBar: { x: 35, y: 771, w: 320, h: 73 },
  minimap: { x: 250, y: 650, w: 140, h: 115 },
  card: { x: 0, y: 540, w: 160, h: 225 },
  toast: { x: 210, y: 593, w: 180, h: 51 },
};

test('A1: the leaderboard is as tall as its rows need at 390x844, and T-003\'s height at 844x390', () => {
  const mapRect = fitted(PORTRAIT);
  const bands = mapBands({ viewport: PORTRAIT, mapRect });
  const stripH = layoutHud({ viewport: PORTRAIT, rows: 2, mapRect, resources: RESOURCE_ROWS }).panels.strip.h;
  const innerH = bands.top.h - stripH - GAP;
  const cap = innerH - GAP - CONTENT_MINIMUMS.toast;

  const two = layoutHud({ viewport: PORTRAIT, rows: 2, mapRect, resources: RESOURCE_ROWS });
  const lb = two.panels.leaderboard;
  // T-025 (D-001): the taller strip takes 30 pixels out of this band, so at 390x844 the leaderboard can no longer reach
  // the panel floor layout.mjs declares - the band caps it at 128.8. What must still hold is what the floor was for: the
  // rows keep their 27 pixels and share the panel. Asserting the unreachable floor would only fail honestly.
  assert.equal(lb.h, Math.min(MINIMUMS.leaderboard[1], cap), 'the leaderboard is not the floor, nor the band\'s cap');
  assert.ok(rowHeightFor(lb, 2) >= LEADERBOARD.row - 1e-6,
    `two rows are ${rowHeightFor(lb, 2)} tall, under the ${LEADERBOARD.row} the leaderboard gives a row`);
  assert.ok(lb.h < SHARES.leaderboard[1] * PORTRAIT.height,
    `the portrait leaderboard is ${lb.h} tall, not shorter than the mockup's ${SHARES.leaderboard[1] * PORTRAIT.height}`);
  assert.equal(two.leaderboard.rows.length, 2, 'the leaderboard laid out a row per nation it does not have');
  assert.equal(two.leaderboard.rows[0].box.h, rowHeightFor(lb, 2), 'the two rows do not share the panel');
  // T-025: the band now caps the panel at a fractional height (128.815), so the rows share it with a sub-pixel
  // remainder rather than landing exactly on the padding. Under one pixel of slack is the same claim the exact
  // equality made; a real gap would be a row that did not get the panel.
  const slack = bottom(lb) - LEADERBOARD.pad - bottom(two.leaderboard.rows[1].box);
  assert.ok(slack >= 0 && slack < 1, `there is ${slack}px of empty panel below the last row with two nations`);
  assert.ok(bottom(lb) <= two.panels.toast.y, 'the leaderboard runs into the toast');

  const eight = layoutHud({ viewport: PORTRAIT, rows: 8, mapRect, resources: RESOURCE_ROWS });
  const lb8 = eight.panels.leaderboard;
  // T-025 (D-001): eight rows cannot hold LEADERBOARD.row in the band the four-row strip leaves at 390x844, so the
  // banded arrangement declines and this is T-003's height, which does hold them.
  assert.equal(eight.arrangement, 't003', 'eight rows stayed in the banded arrangement at 390x844');
  assert.ok(lb8.h >= leaderboardContent(8) - 1,
    `eight rows got ${lb8.h} pixels, under the ${leaderboardContent(8)} they need`);
  assert.ok(lb8.h > lb.h, 'eight rows are not taller than two');
  assert.equal(eight.leaderboard.rows.length, 8, 'eight nations did not get eight row boxes');
  for (const row of eight.leaderboard.rows) assert.ok(inside(row.box, lb8), 'a row box is outside the panel');
  const rowH = eight.leaderboard.rows[0].box.h;
  assert.equal(rowH, rowHeightFor(lb8, 8), 'the eight rows do not share the panel');
  assert.ok(bottom(lb8) - LEADERBOARD.pad - bottom(eight.leaderboard.rows[7].box) <= rowH,
    'more than a row is empty below the last row with eight nations');
  assert.ok(bottom(lb8) <= eight.panels.toast.y, 'the eight-row leaderboard runs into the toast');
  // T-025: with eight rows this hud is T-003's arrangement, where the toast takes a share of the band rather than
  // sizing to its lines. Two claims, both of which can fail: it is the share T-003 gives it at this viewport, and that
  // share holds the two lines. The share is asserted, not a floor with slack under it - the share is 50.6 pixels here
  // and the two lines need 40, so a floor would have let the toast lose eleven pixels and still pass.
  const toastShare = SHARES.toast[1] * PORTRAIT.height;
  assert.ok(Math.abs(eight.panels.toast.h - toastShare) <= 1,
    `the eight-row toast is ${eight.panels.toast.h} pixels, T-003 gives it ${toastShare} at this viewport`);
  assert.ok(eight.panels.toast.h >= CONTENT_MINIMUMS.toast,
    `the toast has ${eight.panels.toast.h} pixels, under the ${CONTENT_MINIMUMS.toast} its two lines need`);

  // The row count is clamped to what drawHud draws, and a single row still gets the floor.
  assert.equal(layoutHud({ viewport: PORTRAIT, rows: 12, mapRect, resources: RESOURCE_ROWS }).leaderboard.rows.length, 8,
    'a row count above eight was not clamped');
  assert.equal(layoutHud({ viewport: PORTRAIT, rows: 0, mapRect, resources: RESOURCE_ROWS }).leaderboard.rows.length, 1,
    'a row count below one was not clamped');
  // T-025 (D-001): the panel takes its floor unless the band caps it below - the same statement the two-row case makes,
  // and one row's content is 49 pixels, so a 128.8-pixel panel still holds it.
  assert.equal(layoutHud({ viewport: PORTRAIT, rows: 1, mapRect, resources: RESOURCE_ROWS }).panels.leaderboard.h,
    Math.min(MINIMUMS.leaderboard[1], cap), 'a single row did not get the floor, nor the band\'s cap');

  // Landscape is T-003's, whatever it is handed.
  assert.deepEqual(layoutHud({ viewport: LANDSCAPE, resources: RESOURCE_ROWS }).panels, T003_LANDSCAPE,
    'the landscape composition is not T-003\'s');
  const { mapArea: landscapeBand, ...landscapeSeven } = layoutHud({ viewport: LANDSCAPE, rows: 2, mapRect, resources: RESOURCE_ROWS }).panels;
  assert.deepEqual(landscapeSeven, T003_LANDSCAPE,
    'landscape moved when it was handed a row count and a rectangle');
  assert.deepEqual(landscapeBand, mapRect,
    'the landscape map band is not the map\'s own rectangle');
  assert.deepEqual(layoutHud({ viewport: LANDSCAPE, rows: 2, mapRect, resources: RESOURCE_ROWS }).mapOffset, { x: 0, y: 0 },
    'the landscape map moved inside its band');
});

test('A2: every band the map leaves is covered by chrome or named in D-003', () => {
  const mapRect = fitted(PORTRAIT);
  const hud = layoutHud({ viewport: PORTRAIT, rows: 2, mapRect, resources: RESOURCE_ROWS });
  // D-006: the map is drawn centred inside its band, so the bands it leaves are the bands of the rectangle
  // it is DRAWN at, not of the fit. The fit is unchanged - same scale, same aspect - only the origin moves
  // to the frame's centre, and the frame is what covers the space the fit left over.
  const drawn = {
    x: mapRect.x + hud.mapOffset.x,
    y: mapRect.y + hud.mapOffset.y,
    w: mapRect.w,
    h: mapRect.h,
  };
  assert.ok(hud.mapFrame, 'the layout has no map band to centre the map in');
  assert.ok(Math.abs((drawn.x + drawn.w / 2) - (hud.mapFrame.x + hud.mapFrame.w / 2)) <= 1,
    'the drawn map is not centred horizontally inside its band');
  assert.ok(Math.abs((drawn.y + drawn.h / 2) - (hud.mapFrame.y + hud.mapFrame.h / 2)) <= 1,
    'the drawn map is not centred vertically inside its band');
  assert.ok(inside(drawn, hud.mapArea), 'the drawn map leaves the screen');
  const bands = mapBands({ viewport: PORTRAIT, mapRect: drawn });
  const area = (b) => b.w * b.h;
  const coverage = {};
  for (const [name, band] of Object.entries(bands)) {
    // D-006: the map's band is chrome too. It is the region that covers the space the fit leaves between
    // the panels and the map, so a screen without it is a screen with the old background band in it.
    const covered = [...PANELS, 'mapArea'].reduce((sum, panelName) => sum + shared(hud.panels[panelName], band), 0);
    coverage[name] = covered / area(band);
  }

  // D-006: the gap the toast leaves at the bottom of the right column is deliberate, and bounded here so a
  // future change that grows it fails this test instead of riding the lowered coverage below.
  const big = layoutHud({ viewport: { width: 393, height: 852 }, rows: 2, mapRect: fitted({ width: 393, height: 852 }) });
  const columnGap = big.panels.toast.y - bottom(big.panels.leaderboard);
  assert.ok(columnGap > 0 && columnGap <= 56,
    `at 393x852 the right column's gap is ${columnGap}px, above the 56px D-006 names`);
  const small = layoutHud({ viewport: { width: 360, height: 800 }, rows: 2, mapRect: fitted({ width: 360, height: 800 }) });
  const smallGap = small.panels.toast.y - bottom(small.panels.leaderboard);
  assert.ok(smallGap > 0 && smallGap <= 41,
    `at 360x800 the right column's gap is ${smallGap}px, above the 41px D-006 names`);

  // 87% rather than 90%: D-006 names the 55.8px the toast's own height leaves uncovered in the top band, so
  // the band is 87.8% covered by design. Every other band still has to clear 90%.
  assert.ok(coverage.top >= 0.87, `the top band is only ${(coverage.top * 100).toFixed(1)}% covered`);
  assert.ok(bottom(hud.panels.card) <= bottom(bands.top) + 1e-9, 'the card leaves the top band');
  assert.ok(bottom(hud.panels.toast) <= bottom(bands.top) + 1e-9, 'the toast leaves the top band');
  assert.ok(bottom(hud.panels.leaderboard) <= hud.panels.toast.y, 'the leaderboard is not above the toast');
  assert.ok(area(bands.left) < 2000 && area(bands.right) < 2000,
    `a side band is ${area(bands.left)} and ${area(bands.right)} square pixels, at or above the 2000-pixel threshold`);

  // A2's other half: the set named in the decision file is exactly the set that is not covered.
  const decision = readFileSync(join(root, 'loop/tasks/T-007-portrait-hud/decisions/D-003-the-band-that-stays-open.md'), 'utf8');
  const line = decision.match(/^Bands named:\s*(.*)$/m);
  assert.ok(line, 'D-003 carries no "Bands named:" line');
  const named = new Set(line[1].split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
  const open = new Set(Object.keys(bands)
    .filter((name) => area(bands[name]) >= 2000 && coverage[name] < 0.9));
  assert.deepEqual([...named].sort(), [...open].sort(),
    `D-003 names ${[...named].join(', ') || 'nothing'} and ${[...open].join(', ') || 'nothing'} is not covered`);
});

test('A3: the map is drawn at the rectangle the fit returns, and the no-rectangle fallback is T-003\'s', () => {
  const svg = demoScreen({ ...demoWorld(DEMO), viewport: PORTRAIT });
  const group = svg.match(/<svg[^>]*data-map="1">([\s\S]*?)<\/svg>/);
  assert.ok(group, 'the page has no map group to measure');
  const xs = [];
  const ys = [];
  for (const match of group[1].matchAll(/<polygon points="([^"]+)"/g)) {
    for (const pair of match[1].trim().split(' ')) {
      const [x, y] = pair.split(',').map(Number);
      xs.push(x);
      ys.push(y);
    }
  }
  assert.ok(xs.length > 6, `the map group draws ${xs.length} coordinates, too few to be tiles`);
  const drawn = {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(...xs) - Math.min(...xs),
    h: Math.max(...ys) - Math.min(...ys),
  };
  const rect = fitted(PORTRAIT);
  const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 0.02, `${what}: the page draws ${a}, the fit says ${b}`);
  near(drawn.x, rect.x, 'the drawn map\'s left edge');
  near(drawn.y, rect.y, 'the drawn map\'s top edge');
  near(drawn.w, rect.w, 'the drawn map\'s width');
  near(drawn.h, rect.h, 'the drawn map\'s height');

  assert.deepEqual(layoutHud({ viewport: PORTRAIT, resources: RESOURCE_ROWS }).panels, T003_PORTRAIT,
    'a layout given no rectangle does not fall back to T-003\'s portrait arrangement');
});

/* ----------------------------------------------------------------------------------- O-1
 *
 * The panels' contents, not only their rectangles. Every box a panel lays out has to be inside
 * that panel, at the viewport the criteria name and at the one the review found the clipping on.
 */

/** Every box in a laid-out panel, wherever it sits in the panel's own tree. */
function allBoxes(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (['x', 'y', 'w', 'h'].every((field) => typeof node[field] === 'number')) out.push(node);
  for (const value of Object.values(node)) {
    if (value && typeof value === 'object') allBoxes(value, out);
  }
  return out;
}

/** Every box of every panel inside the panel that owns it. */
function assertContentsInside(hud, label) {  for (const name of PANELS) {
    const panel = hud.panels[name];
    const boxes = allBoxes(hud[name]);
    assert.ok(boxes.length > 0, `${label}: the ${name} lays out no boxes at all`);
    for (const box of boxes) {
      const within = box.x >= panel.x - 1e-6 && box.y >= panel.y - 1e-6
        && box.x + box.w <= panel.x + panel.w + 1e-6 && box.y + box.h <= panel.y + panel.h + 1e-6;
      assert.ok(within, `${label}: a box of the ${name} leaves its panel: ${JSON.stringify(box)} in ${JSON.stringify(panel)}`);
    }
  }
}

test('O-1: every box a panel lays out is inside that panel, at 390x844 with two and eight rows and at 375x667', () => {
  for (const viewport of [PORTRAIT, { width: 375, height: 667 }, { width: 320, height: 568 }]) {
    const mapRect = fitted(viewport);
    for (const rows of [2, 8]) {
      const label = `${viewport.width}x${viewport.height}, ${rows} rows`;
      const hud = layoutHud({ viewport, rows, mapRect, resources: RESOURCE_ROWS });
      assertContentsInside(hud, label);
      for (const name of PANELS) {
        const panel = hud.panels[name];
        assert.ok(inside(panel, { x: 0, y: 0, w: viewport.width, h: viewport.height }),
          `${label}: the ${name} leaves the viewport: ${JSON.stringify(panel)}`);
      }
      // Panel disjointness is asserted where it already held: 320x568 is a robustness case, and
      // T-003's own arrangement overlaps the card and the toast there, which is not this task's.
      if (viewport.width >= 375) {
        for (let i = 0; i < PANELS.length; i += 1) {
          for (let j = i + 1; j < PANELS.length; j += 1) {
            assert.equal(overlaps(hud.panels[PANELS[i]], hud.panels[PANELS[j]]), false,
              `${label}: ${PANELS[i]} overlaps ${PANELS[j]}`);
          }
        }
      }
    }
  }
});

test('O-1: a top band too short for the contents gets T-003\'s arrangement, not a clipped banded one', () => {
  // D-006 shrank the toast to the two lines it draws, so the band fits at 375x667 where it did not
  // before; the size that is genuinely too short for five rail buttons and the toast's two lines is
  // 320x568, and 390x844 is the control that proves the banded path is taken at all.
  for (const viewport of [{ width: 320, height: 568 }]) {
    const fallback = layoutHud({ viewport, resources: RESOURCE_ROWS });
    const withRect = layoutHud({ viewport, rows: 2, mapRect: fitted(viewport), resources: RESOURCE_ROWS });
    assert.deepEqual(withRect.panels, fallback.panels,
      `at ${viewport.width}x${viewport.height} a band too short for the contents did not fall back to T-003's arrangement`);
    assertContentsInside(withRect, `${viewport.width}x${viewport.height}, fallback`);
  }

  // The control case: the criterion viewport is banded, so the fallback above is a decision and not
  // a layout that never takes the banded path at all.
  const banded = layoutHud({ viewport: PORTRAIT, rows: 2, mapRect: fitted(PORTRAIT), resources: RESOURCE_ROWS });
  assert.notDeepEqual(banded.panels, layoutHud({ viewport: PORTRAIT, resources: RESOURCE_ROWS }).panels,
    '390x844 did not take the banded arrangement, so the fallback test proves nothing');
});

test('A4: no two boxes inside one panel overlap, at all three sizes', () => {
  // The check nothing had: the turn box ran 10px under the RESEARCH button at 360x800, drawn over by it, and
  // every existing test asked whether a box was inside its panel, not whether two boxes inside one panel kept
  // apart. Containment is skipped - a panel holds its own children, and a chip holds its own glyph and text.
  const sizes = [PORTRAIT, { width: 393, height: 852 }, { width: 360, height: 800 }, LANDSCAPE];
  // Strict containment only: a panel holds its own children and a chip holds its glyph, so those pairs are
  // skipped. Two boxes of the same size in the same place are NOT skipped - that is a box drawn twice.
  const contains = (a, b) => a.x <= b.x + 1e-6 && a.y <= b.y + 1e-6
    && a.x + a.w >= b.x + b.w - 1e-6 && a.y + a.h >= b.y + b.h - 1e-6
    && (a.w > b.w + 1e-6 || a.h > b.h + 1e-6);
  const intersects = (a, b) => a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6
    && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;
  for (const viewport of sizes) {
    const hud = layoutHud({ viewport, rows: 2, mapRect: fitted(viewport), resources: RESOURCE_ROWS });
    for (const name of PANELS) {
      // The hit rectangles are targets drawn on the controls they belong to, so they coincide with them by
      // design and are not part of what this check is about.
      const boxes = allBoxes({ ...hud[name], hits: null });
      for (let i = 0; i < boxes.length; i += 1) {
        for (let j = i + 1; j < boxes.length; j += 1) {
          const a = boxes[i];
          const b = boxes[j];
          if (contains(a, b) || contains(b, a)) continue;
          // A text box that fills its own container exactly is the same rect as the container; that is one
          // thing drawn once, not two boxes fighting for the same pixels.
          const sameRect = (p, q) => p.x === q.x && p.y === q.y && p.w === q.w && p.h === q.h;
          const isText = (box) => typeof box.size === 'number';
          if (isText(a) !== isText(b) && sameRect(a, b)) continue;
          assert.equal(intersects(a, b), false,
            `${viewport.width}x${viewport.height}: two boxes of the ${name} overlap: ${JSON.stringify(a)} and ${JSON.stringify(b)}`);
        }
      }
    }
  }
});

test('T-025 D-001: the banded portrait arrangement declines where it cannot hold the leaderboard\'s rows, and only there', () => {
  // Main's condition at 05:00 EET: the decline is visible in the record at the height where it happens, and it does not
  // happen at a height where the band still fits. If the threshold moves, one of these two lines fails.
  const cramped = layoutHud({ viewport: { width: 390, height: 844 }, rows: 8, mapRect: fitted({ width: 390, height: 844 }), resources: RESOURCE_ROWS });
  assert.equal(cramped.arrangement, 't003', 'at 390x844 with eight nations the banded arrangement did not decline');
  assert.ok(cramped.panels.leaderboard.h >= leaderboardContent(8) - 1,
    `the fallback gave the leaderboard ${cramped.panels.leaderboard.h} pixels, under the ${leaderboardContent(8)} its rows need`);

  const roomy = layoutHud({ viewport: { width: 390, height: 844 }, rows: 2, mapRect: fitted({ width: 390, height: 844 }), resources: RESOURCE_ROWS });
  assert.equal(roomy.arrangement, 'banded', 'at 390x844 with two nations the banded arrangement declined when it still fits');

  const tall = layoutHud({ viewport: { width: 393, height: 852 }, rows: 2, mapRect: fitted({ width: 393, height: 852 }), resources: RESOURCE_ROWS });
  assert.equal(tall.arrangement, 'banded', 'at 393x852 with two nations the banded arrangement declined when it still fits');
});

test('T-025 A8: the card gains exactly the army row and the rail pays exactly it, so the map frame cannot move', () => {
  // Main's ruling at 05:10 EET on 2026-12-08 (Option 1a): the card grows by exactly 14, the rail shrinks by exactly 14,
  // and the map frame stays byte-identical. The three numbers are asserted here rather than described, so a later change
  // that pays the row from somewhere else fails instead of drifting.
  const viewport = { width: 844, height: 390 };
  const hud = layoutHud({ viewport, resources: RESOURCE_ROWS });
  const shareH = Math.round(SHARES.card[1] * viewport.height);
  const railWithoutRow = (viewport.height - shareH) - GAP - (hud.strip.h + GAP);

  assert.equal(hud.card.h - shareH, CARD_ARMY_ROW,
    `the card is ${hud.card.h - shareH} pixels taller than its share, not the ${CARD_ARMY_ROW} the army row costs`);
  assert.equal(hud.card.y + hud.card.h, viewport.height, 'the card is no longer anchored to the bottom edge');
  assert.equal(hud.rail.y, hud.strip.h + GAP, 'the rail moved off the strip, so the row was not paid from its foot');
  assert.equal(railWithoutRow - hud.rail.h, CARD_ARMY_ROW,
    `the rail gave up ${railWithoutRow - hud.rail.h} pixels, not the ${CARD_ARMY_ROW} the card gained`);
  assert.equal(hud.card.h + hud.rail.h, shareH + railWithoutRow,
    'the card and the rail no longer share the column between them, so something else changed height as well');
});
