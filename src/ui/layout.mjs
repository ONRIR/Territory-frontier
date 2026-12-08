/**
 * The screen's geometry (A1, A2, A3, A9, A10, A11).
 *
 * One function, one viewport in, every rectangle out: the seven panels, the map area, the boxes
 * inside each panel, and a hit rectangle for every interactive element. Nothing here reads a
 * snapshot, so the layout is the same whatever the numbers say, and nothing here draws.
 *
 * Two rules, not one table scaled (D-003):
 *
 * - **Landscape (844x390)** uses the mockup's shares directly, rounded to whole pixels.
 * - **Portrait (390x844)** applies the same shares with a per-panel minimum from `MINIMUMS` and a
 *   strip that wraps into two rows, because 11.8% of 390 is 46 pixels and an eight-row
 *   leaderboard with a swatch, a name and a value does not live in 46 pixels.
 *
 * T-007 adds a third, and it takes precedence in portrait: given the rectangle the map is drawn at
 * (`fittedMapRect`), the layout arranges into the bands that rectangle leaves (`mapBands`), so the
 * chrome sits in the space the contain-fit leaves instead of over the map, and the leaderboard is
 * as tall as its rows need (D-001, D-002). A layout given no rectangle falls back to the
 * arrangement above, which is what the adversarial sweep measures.
 *
 * The map area is the viewport, by definition (D-002): the map is fitted to the whole screen and
 * the panels float over it on opaque fills.
 *
 * ## Type sizes
 *
 * Every text box carries its `size`, and no box is smaller than `MIN_TYPE`. The strip is 7.7% of
 * 390 pixels - 30 pixels - and has to hold a title, a turn indicator, six chips and three
 * labelled controls, so 8 is the floor that fits rather than a comfortable size: below it a label
 * stops being readable on a phone, and a layout can satisfy every rectangle test and still be
 * unreadable. `tests/unit/hud-layout.test.mjs` asserts the floor over every box this function
 * returns, and the page is rendered and looked at before the code round is submitted.
 */

import { mapBounds } from '../render/layout.mjs';
import { ACTION_ENTRIES, BUILD_BUTTONS, RAIL_BUTTONS } from './snapshot.mjs';
import { widthOf } from './text-width.mjs';
import { UNIT_TYPE_NAMES } from '../core/army.mjs';

export const PAD = 6;
export const GAP = 6;
export const MIN_TYPE = 8;

/** The mockup's shares, measured from the 1440x810 source (task.md). */
export const SHARES = Object.freeze({
  // T-017b (D-001): the mockup's 7.7% was one row of 30 at 390. The send control needs a row of its own, so the
  // strip is two rows - 15.4%, 60 pixels at 390 - and the panels below pay the 30 pixels. See `STRIP` below.
  strip: 0.154,
  rail: 0.042,
  leaderboard: Object.freeze([0.118, 0.30]),
  actionBar: Object.freeze([0.35, 0.086]),
  minimap: Object.freeze([0.125, 0.136]),
  card: Object.freeze([0.22, 0.25]),
  toast: Object.freeze([0.20, 0.06]),
});

/**
 * The portrait floors, one per panel, with the reason each number is what it is. Landscape does
 * not use these: its shares already fit.
 */
export const MINIMUMS = Object.freeze({
  /** A rail button needs a 16-pixel glyph and a label, so the rail cannot be narrower than 28. */
  rail: 28,
  /** Eight rows of swatch, name and value: 8 pixels of swatch plus ~50 of name needs 128 wide. */
  leaderboard: Object.freeze([128, 142]),
  /** Five entries with a glyph and a label, in one row across 390 pixels: 320 leaves 55 each. */
  actionBar: Object.freeze([320, 44]),
  /** A readable minimap frame: 140 by 80 is the smallest that is not a smudge. */
  minimap: Object.freeze([140, 80]),
  /** Five fields and five build buttons need 160 by 170; less and the buttons lose their labels. */
  card: Object.freeze([160, 170]),
  /** A title and a detail line, side by side: 180 by 26 is two lines of 8-pixel type. */
  toast: Object.freeze([180, 26]),
});

/**
 * The leaderboard's own metrics, in one place because two decisions use them (D-001): the height
 * the panel's rows need, and the row height that shares it. `row` is the height at which eight rows
 * fill the mockup's 30% share - 8x27 plus the gaps, the title and the padding is 252 against the
 * 253 that 30% of 844 gives - which is why the panel T-003 has today is exactly an eight-row panel.
 */
export const LEADERBOARD = Object.freeze({ pad: 4, title: 12, gap: 2, row: 27, maxRows: 8 });

/**
 * What a panel's own contents need, where the declared `MINIMUMS` are a design floor rather than a
 * measurement (O-1). The toast is the one that bites: `layoutToast` draws a 12-pixel title and, 2
 * below it, a 14-pixel detail line inside 6 pixels of padding top and bottom, so its two lines need
 * 40 and a 26-pixel toast clips the second one. The cap that leaves the toast its room uses this.
 */
export const CONTENT_MINIMUMS = Object.freeze({ toast: 6 + 12 + 2 + 14 + 6 });

/**
 * The card's army row (T-025's A8, Main's ruling of 05:10 on 2026-12-08): the card grows by exactly this much so it can
 * carry the army's own gold and the count per unit type, and the rail - which is derived from the card's top edge -
 * gives up exactly the same 14 pixels. The map frame does not move: in landscape the camera is fitted to the whole
 * viewport and the panels are drawn over it, so the card's height never reaches the frame. Both numbers are asserted in
 * `tests/unit/hud-layout.test.mjs`, and the map frame is asserted byte-identical, so this cannot drift into "the frame
 * may change".
 */
