/**
 * The screen as a string (A6, A7, A9, A10, A11).
 *
 * Everything the chrome draws is our own path data and our own palette (D-006): no image, no
 * embedded payload, no font file, no remote reference, and nothing traced from the mockup. Colours
 * are the terrain and player colours `src/render/palette.mjs` already defines, plus the four
 * surfaces declared below.
 *
 * Every string is a `<text>` element with `textLength` set to the width the layout gave it (D-001),
 * so a label cannot spill into its neighbour whatever font the viewer has, and every string a
 * panel carries is a drawn element a test can find by its content rather than a rectangle that
 * happens to sit in the right place.
 *
 * Deterministic: fixed attribute order, every number through `formatNumber`, no clock, no random,
 * no locale. The same viewport and snapshot are the same bytes (A7).
 */

import { formatNumber, toSvg } from '../render/svg.mjs';
import { fitText } from './text-width.mjs';
import { BACKGROUND } from '../render/scene.mjs';
import { formatDelta, formatValue } from './format.mjs';
import { ACTION_ENTRIES, BUILD_BUTTONS, RAIL_BUTTONS } from './snapshot.mjs';

/** The four surfaces the chrome adds to the render palette. Opaque: a panel is not a window. */
export const PANEL = '#101a22';
export const PANEL_STROKE = '#2b3d4c';
export const INK = '#e9f1f7';
export const DIM = '#93a8b8';
export const ACCENT = '#4fc3b4';
export const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

const esc = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

/**
 * An upper bound on a character's advance, in ems. The drawn width is `min(box width, this
 * estimate)`: a short string sits at its natural width instead of being stretched across its box,
 * and a long one is compressed into it. Either way `textLength` never exceeds the box, so D-001's
 * guarantee - a label cannot reach its neighbour, whatever font the viewer has - still holds.
 */
const ADVANCE = 0.62;

function fitWidth(content, box, size) {
  const natural = String(content).length * size * ADVANCE;
  return Math.min(box.w, Math.max(natural, size * 0.6));
}

/** A text element filling its box exactly, baseline centred in it. */
function text(content, box, options = {}) {
  const size = options.size ?? box.size ?? 8;
  const fill = options.fill ?? INK;
  const weight = options.weight ?? 500;
  const baseline = box.y + (box.h + size * 0.7) / 2;
  const extra = options.attrs ? ` ${options.attrs}` : '';
  return `<text x="${formatNumber(box.x)}" y="${formatNumber(baseline)}" font-family="${esc(FONT)}" font-size="${size}"`
    + ` font-weight="${weight}" fill="${esc(fill)}" textLength="${formatNumber(fitWidth(content, box, size))}" lengthAdjust="spacingAndGlyphs"${extra}>`
    + `${esc(content)}</text>`;
}

function rect(box, fill, options = {}) {
  const stroke = options.stroke ? ` stroke="${esc(options.stroke)}"` : '';
  const rx = options.rx === undefined ? '' : ` rx="${formatNumber(options.rx)}"`;
  const extra = options.attrs ? ` ${options.attrs}` : '';
  return `<rect x="${formatNumber(box.x)}" y="${formatNumber(box.y)}" width="${formatNumber(box.w)}" height="${formatNumber(box.h)}"`
    + ` fill="${esc(fill)}"${stroke}${rx}${extra}/>`;
}

function panel(box, name) {
  return rect(box, PANEL, { stroke: PANEL_STROKE, rx: 3, attrs: `data-panel="${esc(name)}"` });
}

/* ------------------------------------------------------------------ glyphs
 * Our own marks, each built from the box it sits in so it scales with the panel and cannot drift
 * from the layout. Nothing here is a trace of the mockup: they are polygons and arcs.
 */

const at = (b, fx, fy) => `${formatNumber(b.x + b.w * fx)},${formatNumber(b.y + b.h * fy)}`;

