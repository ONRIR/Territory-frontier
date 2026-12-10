/**
 * T-021's cost table, one row per map size, with the four costs kept apart.
 *
 *   node agents/muse/evidence/t021-cost-table.mjs 432 4000 [--decide]
 *
 * The owner asked for the numbers separated: the AI's decision, one tick's work, a whole tick with the AI's order set
 * applied, and the drawing. They are different operations and the design documents have quoted them side by side, which
 * is what made them look contradictory. This script measures all four on one box, one run, and prints them as columns.
 *
 * Nothing under `src/` or `tests/` is touched. The state shape is the bench's own (`scripts/bench/tick.mjs`): seed 7,
 * two nations, budget 150, 56% of the land split between them, a fresh state per rep.
 *
 * `--decide` adds the AI column. It is off by default because one `decide` call at 8,000 cells is minutes on this box,
 * and a number nobody can reproduce is worse than a blank cell.
 */

import { createState, step } from '../../../src/core/simulation.mjs';
import { decide } from '../../../src/core/ai.mjs';
import { buildScene } from '../../../src/render/scene.mjs';
import { toSvg } from '../../../src/render/svg.mjs';
import { buildOverlay } from '../../../src/render/overlay.mjs';
import { overlayToSvg } from '../../../src/render/overlay-svg.mjs';
import { fitCamera } from '../../../src/render/camera.mjs';
import { demoState } from '../../../src/ui/screen.mjs';

const SIZES = {
  432: [24, 18],
  3888: [72, 54],
  4000: [80, 50],
  8000: [100, 80],
  16000: [160, 100],
};
const SEED = 7;
const PLAYERS = ['p1', 'p2'];
const BUDGET = 150;
const VIEWPORT = { width: 393, height: 852 };
const APPLY_REPS = 5;
const RENDER_REPS = 5;

const now = () => Number(process.hrtime.bigint()) / 1e6;
const round = (n, places = 2) => Math.round(n * 10 ** places) / 10 ** places;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/** The bench's prepared state: 56% of the land, split evenly between the nations. */
function prep(width, height, nations = PLAYERS.length) {
  const ids = Array.from({ length: nations }, (_, i) => `p${i + 1}`);
  const state = createState({ width, height, seed: SEED, players: ids, budget: BUDGET });
  const land = [...state.map.tiles.values()].filter((t) => t.terrain !== 'water');
  const share = Math.floor((land.length * 0.56) / ids.length);
  let cursor = 0;
  for (const id of ids) {
    let claimed = 0;
    for (const tile of land.slice(cursor)) {
      if (claimed >= share) break;
      if (state.ownership.claim(tile, id, state.map).ok) claimed += 1;
      cursor += 1;
    }
  }
  return state;
}

const args = process.argv.slice(2);
const wantDecide = args.includes('--decide');
const nationsArg = args.indexOf('--nations');
const NATIONS = nationsArg >= 0 ? Number(args[nationsArg + 1]) : PLAYERS.length;
const cellsArgs = args.filter((a, i) => !a.startsWith('--') && !(nationsArg >= 0 && i === nationsArg + 1));
const sizes = cellsArgs.map((a) => (a === 'demo' ? 'demo' : Number(a)));
if (!sizes.length) sizes.push(432);

const rows = [];
for (const cells of sizes) {
  // `demo` is the page's own state: a mid-match board with units and a treasury, which is the state the AI's order
  // count is largest on. The bench shapes are fresh claims, so their order sets are small and not comparable.
  const isDemo = cells === 'demo';
  const [width, height] = isDemo ? [] : SIZES[cells] || [];
  if (!isDemo && !width) throw new Error(`no state shape for ${cells} cells; add it to SIZES`);
  const build = () => (isDemo ? demoState() : prep(width, height, NATIONS));
  const base = build();
  const row = {
    cells: isDemo ? base.map.tiles.size : cells,
    shape: isDemo ? 'demo (page state)' : `${width}x${height}${NATIONS === 2 ? '' : ` / ${NATIONS} nations`}`,
    tiles: base.map.tiles.size,
    ownedPerNation: base.ownership.ownedTiles('p1').length,
    players: Object.keys(base.taxLevels || {}).length,
  };

  // 1. the AI's decision, one call per nation, timed, and the order set it produced.
  let orders = [];
  if (wantDecide) {
    const started = now();
    for (const id of (base.taxLevels ? Object.keys(base.taxLevels) : PLAYERS)) orders.push(...decide(base, id, SEED, orders));
    row.decideMs = round(now() - started);
    row.orders = orders.length;
    row.ordersPerNation = round(orders.length / (row.players || PLAYERS.length), 1);
    // An order is an accepted candidate, so this is an upper bound on what one candidate costs, not the cost itself.
    row.msPerOrderUpperBound = round(row.decideMs / Math.max(1, orders.length), 3);
  } else {
    orders = (base.taxLevels ? Object.keys(base.taxLevels) : PLAYERS).map((playerId) => ({ type: 'end-step', playerId }));
    row.orders = orders.length;
    row.decideMs = null;
  }

  // 2. one tick with that order set applied, on a fresh state each rep.
  const applies = [];
  const accepted = [];
  for (let i = 0; i < APPLY_REPS; i += 1) {
    const fresh = build();
    const started = now();
    const result = step({ state: fresh, commands: orders });
    applies.push(now() - started);
    accepted.push(`${result.outcomes.filter((o) => o.ok).length}/${result.outcomes.length}`);
  }
  row.tickMedianMs = round(median(applies));
  row.tickWorstMs = round(Math.max(...applies));
  row.accepted = accepted[0];
  row.acceptedEveryRep = accepted.every((a) => a === accepted[0]);

  // 3. the drawing: the whole map fitted to the page's own viewport, then the overlay on top.
  const camera = fitCamera(base.map, VIEWPORT);
  buildScene({ map: base.map, ownership: base.ownership, camera, viewport: VIEWPORT });
  const scenes = [];
  const overlays = [];
  let drawn = 0;
  for (let i = 0; i < RENDER_REPS; i += 1) {
    const t0 = now();
    const scene = buildScene({ map: base.map, ownership: base.ownership, camera, viewport: VIEWPORT });
    toSvg(scene);
    scenes.push(now() - t0);
    drawn = scene.stats.drawn;
    const t1 = now();
    const overlay = buildOverlay({ map: base.map, ownership: base.ownership, camera, viewport: VIEWPORT });
    overlayToSvg(overlay);
    overlays.push(now() - t1);
  }
  row.drawn = drawn;
  row.sceneAndSvgMs = round(median(scenes));
  row.overlayMs = round(median(overlays));
  row.drawMs = round(row.sceneAndSvgMs + row.overlayMs);

  rows.push(row);
  process.stderr.write(`${JSON.stringify(row)}\n`);
}

process.stdout.write(`${JSON.stringify({
  node: process.version,
  cpus: (await import('node:os')).cpus().length,
  viewport: VIEWPORT,
  applyReps: APPLY_REPS,
  renderReps: RENDER_REPS,
  rows,
}, null, 2)}\n`);