export const CARD_ARMY_ROW = 14;

/** One strip row: 30 pixels is 7.7% of 390, and two rows are what portrait gives the strip. */
const ROW_H = 30;

/**
 * The strip's geometry (T-017b's D-001): how many rows it has and where its height comes from.
 *
 * Landscape takes its height from the share, portrait from a row count, exactly as before; the change is that each
 * geometry now carries **one more row than it did**, and the last row is the send control's. Nothing that existed
 * shrinks: `controlH` stays 20 for research, diplomacy and more, the chips keep their 22 pixels, and the price is 30
 * pixels taken from the panels below in each orientation.
 *
 * `base` is the strip as it was before this task, kept so A3's diff can be taken as a drawing compared with a
 * drawing: `layoutHud({ ..., strip: STRIP.base })` draws the base-commit geometry from the current code, which is
 * what makes "the drawing differs only in the send control and the strip row it occupies" a checkable claim rather
 * than a claim about a diff nobody can produce twice.
 */
export const STRIP = Object.freeze({
  rowH: ROW_H,
  // T-025: the bar carries nine rows, so the strip gains a second chip row - 90 pixels at 844x390, 90/390 = 0.2308,
  // and four rows at 393x852, 120/852 = 0.1408. The send control keeps the last row it owns at both viewports.
  landscape: Object.freeze({ share: 0.2308, rows: 3 }),
  portrait: Object.freeze({ rows: 4 }),
  base: Object.freeze({
    rowH: ROW_H,
    landscape: Object.freeze({ share: 0.077, rows: 1 }),
    portrait: Object.freeze({ rows: 2 }),
  }),
});

const TITLE_W = 104;
const TURN_W = 62;
const CHEVRON_W = 12;
const CONTROL_W = 58;
const CONTROL_GAP = 6;
const CHIP_GAP = 5;
const CHIP_GLYPH = 12;

const px = Math.round;
const box = (x, y, w, h) => ({ x, y, w, h });

/** A text box: a rectangle plus the type size it is drawn at. */
function textBox(b, size) {
  return { ...b, size };
}

/** A box inside a chip: the glyph, the label, the value and the delta, in that order. */
function chipBoxes(chip) {
  const glyph = box(chip.x + 3, chip.y + 5, CHIP_GLYPH, CHIP_GLYPH);
  const textX = chip.x + 3 + CHIP_GLYPH + 3;
  const labelW = chip.x + chip.w - 3 - textX;
  const valueW = Math.max(12, Math.round(labelW * 0.55));
  const valueY = chip.y + 11;
  return {
    glyph,
    label: textBox(box(textX, chip.y + 2, labelW, 8), 8),
    value: textBox(box(textX, valueY, valueW, 9), 9),
    delta: textBox(box(textX + valueW + 2, valueY, labelW - valueW - 2, 9), 8),
  };
}

function landscapePanels(vw, vh, geometry = STRIP) {
  const stripH = px(geometry.landscape.share * vh);
  const railW = px(SHARES.rail * vw);
  const leadW = px(SHARES.leaderboard[0] * vw);
  const leadH = px(SHARES.leaderboard[1] * vh);
  const actW = px(SHARES.actionBar[0] * vw);
  const actH = px(SHARES.actionBar[1] * vh);
  const miniW = px(SHARES.minimap[0] * vw);
  const miniH = px(SHARES.minimap[1] * vh);
  const cardW = px(SHARES.card[0] * vw);
  // T-025 A8: the army row's 14 pixels are on top of the share, and the rail below pays them (its height is
  // `card.y - GAP - (stripH + GAP)`). The base geometry is the base commit's drawing, so it keeps the card it had: A3's
  // golden is compared byte for byte against it, and a row that never existed at that commit cannot appear in it.
  const cardH = px(SHARES.card[1] * vh) + (geometry === STRIP.base ? 0 : CARD_ARMY_ROW);
  const toastW = px(SHARES.toast[0] * vw);
  const toastH = px(SHARES.toast[1] * vh);

  const strip = box(0, 0, vw, stripH);
  const card = box(0, vh - cardH, cardW, cardH);
  const minimap = box(vw - miniW, vh - miniH, miniW, miniH);
  const actionBar = box(px((vw - actW) / 2), vh - actH, actW, actH);
  return {
    strip,
    rail: box(0, stripH + GAP, railW, card.y - GAP - (stripH + GAP)),
    leaderboard: box(vw - leadW, stripH + GAP, leadW, leadH),
    actionBar,
    minimap,
    card,
    toast: box(vw - toastW, minimap.y - GAP - toastH, toastW, toastH),
  };
}

/**
 * The rectangle the map is actually drawn at (O-1).
 *
 * The scene shifts the world by `viewport/2 - camera.center` and builds its polygons at
 * `{ size: camera.size }` (`src/render/scene.mjs`), so the drawn map is the map's bounds at that
 * size, shifted the same way. Taking the camera rather than fitting again is the point: the layout
 * and the drawing cannot disagree about where the map is, and nothing here changes the fit.
 */