export const GLYPHS = {
  /** A ring: two concentric circles, the inner one cut out. */
  ring: (b) => `M ${at(b, 0.5, 0)} A 0.5 0.5 0 1 0 ${at(b, 0.5, 1)} A 0.5 0.5 0 1 0 ${at(b, 0.5, 0)} Z `
    + `M ${at(b, 0.5, 0.3)} A 0.2 0.2 0 1 1 ${at(b, 0.5, 0.7)} A 0.2 0.2 0 1 1 ${at(b, 0.5, 0.3)} Z`,
  /** A coin: a disc with a bar across it. */
  coin: (b) => `M ${at(b, 0.5, 0)} A 0.5 0.5 0 1 0 ${at(b, 0.5, 1)} A 0.5 0.5 0 1 0 ${at(b, 0.5, 0)} Z `
    + `M ${at(b, 0.15, 0.45)} L ${at(b, 0.85, 0.45)} L ${at(b, 0.85, 0.55)} L ${at(b, 0.15, 0.55)} Z`,
  /** A bolt. */
  bolt: (b) => `M ${at(b, 0.58, 0)} L ${at(b, 0.16, 0.58)} L ${at(b, 0.45, 0.58)} L ${at(b, 0.36, 1)} `
    + `L ${at(b, 0.84, 0.4)} L ${at(b, 0.52, 0.4)} Z`,
  /** A hull: a trapezoid with a keel line. */
  hull: (b) => `M ${at(b, 0, 0.3)} L ${at(b, 1, 0.3)} L ${at(b, 0.76, 0.86)} L ${at(b, 0.24, 0.86)} Z`,
  /** A sail: a triangle on a mast. */
  sail: (b) => `M ${at(b, 0.5, 0)} L ${at(b, 0.5, 0.8)} L ${at(b, 0.05, 0.8)} Z `
    + `M ${at(b, 0.58, 0.12)} L ${at(b, 0.58, 0.8)} L ${at(b, 0.95, 0.8)} Z`,
  /** A wing: two swept triangles. */
  wing: (b) => `M ${at(b, 0.5, 0.05)} L ${at(b, 0.1, 0.85)} L ${at(b, 0.5, 0.62)} Z `
    + `M ${at(b, 0.5, 0.05)} L ${at(b, 0.9, 0.85)} L ${at(b, 0.5, 0.62)} Z`,
  /** A shield. */
  shield: (b) => `M ${at(b, 0.5, 0)} L ${at(b, 0.95, 0.18)} L ${at(b, 0.95, 0.52)} `
    + `L ${at(b, 0.5, 1)} L ${at(b, 0.05, 0.52)} L ${at(b, 0.05, 0.18)} Z`,
  /** A chart: three bars. */
  chart: (b) => `M ${at(b, 0.05, 0.55)} L ${at(b, 0.28, 0.55)} L ${at(b, 0.28, 1)} L ${at(b, 0.05, 1)} Z `
    + `M ${at(b, 0.38, 0.3)} L ${at(b, 0.62, 0.3)} L ${at(b, 0.62, 1)} L ${at(b, 0.38, 1)} Z `
    + `M ${at(b, 0.72, 0.1)} L ${at(b, 0.95, 0.1)} L ${at(b, 0.95, 1)} L ${at(b, 0.72, 1)} Z`,
  /** A compass: a diamond with a needle. */
  compass: (b) => `M ${at(b, 0.5, 0)} L ${at(b, 1, 0.5)} L ${at(b, 0.5, 1)} L ${at(b, 0, 0.5)} Z `
    + `M ${at(b, 0.5, 0.24)} L ${at(b, 0.62, 0.5)} L ${at(b, 0.5, 0.76)} L ${at(b, 0.38, 0.5)} Z`,
  /** A gear: an octagon with a hole. */
  gear: (b) => `M ${at(b, 0.32, 0)} L ${at(b, 0.68, 0)} L ${at(b, 1, 0.32)} L ${at(b, 1, 0.68)} `
    + `L ${at(b, 0.68, 1)} L ${at(b, 0.32, 1)} L ${at(b, 0, 0.68)} L ${at(b, 0, 0.32)} Z `
    + `M ${at(b, 0.38, 0.38)} L ${at(b, 0.62, 0.38)} L ${at(b, 0.62, 0.62)} L ${at(b, 0.38, 0.62)} Z`,
  /** A pennant on a pole. */
  pennant: (b) => `M ${at(b, 0.12, 0)} L ${at(b, 0.12, 1)} L ${at(b, 0.24, 1)} L ${at(b, 0.24, 0.66)} `
    + `L ${at(b, 0.95, 0.46)} L ${at(b, 0.24, 0.26)} L ${at(b, 0.24, 0)} Z`,
  /** An arrow leaving the tile: the send control's glyph (T-017b). */
  send: (b) => `M ${at(b, 0.08, 0.4)} L ${at(b, 0.58, 0.4)} L ${at(b, 0.58, 0.12)} L ${at(b, 0.95, 0.5)} `
    + `L ${at(b, 0.58, 0.88)} L ${at(b, 0.58, 0.6)} L ${at(b, 0.08, 0.6)} Z`,
  /** A walled city: a block with crenellations. */
  city: (b) => `M ${at(b, 0.05, 0.35)} L ${at(b, 0.28, 0.35)} L ${at(b, 0.28, 0.2)} L ${at(b, 0.44, 0.2)} `
    + `L ${at(b, 0.44, 0.35)} L ${at(b, 0.62, 0.35)} L ${at(b, 0.62, 0.12)} L ${at(b, 0.95, 0.12)} `
    + `L ${at(b, 0.95, 1)} L ${at(b, 0.05, 1)} Z`,
  /* T-025: the seven shapes the bar's rows needed and the strip did not have. Same box, one path each, no new colour. */
  /** Two heads over a shoulder line: population. */
  people: (b) => `M ${at(b, 0.22, 0.34)} A 0.16 0.16 0 1 0 ${at(b, 0.22, 0.66)} A 0.16 0.16 0 1 0 ${at(b, 0.22, 0.34)} Z `
    + `M ${at(b, 0.58, 0.26)} A 0.13 0.13 0 1 0 ${at(b, 0.58, 0.52)} A 0.13 0.13 0 1 0 ${at(b, 0.58, 0.26)} Z `
    + `M ${at(b, 0.02, 1)} L ${at(b, 0.02, 0.84)} L ${at(b, 0.42, 0.84)} L ${at(b, 0.42, 1)} Z `
    + `M ${at(b, 0.44, 1)} L ${at(b, 0.44, 0.7)} L ${at(b, 0.74, 0.7)} L ${at(b, 0.74, 1)} Z`,
  /** An ear of wheat on a stalk: food. */
  grain: (b) => `M ${at(b, 0.48, 0.1)} L ${at(b, 0.56, 0.1)} L ${at(b, 0.56, 1)} L ${at(b, 0.48, 1)} Z `
    + `M ${at(b, 0.5, 0.2)} L ${at(b, 0.08, 0.36)} L ${at(b, 0.5, 0.5)} Z `
    + `M ${at(b, 0.54, 0.2)} L ${at(b, 0.96, 0.36)} L ${at(b, 0.54, 0.5)} Z `
    + `M ${at(b, 0.5, 0.52)} L ${at(b, 0.14, 0.66)} L ${at(b, 0.5, 0.78)} Z `
    + `M ${at(b, 0.54, 0.52)} L ${at(b, 0.9, 0.66)} L ${at(b, 0.54, 0.78)} Z`,
  /** A trapezoid ingot in three-quarter view: iron. */
  ingot: (b) => `M ${at(b, 0.16, 0.42)} L ${at(b, 0.84, 0.42)} L ${at(b, 1, 0.78)} L ${at(b, 0, 0.78)} Z `
    + `M ${at(b, 0.16, 0.42)} L ${at(b, 0.3, 0.18)} L ${at(b, 0.9, 0.18)} L ${at(b, 0.84, 0.42)} Z`,
  /** A faceted shard: minerals. */
  crystal: (b) => `M ${at(b, 0.5, 0)} L ${at(b, 0.92, 0.42)} L ${at(b, 0.62, 1)} L ${at(b, 0.38, 1)} L ${at(b, 0.08, 0.42)} Z `
    + `M ${at(b, 0.5, 0)} L ${at(b, 0.5, 1)}`,
  /** A barrel with two hoops: oil. */
  drum: (b) => `M ${at(b, 0.16, 0.06)} L ${at(b, 0.84, 0.06)} L ${at(b, 0.84, 0.94)} L ${at(b, 0.16, 0.94)} Z `
    + `M ${at(b, 0.16, 0.32)} L ${at(b, 0.84, 0.32)} L ${at(b, 0.84, 0.42)} L ${at(b, 0.16, 0.42)} Z `
    + `M ${at(b, 0.16, 0.6)} L ${at(b, 0.84, 0.6)} L ${at(b, 0.84, 0.7)} L ${at(b, 0.16, 0.7)} Z`,
  /** A trefoil: a nucleus with three petals around it, filled, so it reads at 12 pixels - uranium. The first version
   * drew two orbit rings as filled ellipses covering the box, and evenodd cancelled them into each other, leaving a
   * nucleus 1.2 pixels wide that read as a speck in the browser render at both sizes. */
  atom: (b) => `M ${at(b, 0.5, 0.36)} A 0.14 0.14 0 1 0 ${at(b, 0.5, 0.64)} A 0.14 0.14 0 1 0 ${at(b, 0.5, 0.36)} Z `
    + `M ${at(b, 0.5, 0)} L ${at(b, 0.35, 0.24)} L ${at(b, 0.65, 0.24)} Z `
    + `M ${at(b, 0.933, 0.75)} L ${at(b, 0.8, 0.5)} L ${at(b, 0.65, 0.76)} Z `
    + `M ${at(b, 0.067, 0.75)} L ${at(b, 0.35, 0.76)} L ${at(b, 0.2, 0.5)} Z`,
  /** A conical flask with a neck: research. */
  flask: (b) => `M ${at(b, 0.38, 0)} L ${at(b, 0.62, 0)} L ${at(b, 0.62, 0.36)} L ${at(b, 0.95, 0.9)} `
    + `L ${at(b, 0.95, 1)} L ${at(b, 0.05, 1)} L ${at(b, 0.05, 0.9)} L ${at(b, 0.38, 0.36)} Z`,
};

/** A chevron, drawn as a stroked polyline because that is what it is. */
function chevron(box, direction) {
  const x1 = direction === 'left' ? 0.72 : 0.28;
  const x2 = direction === 'left' ? 0.3 : 0.7;
  return `<path d="M ${at(box, x1, 0.12)} L ${at(box, x2, 0.5)} L ${at(box, x1, 0.88)}" fill="none"`
    + ` stroke="${esc(INK)}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`
    + ` data-glyph="chevron-${direction}"/>`;
}

function glyph(name, box, fill = ACCENT, extra = '') {
  const path = GLYPHS[name];
  if (!path) throw new Error(`no glyph named ${name}`);
  return `<path d="${path(box)}" fill="${esc(fill)}" fill-rule="evenodd" data-glyph="${esc(name)}"${extra}/>`;
}

/* ------------------------------------------------------------------ panels
 */

function drawStrip({ hud, snapshot }) {
  const { strip } = hud;
  const out = [panel(strip, 'strip')];
  out.push(text('TERRITORY FRONTIER', strip.title, { size: strip.title.size, weight: 700, attrs: 'data-field="title"' }));
  out.push(text(`TURN ${snapshot.turn}`, strip.turn.label, { size: strip.turn.label.size, weight: 600, fill: ACCENT, attrs: 'data-field="turn"' }));
  strip.turn.nextTurn.forEach((b, index) => {
    out.push(chevron(b, index === 0 ? 'left' : 'right'));
  });
  // T-025's A-103: the glyph travels with the row. There is no lookup by id here, because one id can draw two glyphs -
  // the shipped population row carries `people` while T-017b's golden carries `ring` - and a table keyed by id cannot
  // hold both.
  snapshot.resources.forEach((resource, index) => {
    const chip = strip.chips[index];
    if (!chip) throw new Error(`the strip has no box for resource ${resource.id}`);
    out.push(rect(chip, '#16232d', { stroke: PANEL_STROKE, rx: 2 }));
    out.push(glyph(resource.glyph, chip.glyph));
    out.push(text(resource.label, chip.label, { size: chip.label.size, fill: DIM, attrs: `data-resource="${esc(resource.id)}" data-part="label"` }));
    out.push(text(formatValue(resource.value), chip.value, { size: chip.value.size, weight: 700, attrs: `data-resource="${esc(resource.id)}" data-part="value"` }));
    // T-025's A4: the one stock carries no delta, so no delta is drawn for it. `formatDelta` refuses null, and a
    // rendered `0` would say the population produces nothing each turn rather than that it produces nothing to measure.
    if (resource.delta !== null && resource.delta !== undefined) {
      out.push(text(formatDelta(resource.delta), chip.delta, { size: chip.delta.size, fill: resource.delta < 0 ? '#e2827a' : ACCENT, attrs: `data-resource="${esc(resource.id)}" data-part="delta"` }));
    }
  });
  const controlGlyphs = { research: 'chart', diplomacy: 'pennant', more: 'gear' };
  const controlLabels = { research: 'RESEARCH', diplomacy: 'DIPLOMACY', more: 'MORE' };
  strip.controls.forEach((control) => {
    out.push(rect(control.box, '#1b2a35', { stroke: PANEL_STROKE, rx: 2 }));
    const g = { x: control.box.x + 4, y: control.box.y + 4, w: 12, h: 12 };
    out.push(glyph(controlGlyphs[control.id], g));
    out.push(text(controlLabels[control.id], { ...control.box, x: control.box.x + 18, w: control.box.w - 20, h: control.box.h, size: 8 }, { fill: INK, attrs: `data-control="${esc(control.id)}"` }));
  });
  // T-017b's D-001, D-002: the send control owns the strip's last row. It is drawn like the three controls above it
  // and carries its own id, so the press path is the one A1 tests rather than a second one for this button.
  if (strip.send) {
    const send = strip.send;
    out.push(rect(send.box, '#1b2a35', { stroke: PANEL_STROKE, rx: 2 }));
    out.push(glyph('send', {
      x: send.box.x + 4, y: send.box.y + 4, w: 12, h: 12,
    }));
    out.push(text('SEND', {
      ...send.box, x: send.box.x + 18, w: send.box.w - 20, h: send.box.h, size: 8,
    }, { weight: 700, attrs: 'data-control="send"' }));
  }
  return out.join('\n');
}