export function fittedMapRect({ map, camera, viewport } = {}) {
  if (!map || !map.tiles) throw new Error('a fitted map rectangle needs a map');
  if (!camera || !camera.center || !(camera.size > 0)) {
    throw new Error(`a fitted map rectangle needs a camera with a centre and a positive size, got ${JSON.stringify(camera)}`);
  }
  if (!viewport || !(viewport.width > 0) || !(viewport.height > 0)) {
    throw new Error(`a fitted map rectangle needs a viewport with positive width and height, got ${JSON.stringify(viewport)}`);
  }
  const bounds = mapBounds(map, { size: camera.size, origin: { x: 0, y: 0 } });
  return {
    x: bounds.minX + (viewport.width / 2 - camera.center.x),
    y: bounds.minY + (viewport.height / 2 - camera.center.y),
    w: bounds.maxX - bounds.minX,
    h: bounds.maxY - bounds.minY,
  };
}

/**
 * The four bands the fitted map leaves: the viewport minus its rectangle (O-1, D-002).
 *
 * One definition, used by the layout that arranges into them and by the test that measures them,
 * so a band cannot mean two things.
 */
export function mapBands({ viewport, mapRect } = {}) {
  if (!viewport || !(viewport.width > 0) || !(viewport.height > 0)) {
    throw new Error(`bands need a viewport with positive width and height, got ${JSON.stringify(viewport)}`);
  }
  if (!mapRect || !(mapRect.w > 0) || !(mapRect.h > 0)) {
    throw new Error(`bands need the fitted map rectangle, got ${JSON.stringify(mapRect)}`);
  }
  const mapRight = mapRect.x + mapRect.w;
  const mapBottom = mapRect.y + mapRect.h;
  return {
    top: box(0, 0, viewport.width, Math.max(0, mapRect.y)),
    bottom: box(0, mapBottom, viewport.width, Math.max(0, viewport.height - mapBottom)),
    left: box(0, mapRect.y, Math.max(0, mapRect.x), mapRect.h),
    right: box(mapRight, mapRect.y, Math.max(0, viewport.width - mapRight), mapRect.h),
  };
}

/** The row count the layout will use: one to eight, whatever the caller passes (D-001). */
function clampRows(rows) {
  if (rows === undefined || rows === null) return LEADERBOARD.maxRows;
  const n = Math.floor(rows);
  if (!Number.isFinite(n)) throw new Error(`a leaderboard row count must be a finite number, got ${rows}`);
  return Math.min(Math.max(n, 1), LEADERBOARD.maxRows);
}

/** Every box a laid-out panel carries, wherever it sits in the panel's own tree (O-1). */
function boxesOf(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (['x', 'y', 'w', 'h'].every((field) => typeof node[field] === 'number')) out.push(node);
  for (const value of Object.values(node)) {
    if (value && typeof value === 'object') boxesOf(value, out);
  }
  return out;
}

/** Whether every box a panel lays out is inside that panel (O-1). */
function contentsFit(panels, laid) {
  return Object.keys(panels).every((name) => {
    const panel = panels[name];
    return boxesOf(laid[name]).every((box) => box.x >= panel.x - 1e-6 && box.y >= panel.y - 1e-6
      && box.x + box.w <= panel.x + panel.w + 1e-6 && box.y + box.h <= panel.y + panel.h + 1e-6);
  });
}

/** The height the leaderboard's title and `rows` rows need at the natural row height (D-001). */
export function leaderboardContent(rows) {
  const n = clampRows(rows);
  return LEADERBOARD.pad * 2 + LEADERBOARD.title + LEADERBOARD.gap
    + n * LEADERBOARD.row + (n - 1) * LEADERBOARD.gap;
}

function portraitPanels(vw, vh, geometry = STRIP) {
  const stripH = ROW_H * geometry.portrait.rows;
  const leadW = Math.max(px(SHARES.leaderboard[0] * vw), MINIMUMS.leaderboard[0]);
  const leadH = Math.max(px(SHARES.leaderboard[1] * vh), MINIMUMS.leaderboard[1]);
  const actW = Math.min(Math.max(px(SHARES.actionBar[0] * vw), MINIMUMS.actionBar[0]), vw - GAP * 2);
  const actH = Math.max(px(SHARES.actionBar[1] * vh), MINIMUMS.actionBar[1]);
  const miniW = Math.max(px(SHARES.minimap[0] * vw), MINIMUMS.minimap[0]);
  const miniH = Math.max(px(SHARES.minimap[1] * vh), MINIMUMS.minimap[1]);
  const cardW = Math.max(px(SHARES.card[0] * vw), MINIMUMS.card[0]);
  const cardH = Math.max(px(SHARES.card[1] * vh), MINIMUMS.card[1]) + (geometry === STRIP.base ? 0 : CARD_ARMY_ROW);
  const toastW = Math.max(px(SHARES.toast[0] * vw), MINIMUMS.toast[0]);
  const toastH = Math.max(px(SHARES.toast[1] * vh), MINIMUMS.toast[1]);

  const actionBar = box(px((vw - actW) / 2), vh - actH, actW, actH);
  const minimap = box(vw - miniW, actionBar.y - GAP - miniH, miniW, miniH);
  const card = box(0, actionBar.y - GAP - cardH, cardW, cardH);
  return {
    strip: box(0, 0, vw, stripH),
    rail: box(0, stripH + GAP, Math.max(px(SHARES.rail * vw), MINIMUMS.rail), card.y - GAP - (stripH + GAP)),
    leaderboard: box(vw - leadW, stripH + GAP, leadW, leadH),
    actionBar,
    minimap,
    card,
    toast: box(vw - toastW, minimap.y - GAP - toastH, toastW, toastH),
  };
}