function drawLeaderboard({ hud, snapshot }) {
  const { leaderboard } = hud;
  const out = [panel(leaderboard, 'leaderboard')];
  out.push(text('NATIONS', leaderboard.title, { size: leaderboard.title.size, fill: DIM, weight: 700 }));
  const rows = leaderboard.rows.slice(0, Math.min(8, snapshot.nations.length));
  rows.forEach((row, index) => {
    const nation = snapshot.nations[index];
    out.push(`<g data-leaderboard-row="${row.rank}">`);
    out.push(text(String(nation.rank), row.rankBox, { size: row.rankBox.size, fill: DIM }));
    out.push(rect(row.swatch, nation.color, { rx: 1 }));
    out.push(text(nation.name, row.name, { size: row.name.size, weight: 600 }));
    out.push(text(formatValue(nation.value), row.value, { size: row.value.size, fill: ACCENT }));
    out.push('</g>');
  });
  return out.join('\n');
}

function drawCard({ hud, snapshot }) {
  const { card } = hud;
  const { selected } = snapshot;
  const out = [panel(card, 'card')];
  out.push(rect(card.swatch, selected.color, { rx: 1 }));
  out.push(text(selected.name, card.title, { size: card.title.size, weight: 700, attrs: 'data-field="name"' }));
  if (selected.building) {
    // A1: the building standing on the selected tile is named on the card.
    const half = { ...card.title, x: card.title.x + Math.floor(card.title.w / 2), w: Math.floor(card.title.w / 2), size: 8 };
    out.push(text(String(selected.building).toUpperCase(), half, { size: 8, weight: 600, fill: ACCENT, attrs: 'data-field="building"' }));
  }
  // T-014's D-003: the two PLACEHOLDER fields are gone. The card draws the nation's army and the upkeep it
  // pays, both from the state, because a number the model does not have must not be on the screen.
  const labels = {
    population: 'POPULATION', incomePerTurn: 'INCOME/TURN', army: 'ARMY', upkeep: 'UPKEEP',
  };
  const values = {
    population: formatValue(selected.population),
    incomePerTurn: formatDelta(selected.incomePerTurn),
    army: formatValue(selected.army),
    upkeep: formatValue(selected.upkeep),
  };
  // T-025's A8: the army's own gold, from `armyUpkeep`, and the count per unit type - not `nationUpkeep`, which
  // returns one combined number with no split. Drawn from the card's own boxes so the band cannot leave the panel.
  // The base geometry is the base commit's card and has no army row (`layoutCard`'s `armyRow`), so the drawing asks.
  if (card.army) {
  out.push(text('ARMY COST', card.army.cost.label, { size: 8, fill: DIM, attrs: 'data-field="armyCost"' }));
  out.push(text(formatValue(selected.armyUpkeep), card.army.cost.value, { size: 9, weight: 700, attrs: 'data-value-for="armyCost"' }));
  // The band lists the types the nation actually has, in the engine's order, and says how many it left out rather than
  // drawing four zeroes. `selected.armyByType` is the whole army by type, from the same records the ARMY total sums.
  const held = selected.armyByType.filter((entry) => entry.count > 0);
  const shown = held.slice(0, card.army.types.length);
  const rest = held.length - shown.length;
  card.army.types.forEach((cell, index) => {
    const entry = shown[index];
    if (index === card.army.types.length - 1 && rest > 0) {
      out.push(text(`+${rest}`, { ...cell.labelBox, x: cell.labelBox.x, w: cell.labelBox.w + 8 }, { size: 8, fill: DIM, attrs: 'data-army-more="1"' }));
      return;
    }
    if (!entry) return;
    out.push(text(String(entry.type).toUpperCase().slice(0, 3), cell.labelBox, { size: 8, fill: DIM, attrs: `data-army-label="${esc(entry.type)}"` }));
    out.push(text(formatValue(entry.count), cell.valueBox, { size: 8, weight: 700, attrs: `data-army-type="${esc(entry.type)}"` }));
  });
  }
  card.fields.forEach((field) => {
    out.push(text(labels[field.id], field.label, { size: field.label.size, fill: DIM, attrs: `data-field="${esc(field.id)}"` }));
    out.push(text(values[field.id], field.value, { size: field.value.size, weight: 700, attrs: `data-value-for="${esc(field.id)}"` }));
  });
  const buildGlyphs = ['city', 'gear', 'sail', 'shield', 'bolt'];
  card.buttons.forEach((button) => {
    const entry = BUILD_BUTTONS[button.slot];
    out.push(rect(button.box, '#1b2a35', { stroke: PANEL_STROKE, rx: 2 }));
    out.push(glyph(buildGlyphs[button.slot], { x: button.box.x + 3, y: button.box.y + 3, w: 10, h: 10 }));
    out.push(text(entry.label, { ...button.box, x: button.box.x + 15, w: button.box.w - 17, h: button.box.h, size: 8 }, { attrs: `data-build="${esc(entry.id)}"` }));
  });
  return out.join('\n');
}

function drawActionBar({ hud }) {
  const { actionBar } = hud;
  const out = [panel(actionBar, 'actionBar')];
  const actionGlyphs = ['bolt', 'chevron-right', 'shield', 'hull', 'pennant'];
  actionBar.entries.forEach((entry, index) => {
    const item = ACTION_ENTRIES[index];
    out.push(rect(entry.box, '#16232d', { stroke: PANEL_STROKE, rx: 2 }));
    if (actionGlyphs[index] === 'chevron-right') out.push(chevron(entry.glyph, 'right'));
    else out.push(glyph(actionGlyphs[index], entry.glyph));
    out.push(text(item.label, entry.label, { size: entry.label.size, weight: 600, attrs: `data-action="${esc(item.id)}"` }));
  });
  return out.join('\n');
}

function drawRail({ hud }) {
  const { rail } = hud;
  const out = [panel(rail, 'rail')];
  const railGlyphs = ['compass', 'hull', 'sail', 'gear', 'chart'];
  rail.buttons.forEach((button, index) => {
    const item = RAIL_BUTTONS[index];
    out.push(rect(button.box, '#16232d', { stroke: PANEL_STROKE, rx: 2 }));
    if (button.glyph) out.push(glyph(railGlyphs[index], button.glyph));
    out.push(text(item.label, button.label, { size: button.label.size, weight: 600, attrs: `data-rail="${esc(item.id)}"` }));
  });
  return out.join('\n');
}