/**
 * The portrait arrangement the fitted map rectangle decides (D-002): the top band holds the strip,
 * the rail, the card, the leaderboard and the toast, and the bottom band keeps the minimap and the
 * action bar exactly where T-003 put them. Every rectangle is derived from the band's own height and
 * the panel minimums, so there is no 390x844 number in here.
 *
 * When the band cannot hold the leaderboard's floor, the cap wins and the leaderboard is shorter:
 * a small band gets a short panel, never an overlap.
 */
function bandedPortraitPanels({ vw, vh, mapRect, rows, geometry = STRIP }) {
  const stripH = ROW_H * geometry.portrait.rows;
  const bands = mapBands({ viewport: { width: vw, height: vh }, mapRect });
  const railW = Math.max(px(SHARES.rail * vw), MINIMUMS.rail);
  const rightW = Math.max(MINIMUMS.leaderboard[0], MINIMUMS.toast[0]);
  const innerY = stripH + GAP;
  const innerH = Math.max(0, bands.top.h - innerY);
  const cap = Math.max(0, innerH - GAP - CONTENT_MINIMUMS.toast);
  const leadH = Math.min(Math.max(leaderboardContent(rows), MINIMUMS.leaderboard[1]), cap);
  const actW = Math.min(Math.max(px(SHARES.actionBar[0] * vw), MINIMUMS.actionBar[0]), vw - GAP * 2);
  const actH = Math.max(px(SHARES.actionBar[1] * vh), MINIMUMS.actionBar[1]);
  const miniW = Math.max(px(SHARES.minimap[0] * vw), MINIMUMS.minimap[0]);
  const miniH = Math.max(px(SHARES.minimap[1] * vh), MINIMUMS.minimap[1]);
  const actionBar = box(px((vw - actW) / 2), vh - actH, actW, actH);
  const minimap = box(vw - miniW, actionBar.y - GAP - miniH, miniW, miniH);
  const strip = box(0, 0, vw, stripH);
  const rail = box(0, innerY, railW, innerH);
  const card = box(railW + GAP, innerY, Math.max(0, vw - railW - GAP * 2 - rightW), innerH);
  const leaderboard = box(vw - rightW, innerY, rightW, leadH);
  // D-006: the toast is transient, so it holds no band open. It sizes to the two lines it draws and
  // sits on the band's bottom edge, next to the map frame, rather than stretching to fill the column.
  const toastH = CONTENT_MINIMUMS.toast;
  const toast = box(vw - rightW, innerY + innerH - toastH, rightW, toastH);
  // D-006: the map band is a region of the screen with its own surface, like every other one. Its top
  // edge is the lowest edge of the panels above it, so it starts where they stop rather than at the
  // map's own top - the map is centred inside it, and the slack the fit leaves becomes its padding.
  const panelsBottom = Math.max(rail.y + rail.h, card.y + card.h, leaderboard.y + leaderboard.h, toast.y + toast.h);
  return {
    strip,
    rail,
    card,
    leaderboard,
    toast,
    minimap,
    actionBar,
    mapArea: box(0, panelsBottom + GAP, vw, Math.max(0, minimap.y - GAP - (panelsBottom + GAP))),
  };
}

/**
 * The strip: title, turn indicator, six chips and three controls in the first rows (D-005), and the send control in
 * the last row (T-017b's D-001). `rows` is the geometry's own row count, so the base geometry lays out exactly what
 * it laid out before.
 */
function layoutStrip({
  panel, orientation, rows, send = false, resources = [],
}) {
  const rowH = panel.h / rows;
  const controlsW = CONTROL_W * 3 + CONTROL_GAP * 2;
  const title = textBox(box(panel.x + PAD, panel.y, TITLE_W, rowH), orientation === 'landscape' ? 9 : 10);

  const turnX = title.x + TITLE_W + GAP;
  const controlY = panel.y + 5;
  const controlH = rowH - 10;
  const controlsX = panel.x + panel.w - PAD - controlsW;
  // A control drawn over a control is worse than a control that is not there: at 360 the turn box's own width
  // runs under the RESEARCH button, so the box is clamped to the room the controls leave and the chevrons are
  // dropped when they no longer fit. They leave with the turn counter at the visual stage, so nothing is lost.
  const turnW = Math.max(0, Math.min(TURN_W, controlsX - GAP - turnX));
  const turn = box(turnX, panel.y, turnW, rowH);
  const chevronsFit = turnW === TURN_W;
  const labelW = chevronsFit ? TURN_W - CHEVRON_W * 2 : turnW;
  const chevronH = 18;
  const chevronY = turn.y + px((rowH - chevronH) / 2);
  const nextTurn = chevronsFit ? [
    box(turn.x + labelW, chevronY, CHEVRON_W, chevronH),
    box(turn.x + labelW + CHEVRON_W, chevronY, CHEVRON_W, chevronH),
  ] : [];

  const controls = ['research', 'diplomacy', 'more'].map((id, index) => ({
    id,
    box: box(controlsX + index * (CONTROL_W + CONTROL_GAP), controlY, CONTROL_W, controlH),
  }));

  // T-025 (A-102 point 2): the row set is an input, exactly as `rows` and the strip geometry are. The layout lays out
  // the chips it is given and never decides how many there are, so the six-chip fixture that reproduces T-017b's golden
  // draws through this same path as the shipped nine-row bar. The chip rows come from the geometry's own rows: the
  // strip's rows less the send control's row and, in portrait, less the title/turn row.
  const chipRows = Math.max(1, rows - (send ? 1 : 0) - (orientation === 'portrait' ? 1 : 0));
  const perRow = Math.max(1, Math.ceil(resources.length / chipRows));
  const firstRowY = orientation === 'landscape' ? panel.y : panel.y + ROW_H;
  const chips = [];
  for (let index = 0; index < resources.length; index += 1) {
    const rowIndex = Math.floor(index / perRow);
    const column = index % perRow;
    const inThisRow = Math.min(perRow, resources.length - rowIndex * perRow);
    const besideControls = orientation === 'landscape' && rowIndex === 0;
    const left = besideControls ? turnX + turnW + GAP : panel.x + PAD;
    const right = besideControls ? controlsX - GAP : panel.x + panel.w - PAD;
    const chipW = Math.floor((right - left - CHIP_GAP * (inThisRow - 1)) / inThisRow);
    const chip = box(left + column * (chipW + CHIP_GAP), firstRowY + rowIndex * ROW_H + 4, chipW, rowH - 8);
    chips.push({ ...chip, ...chipBoxes(chip) });
  }

  // T-017b's D-001: the send control has the strip's last row to itself, full width inside the padding, so it cannot
  // be squeezed by the title, the turn box or the chips whatever the viewport is. Its box is derived from the row it
  // owns, which is what keeps it inside the strip's own bounds at 360 as well as at 844.
  const sendBox = send
    ? box(panel.x + PAD, panel.y + rowH * (rows - 1) + 5, panel.w - PAD * 2, rowH - 10)
    : null;

  return {
    ...panel,
    rows,
    title,
    turn: { ...turn, label: textBox(box(turn.x, turn.y, labelW, rowH), 8), nextTurn },
    chips,
    controls,
    send: sendBox ? { id: 'send', box: sendBox } : null,
    hits: [
      ...nextTurn.map((b, index) => ({ id: index === 0 ? 'turn-prev' : 'turn-next', ...b })),
      ...controls.map((control) => ({ id: `control-${control.id}`, ...control.box })),
      ...(sendBox ? [{ id: 'action-send', ...sendBox }] : []),
    ],
  };
}