/**
 * The minimap: the frame, and inside it the map's own tiles scaled down. The shapes are the scene
 * the page already drew, so nothing here is a second, invented map - and when no scene is given
 * (a layout on its own, as the layout tests use it) the frame and its label are all it draws.
 */
function drawMinimap({ hud, mapScene }) {
  const { minimap } = hud;
  const out = [panel(minimap, 'minimap')];
  out.push(text('MINIMAP', minimap.title, { size: minimap.title.size, fill: DIM, weight: 700 }));
  out.push(rect(minimap.frame, '#0b1319', { stroke: PANEL_STROKE, rx: 2 }));
  const shapes = mapScene && Array.isArray(mapScene.shapes) ? mapScene.shapes : [];
  const points = shapes.flatMap((shape) => shape.points);
  if (points.length) {
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const inset = 3;
    const scale = Math.min(
      (minimap.frame.w - inset * 2) / (maxX - minX || 1),
      (minimap.frame.h - inset * 2) / (maxY - minY || 1),
    );
    const offsetX = minimap.frame.x + (minimap.frame.w - (maxX - minX) * scale) / 2;
    const offsetY = minimap.frame.y + (minimap.frame.h - (maxY - minY) * scale) / 2;
    const dot = Math.max(2, Math.min(5, scale * 9));
    out.push('<g data-minimap="1">');
    for (const shape of shapes) {
      const [x, y] = shape.points.reduce((sum, p) => [sum[0] + p[0], sum[1] + p[1]], [0, 0]).map((v) => v / shape.points.length);
      out.push(rect({ x: offsetX + (x - minX) * scale - dot / 2, y: offsetY + (y - minY) * scale - dot / 2, w: dot, h: dot }, shape.fill));
    }
    out.push('</g>');
    return out.join('\n');
  }
  out.push(glyph('compass', { x: minimap.frame.x + minimap.frame.w / 2 - 8, y: minimap.frame.y + minimap.frame.h / 2 - 8, w: 16, h: 16 }, DIM));
  return out.join('\n');
}