/**
 * The nation card: a swatch and a name, four fields, the army row and five build buttons (A6, D-008, T-025's A8).
 *
 * The army row is one 12-pixel band that carries the gold the army alone costs (`armyUpkeep`) and one count per unit
 * type. Its labels are the type's own first three letters, upper-cased, because the type names are the engine's and this
 * file must not spell any of them out (A2).
 */
function layoutCard({ panel, orientation, armyRow = true }) {
  const inner = box(panel.x + PAD, panel.y + PAD, panel.w - PAD * 2, panel.h - PAD * 2);
  const ids = ['population', 'incomePerTurn', 'army', 'upkeep'];
  const fields = [];
  const buttons = [];
  // The engine names eight unit types. Eight cells in this band are ten pixels each and unreadable, so the band holds
  // four: the drawing fills them with the types the nation actually has, in the engine's order, and the last one carries
  // `+N` when there are more. The layout stays independent of the army - four boxes, whatever the state - so the
  // geometry a test measures does not move when a unit is recruited.
  const ARMY_CELLS = 4;
  const typeLabel = (type) => String(type).toUpperCase().slice(0, 3);
  const armyCells = (x, y, w) => Array.from({ length: ARMY_CELLS }, (_, index) => {
    const cellW = Math.floor(w / ARMY_CELLS);
    const cellX = x + index * cellW;
    return {
      slot: index,
      labelBox: textBox(box(cellX, y, Math.max(0, cellW - 8), 12), 8),
      valueBox: textBox(box(cellX + cellW - 8, y, 8, 12), 8),
    };
  });

  if (orientation === 'landscape') {
    const swatch = box(inner.x, inner.y + 2, 8, 8);
    const title = textBox(box(inner.x + 12, inner.y, inner.w - 12, 12), 9);
    const cellW = Math.floor((inner.w - GAP) / 2);
    ids.forEach((id, index) => {
      const cx = inner.x + (index % 2) * (cellW + GAP);
      const cy = inner.y + 14 + Math.floor(index / 2) * 16;
      fields.push({
        id,
        label: textBox(box(cx, cy, 52, 14), 8),
        value: textBox(box(cx + 54, cy, cellW - 54, 14), 9),
      });
    });
    const rowOne = Math.floor((inner.w - GAP * 2) / 3);
    const rowTwo = Math.floor((inner.w - GAP) / 2);
    // The army band sits in the row T-025 bought, and the buttons move down by exactly that row.
    const armyY = inner.y + 46;
    const army = armyRow ? {
      cost: { label: textBox(box(inner.x, armyY, 52, 12), 8), value: textBox(box(inner.x + 54, armyY, 30, 12), 9) },
      types: armyCells(inner.x + 88, armyY, inner.w - 88),
    } : null;
    const yOne = inner.y + (armyRow ? 60 : 46);
    const yTwo = inner.y + (armyRow ? 82 : 68);
    for (let index = 0; index < 3; index += 1) {
      buttons.push({ slot: index, box: box(inner.x + index * (rowOne + GAP), yOne, rowOne, 18) });
    }
    for (let index = 0; index < 2; index += 1) {
      buttons.push({ slot: index + 3, box: box(inner.x + index * (rowTwo + GAP), yTwo, rowTwo, 18) });
    }
    return { ...panel, swatch, title, fields, buttons, army, hits: [] };
  }

  const swatch = box(inner.x, inner.y + 3, 10, 10);
  const title = textBox(box(inner.x + 14, inner.y, inner.w - 14, 14), 10);
  const rowOne = Math.floor((inner.w - GAP * 2) / 3);
  const rowTwo = Math.floor((inner.w - GAP) / 2);
  // D-006: the two button rows anchor to the card's bottom edge and the four field rows spread into
  // what is left, so a card given more room than its rows need has air between its rows instead of a
  // hole under the last one. The step is derived from the space, never a fixed 24, and it never goes
  // below the 24 the rows need: a short card keeps its rows legible and lets `contentsFit` decide.
  const yTwo = inner.y + inner.h - 20;
  const yOne = yTwo - GAP - 20;
  const firstField = inner.y + 16;
  // The army band keeps its own 12 pixels above the buttons, so the fields spread into what is left of the card.
  const armyY = yOne - GAP - 12;
  // Portrait's card is narrower than landscape's, so the cost pair gives up 14 pixels to the cells: at 52+30 the four
  // cells were seven pixels each and a three-letter label could not be read. At 44+22 they are twenty.
  const army = armyRow ? {
    cost: { label: textBox(box(inner.x, armyY, 44, 12), 8), value: textBox(box(inner.x + 46, armyY, 22, 12), 9) },
    types: armyCells(inner.x + 68, armyY, inner.w - 68),
  } : null;
  const lastField = (armyRow ? armyY : yOne - GAP) - GAP - 14;
  // T-025 A8: the floor is one row - 14 - rather than D-006's 24, because the army band now takes 12 pixels and a gap out
  // of the same column. A banded card has 19.2 pixels a row at 390x844 and 16.8 at 360x800; at the old floor the last
  // field ran under the band at both. Rows of 8-pixel type at 14 are legible and never overlap, and `contentsFit` still
  // declines a card that cannot hold them at all.
  const fieldStep = Math.max(14, (lastField - firstField) / (ids.length - 1));
  ids.forEach((id, index) => {
    const y = Math.round(firstField + fieldStep * index);
    fields.push({
      id,
      label: textBox(box(inner.x, y, 84, 14), 8),
      value: textBox(box(inner.x + 86, y, inner.w - 86, 14), 10),
    });
  });
  for (let index = 0; index < 3; index += 1) {
    buttons.push({ slot: index, box: box(inner.x + index * (rowOne + GAP), yOne, rowOne, 20) });
  }
  for (let index = 0; index < 2; index += 1) {
    buttons.push({ slot: index + 3, box: box(inner.x + index * (rowTwo + GAP), yTwo, rowTwo, 20) });
  }
  return { ...panel, swatch, title, fields, buttons, army, hits: [] };
}

/** The leaderboard: a title and one row box per row it will draw, up to eight (A5, D-001). */
function layoutLeaderboard({ panel, orientation, rows: count = LEADERBOARD.maxRows }) {
  const pad = LEADERBOARD.pad;
  const inner = box(panel.x + pad, panel.y + pad, panel.w - pad * 2, panel.h - pad * 2);
  const landscape = orientation === 'landscape';
  const titleH = landscape ? 10 : LEADERBOARD.title;
  const title = textBox(box(inner.x, inner.y, inner.w, titleH), landscape ? 8 : 9);
  const top = inner.y + titleH + 2;
  const gap = landscape ? 1 : LEADERBOARD.gap;
  // The rows share the panel's height (D-001): eight of them in the mockup's share, fewer in a
  // panel that is as tall as they need, so a shorter panel cannot leave a row-sized hole.
  const rows = landscape ? LEADERBOARD.maxRows : clampRows(count);
  const rowH = Math.floor((inner.y + inner.h - top - gap * (rows - 1)) / rows);
  const boxes = [];
  for (let index = 0; index < rows; index += 1) {
    const y = top + index * (rowH + gap);
    const rankW = landscape ? 8 : 10;
    const swatch = landscape ? 7 : 10;
    const valueW = landscape ? 26 : 36;
    const nameX = inner.x + rankW + swatch + 3;
    const nameW = inner.x + inner.w - valueW - 4 - nameX;
    boxes.push({
      rank: index + 1,
      box: box(inner.x, y, inner.w, rowH),
      rankBox: textBox(box(inner.x, y, rankW, rowH), landscape ? 8 : 9),
      swatch: box(inner.x + rankW + 1, y + Math.floor((rowH - swatch) / 2), swatch, swatch),
      name: textBox(box(nameX, y, nameW, rowH), landscape ? 8 : 9),
      value: textBox(box(inner.x + inner.w - valueW, y, valueW, rowH), landscape ? 8 : 9),
    });
  }
  return { ...panel, title, rows: boxes };
}

function layoutActionBar({ panel, orientation }) {
  const pad = orientation === 'landscape' ? 4 : 6;
  const inner = box(panel.x + pad, panel.y + pad, panel.w - pad * 2, panel.h - pad * 2);
  const gap = orientation === 'landscape' ? 6 : 8;
  const w = Math.floor((inner.w - gap * 4) / 5);
  const landscape = orientation === 'landscape';
  const entries = [];
  for (let index = 0; index < 5; index += 1) {
    const b = box(inner.x + index * (w + gap), inner.y, w, inner.h);
    const glyph = landscape ? 16 : 18;
    entries.push({
      slot: index,
      box: b,
      glyph: box(b.x + Math.floor((w - glyph) / 2), b.y + (landscape ? 2 : 2), glyph, glyph),
      label: textBox(box(b.x, b.y + (landscape ? 18 : 22), w, landscape ? 8 : 10), landscape ? 8 : 9),
    });
  }
  return { ...panel, entries };
}