function drawToast({ hud, snapshot }) {
  const { toast } = hud;
  // T-017b round 5, Main's 03:54 decision: a line that does not fit the box is cut at a word boundary with an ellipsis
  // rather than drawn out of the panel. Only lines that do not fit are touched - a string that fits comes back
  // identical, which is why the toast's own `TURN 12` and A3's golden are byte-for-byte what they were.
  return [
    panel(toast, 'toast'),
    text(fitText(snapshot.toast.title, { width: toast.title.w, size: toast.title.size }), toast.title,
      { size: toast.title.size, weight: 700, fill: ACCENT }),
    text(fitText(snapshot.toast.detail, { width: toast.detail.w, size: toast.detail.size }), toast.detail,
      { size: toast.detail.size, fill: DIM }),
  ].join('\n');
}

function drawHits({ hud }) {
  return hud.hits
    .map((hit) => `<rect x="${formatNumber(hit.x)}" y="${formatNumber(hit.y)}" width="${formatNumber(hit.w)}" height="${formatNumber(hit.h)}"`
      + ` fill="none" stroke="none" data-hit="${esc(hit.id)}" data-panel="${esc(hit.panel)}"/>`)
    .join('\n');
}

/** The chrome as an SVG fragment: panels, chips, rows, buttons, glyphs and the hit rectangles. */
/**
 * The ending, drawn over the map (T-014's A6, the owner's 14:45 ruling). A draw says it is a draw and names no
 * winner; a decided match names the winner. Nothing is drawn when no result was given.
 */
function drawResult({ hud, result }) {
  if (!result) return '';
  const { width } = hud.viewport;
  const drawn = result.winner === null || result.winner === undefined;
  const label = drawn ? 'DRAW' : `${String(result.winner).toUpperCase()} WINS`;
  const detail = String(result.reason ?? '');
  const box = { x: Math.floor(width / 2) - 90, y: 12, w: 180, h: 26 };
  return [
    '<g data-result="1">',
    rect(box, '#101a22', { stroke: PANEL_STROKE, rx: 3 }),
    text(label, { ...box, y: box.y + 4, h: 12, size: 11 }, { weight: 700, attrs: `data-ending="${drawn ? 'draw' : 'winner'}"` }),
    text(detail, { ...box, y: box.y + 15, h: 9, size: 7 }, { fill: DIM, attrs: 'data-ending-reason="1"' }),
    '</g>',
  ].join('\n');
}

export function drawHud({ hud, snapshot, mapScene } = {}) {
  if (!hud || !hud.panels) throw new Error('drawHud needs a layout');
  if (!snapshot || !Array.isArray(snapshot.resources)) throw new Error('drawHud needs a snapshot');
  // T-014's O-11: each panel's drawing sits in a `<g data-panel="...">`, so the SVG itself says which
  // panel a text element belongs to. A4's test reads that, and a box drawn outside its own panel - the
  // mutation O-11 ran - has nowhere to hide.
  const group = (name, body) => `<g data-panel="${esc(name)}">\n${body}\n</g>`;
  return [
    group('strip', drawStrip({ hud, snapshot })),
    group('leaderboard', drawLeaderboard({ hud, snapshot })),
    group('card', drawCard({ hud, snapshot })),
    group('actionBar', drawActionBar({ hud })),
    group('rail', drawRail({ hud })),
    group('minimap', drawMinimap({ hud, mapScene })),
    group('toast', drawToast({ hud, snapshot })),
    drawHits({ hud }),
  ].join('\n');
}

/**
 * The whole screen: T-002's map fitted to the viewport inside a nested `<svg>` the size of the
 * screen, the overlay inside that same `<svg>` so it moves with the map, then the chrome over it,
 * then the hit rectangles. `mapScene` is `buildScene`'s output; its coordinates are already screen
 * pixels, so the nested element is a plain window on them, and so is `overlay` - one optional
 * fragment from `src/render/overlay-svg.mjs`, drawn after the tiles and before the chrome. This is
 * the only touch T-004 makes on the HUD's drawing, and it changes no panel, layout, palette or
 * drawing rule (task.md's out-of-scope bullet, amended at the operator's order).
 */
export function drawScreen({ hud, snapshot, mapScene, overlay, result = null } = {}) {
  if (!hud || !hud.mapArea) throw new Error('drawScreen needs a layout');
  if (!mapScene || !Array.isArray(mapScene.shapes)) throw new Error('drawScreen needs a map scene');
  if (overlay !== undefined && typeof overlay !== 'string') throw new Error('drawScreen takes an overlay as a string fragment');
  const { width, height } = hud.viewport;
  const mapLines = toSvg(mapScene).split('\n');
  const mapInner = mapLines.slice(1, -2).join('\n');
  // D-006: the map band is a region with the panel surface, border and corner radius every other
  // region has, drawn under the map so the band the fit leaves reads as a frame rather than a hole.
  // The map keeps the fit and is centred inside the frame, so the scene and the overlay (which is
  // built from the same camera) move by the layout's own offset, never by a number kept here.
  const offset = hud.mapOffset || { x: 0, y: 0 };
  const moved = offset.x !== 0 || offset.y !== 0;
  // The scene paints its own full-screen background first. It is lifted out of the moving group so the frame
  // can be drawn on it in screen coordinates: a frame drawn before the map would sit under that background,
  // and a frame drawn inside the group would report the map's own coordinates to anything that measures it.
  const sceneLines = mapInner.split('\n');
  const isSceneBackground = (line) => /^<rect\b/.test(line) && /\sx="0(\.0+)?"/.test(line) && /\sy="0(\.0+)?"/.test(line);
  const sceneBackground = isSceneBackground(sceneLines[0]) ? sceneLines.shift() : '';
  const sceneRest = sceneLines.join('\n');
  const frameLine = hud.mapFrame ? `<g data-panel="mapArea">\n${panel(hud.mapFrame, 'mapArea')}\n</g>` : '';
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${formatNumber(width)}" height="${formatNumber(height)}" viewBox="0 0 ${formatNumber(width)} ${formatNumber(height)}" data-screen="1" data-shapes="${mapScene.shapes.length}">`,
    rect({ x: 0, y: 0, w: width, h: height }, BACKGROUND),
    `<svg x="0" y="0" width="${formatNumber(width)}" height="${formatNumber(height)}" viewBox="0 0 ${formatNumber(width)} ${formatNumber(height)}" data-map="1">`,
    // Where the map moves inside its band the frame is drawn on the scene's background, so it is visible
    // behind the map. Where it does not move - landscape, and T-003's fallback - the map already fills its
    // band, so the frame goes under the background and not one pixel of the map's own ground changes.
    moved ? sceneBackground : frameLine,
    moved ? frameLine : sceneBackground,
    moved ? `<g transform="translate(${formatNumber(offset.x)},${formatNumber(offset.y)})" data-map-offset="1">` : '',
    sceneRest,
    overlay === undefined ? '' : overlay,
    moved ? '</g>' : '',
    '</svg>',
    '<g data-hud="1">',
    drawHud({ hud, snapshot, mapScene }),
    '</g>',
    drawResult({ hud, result }),
    '</svg>',
    '',
  ].join('\n');
}