function layoutRail({ panel, orientation }) {
  const pad = 3;
  const inner = box(panel.x + pad, panel.y + pad, panel.w - pad * 2, panel.h - pad * 2);
  const landscape = orientation === 'landscape';
  const gap = landscape ? 6 : 8;
  const h = Math.floor((inner.h - gap * 4) / 5);
  const glyph = landscape ? 15 : 16;
  const buttons = [];
  for (let index = 0; index < 5; index += 1) {
    const b = box(inner.x, inner.y + index * (h + gap), inner.w, h);
    // T-017b: the rail is 30 pixels shorter than it was, so a button that is short enough for its glyph to run into
    // its own label gives the glyph the room the label leaves. Above that height the numbers are the base commit's,
    // which is what keeps the A3 golden identical.
    // T-025's D-001: the taller strip leaves the rail five rows that are too short for a glyph above a label at
    // 360x800, and the old numbers put the two in the same pixels. When the button is shorter than a stacked glyph and
    // label need, the glyph moves beside the label instead of above it - the same arrangement the card's build buttons
    // use - so nothing overlaps at any height. At the heights the base geometry draws, the numbers are unchanged, which
    // is what keeps T-017b's A3 golden byte-identical.
    const stacked = h >= (landscape ? 26 : 30);
    const glyphY = b.y + (landscape ? 6 : 8);
    const labelY = b.y + Math.min(landscape ? 24 : 29, h - (landscape ? 9 : 10));
    const glyphSize = Math.max(8, Math.min(glyph, labelY - glyphY));
    const sideGlyph = Math.max(8, Math.min(10, h - 2));
    // A-107 (Main, 2026-12-08, after the reviewer read the render): a glyph beside the label is only honest while the
    // label still gets its own measured width. At 393x852 this arrangement left MAP, ARMY, NAVY, BUILD and STATS at
    // textLength 3.00 - five words squeezed into three pixels - and no assertion saw it, because the box was a number
    // and nobody had looked at what was drawn in it. The rule: if the label cannot have its measured width beside the
    // glyph, the glyph is dropped and the label takes the button's full inner width. Degrading to the label is honest;
    // squeezing the word to fit the picture is not.
    const labelW = widthOf(RAIL_BUTTONS[index].label, 8);
    const sideLabelW = Math.max(0, inner.w - (9 + sideGlyph));
    const beside = !stacked && sideLabelW >= labelW;
    buttons.push({
      slot: index,
      box: b,
      glyph: stacked
        ? box(b.x + Math.floor((inner.w - glyphSize) / 2), glyphY, glyphSize, glyphSize)
        : beside
          ? box(b.x + 3, b.y + Math.floor((h - sideGlyph) / 2), sideGlyph, sideGlyph)
          : null,
      // The label sits at 29 portrait / 24 landscape, and is pulled up when the button is shorter than that:
      // at 30 it hung out of its own button at 390x844 and at 360x800, which nothing checked until now.
      label: stacked
        ? textBox(box(b.x, labelY, inner.w, landscape ? 9 : 10), 8)
        : beside
          ? textBox(box(b.x + 6 + sideGlyph, b.y, sideLabelW, h), 8)
          : textBox(box(b.x + 1, b.y, Math.max(0, inner.w - 2), h), 8),
    });
  }
  return { ...panel, buttons };
}

function layoutMinimap({ panel, orientation }) {
  const pad = orientation === 'landscape' ? 4 : 6;
  const inner = box(panel.x + pad, panel.y + pad, panel.w - pad * 2, panel.h - pad * 2);
  const titleH = orientation === 'landscape' ? 9 : 12;
  return {
    ...panel,
    title: textBox(box(inner.x, inner.y, inner.w, titleH), 8),
    frame: box(inner.x, inner.y + titleH + 3, inner.w, inner.h - titleH - 3),
  };
}

function layoutToast({ panel, orientation }) {
  const pad = orientation === 'landscape' ? 4 : 6;
  const inner = box(panel.x + pad, panel.y + pad, panel.w - pad * 2, panel.h - pad * 2);
  const landscape = orientation === 'landscape';
  return {
    ...panel,
    title: textBox(box(inner.x, inner.y, inner.w, landscape ? 10 : 12), 8),
    detail: textBox(box(inner.x, inner.y + (landscape ? 10 : 14), inner.w, landscape ? 9 : 14), 8),
  };
}

/** One pass over the seven panels, from the rectangles to every box inside them. */
function layoutPanels({
  panels, orientation, rows, stripRows, send, resources, armyRow = true,
}) {
  return {
    strip: layoutStrip({
      panel: panels.strip, orientation, rows: stripRows, send, resources,
    }),
    card: layoutCard({ panel: panels.card, orientation, armyRow }),
    leaderboard: layoutLeaderboard({ panel: panels.leaderboard, orientation, rows }),
    actionBar: layoutActionBar({ panel: panels.actionBar, orientation }),
    rail: layoutRail({ panel: panels.rail, orientation }),
    minimap: layoutMinimap({ panel: panels.minimap, orientation }),
    toast: layoutToast({ panel: panels.toast, orientation }),
  };
}

/**
 * `{ viewport, rows, mapRect }` to every rectangle the screen uses.
 *
 * `rows` is the leaderboard's row count, clamped to one to eight (D-001). `mapRect` is the fitted
 * map rectangle (`fittedMapRect`); portrait arranges into the bands it leaves, and a layout given
 * none keeps T-003's arrangement.
 *
 * `strip` is the strip's geometry (`STRIP` by default, `STRIP.base` for the pre-T-017b drawing A3's diff is taken
 * against), and it is the only input that decides whether the send control's row exists.
 *
 * `panels` holds the seven rectangles and nothing else; the detailed layout of each panel (its
 * boxes, its hit rectangles) is the panel's own entry at the top level, so a caller can read
 * `hud.strip.chips[2].value` without walking through `panels`.
 */
export function layoutHud({
  viewport, rows, mapRect, strip: stripGeometry = STRIP, resources = [],
} = {}) {
  if (!viewport || !(viewport.width > 0) || !(viewport.height > 0)) {
    throw new Error(`a layout needs a viewport with positive width and height, got ${JSON.stringify(viewport)}`);
  }
  const vw = px(viewport.width);
  const vh = px(viewport.height);
  const orientation = vw >= vh ? 'landscape' : 'portrait';
  const count = clampRows(rows);
  // Portrait arranges into the bands the fitted map leaves when it is given the rectangle (O-1) and
  // the band can hold what the panels' own contents need (O-1 of the code round); otherwise - and
  // without a rectangle at all - it is T-003's arrangement, which is also what the adversarial sweep
  // measures. The check is on the contents themselves, not on a table of heights: a band that is too
  // short for five rail buttons or two toast lines falls back rather than drawing text over the map.
  const geometry = stripGeometry ?? STRIP;
  const stripRows = orientation === 'landscape' ? geometry.landscape.rows : geometry.portrait.rows;
  // The send row exists exactly when this geometry has the row the base commit did not have (T-017b's D-001).
  const send = geometry.landscape.rows !== STRIP.base.landscape.rows;
  // T-025 A8: the card's army row is part of the shipped card. The base geometry is the base commit's drawing, and A3's
  // golden is compared against it byte for byte, so that drawing keeps the card it had.
  const armyRow = geometry !== STRIP.base;
  let panels = orientation === 'landscape' ? landscapePanels(vw, vh, geometry) : portraitPanels(vw, vh, geometry);
  let laid = layoutPanels({
    panels, orientation, rows: LEADERBOARD.maxRows, stripRows, send, resources, armyRow,
  });
  let banded = false;
  if (orientation === 'portrait' && mapRect !== undefined && mapRect !== null) {
    const candidate = bandedPortraitPanels({
      vw, vh, mapRect, rows: count, geometry,
    });
    const candidateLaid = layoutPanels({
      panels: candidate, orientation, rows: count, stripRows, send, resources, armyRow,
    });
    // T-025's D-001: the four-row strip takes 30 pixels out of this band, and a banded arrangement that cannot give the
    // leaderboard its rows at LEADERBOARD.row is not a fit however cleanly its boxes sit inside their panels - eight
    // nations in sixteen-pixel rows is a number drawn over a legible one. Where it cannot, the arrangement declines and
    // the page takes T-003's composition, which has the room. Main's condition: the decline is asserted at the height
    // where it happens, and a threshold that moves fails a test rather than changing what the owner sees.
    const leaderboardHolds = candidate.leaderboard.h >= leaderboardContent(count) - 1e-6;
    if (contentsFit(candidate, candidateLaid) && leaderboardHolds) {
      panels = candidate;
      laid = candidateLaid;
      banded = true;
    }
  }
  // D-006: where the layout has no band for the map - the landscape arrangement, where the map already
  // fills the screen under the chrome, and T-003's fallback - the map band is the map's own rectangle.
  // The frame is then exactly the ground the map covers, so no panel and no pixel of the screen moves.
  if (mapRect !== undefined && mapRect !== null && panels.mapArea === undefined && (orientation === 'landscape' || banded)) {
    panels = { ...panels, mapArea: box(mapRect.x, mapRect.y, mapRect.w, mapRect.h) };
  }
  const mapFrame = panels.mapArea ?? null;
  // The map stays at the whole-board fit and is centred inside the band, so the fit is not touched and
  // the drawing moves the scene by this offset instead. Zero wherever the band is the map's own rect.
  const mapOffset = mapFrame && mapRect !== undefined && mapRect !== null
    ? {
      x: Math.round((mapFrame.x + (mapFrame.w - mapRect.w) / 2 - mapRect.x) * 1000) / 1000,
      y: Math.round((mapFrame.y + (mapFrame.h - mapRect.h) / 2 - mapRect.y) * 1000) / 1000,
    }
    : { x: 0, y: 0 };
  const { strip, card, leaderboard, actionBar, rail, minimap, toast } = laid;

  // T-014's O-11: every hit carries the panel it belongs to, so the drawing can say which panel a
  // box is in and A4's test can check the box against that panel's own rectangle instead of the
  // viewport's edges.
  const hits = [
    ...strip.hits.map((hit) => ({ ...hit, panel: 'strip' })),
    ...card.buttons.map((button) => ({ id: `build-${BUILD_BUTTONS[button.slot].id}`, ...button.box, panel: 'card' })),
    ...actionBar.entries.map((entry) => ({ id: `action-${ACTION_ENTRIES[entry.slot].id}`, ...entry.box, panel: 'actionBar' })),
    ...rail.buttons.map((button) => ({ id: `rail-${RAIL_BUTTONS[button.slot].id}`, ...button.box, panel: 'rail' })),
  ];

  return {
    viewport: { width: vw, height: vh },
    orientation,
    // T-025's D-001: which composition this hud is. `banded` is the portrait arrangement built around the fitted map's
    // bands, `t003` is the composition the screen falls back to when a band cannot hold its contents. Named here so a
    // test can assert the decline where it happens instead of inferring it from a height.
    arrangement: banded ? 'banded' : 't003',
    mapArea: { x: 0, y: 0, width: vw, height: vh },
    mapFrame,
    mapOffset,
    panels,
    strip,
    card,
    leaderboard,
    actionBar,
    rail,
    minimap,
    toast,
    hits,
  };
}
