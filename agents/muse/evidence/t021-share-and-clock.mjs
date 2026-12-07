/**
 * T-021's demonstration: what today's engine does, measured with nothing changed.
 *
 * Run from the repository root:
 *   node agents/muse/evidence/t021-share-and-clock.mjs
 *
 * It plays the harness's own match (seed 7) one step at a time, records what the player can and cannot
 * express, and draws the state the screen draws. No file under `src/` or `tests/` is touched by this
 * script, and it imports only what the page already imports.
 *
 * Every number the T-021 document quotes for the demonstration comes from this run. The clock value is
 * T-008's D-005 (`docs/design/decisions.md` D-004 carries the rule): a step is 30 seconds of real time.
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { createState, step } from '../../../src/core/simulation.mjs';
import { MATCH_SETUP, STEP_LIMIT, decided } from '../../../src/core/match.mjs';
import { decide } from '../../../src/core/ai.mjs';
import { validateCommand } from '../../../src/core/commands.mjs';
import { tilesInOrder } from '../../../src/core/map.mjs';
import { tileYield, taxOf } from '../../../src/core/economy.mjs';
import { demoScreen } from '../../../src/ui/screen.mjs';

const SEED = MATCH_SETUP.seed;
const SECONDS_PER_STEP = 30; // T-008's D-005
const PCTS = [25, 50, 75, 100];
const OUT = '/tmp/t021-render';

const pct = (a, b) => (b === 0 ? 'n/a' : `${((100 * a) / b).toFixed(1)}%`);
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/** One match, one step at a time, recording what a player faces at each step boundary. */
function play() {
  const state = createState({ ...MATCH_SETUP, seed: SEED });
  const players = Object.keys(state.taxLevels);
  const rows = [];
  const stackSizes = [];
  let result = null;

  for (let i = 0; i < STEP_LIMIT; i += 1) {
    const orders = [];
    for (const playerId of players) orders.push(...decide(state, playerId, SEED, orders));
    const started = process.hrtime.bigint();
    const { outcomes } = step({ state, commands: orders });
    const finished = process.hrtime.bigint();

    const settled = outcomes.filter((o) => o.ok && o.type === 'end-step');
    const p1 = settled.find((o) => o.playerId === 'p1');
    rows.push({
      tick: state.tick,
      orders: orders.length,
      settlements: settled.length,
      goldNetP1: p1 && p1.income ? p1.income.gold : null,
      tilesP1: state.ownership.ownedTiles('p1').length,
      tilesP2: state.ownership.ownedTiles('p2').length,
      armyP1: state.units.filter((u) => u.playerId === 'p1').reduce((s, u) => s + u.count, 0),
      stepUs: Number(finished - started) / 1000,
    });
    for (const record of state.units) stackSizes.push(record.count);

    result = decided(state);
    if (result) break;
  }
  return { state, players, rows, stackSizes, result };
}

const match = play();
const steps = match.rows.length;
const orders = match.rows.map((r) => r.orders);
const nets = match.rows.map((r) => r.goldNetP1).filter((v) => typeof v === 'number');
const stepUs = match.rows.map((r) => r.stepUs);

// ---- the share: can a player say "half"? ------------------------------------------------------------
const shareRows = PCTS.map((p) => {
  const exact = match.stackSizes.map((n) => (n * p) / 100);
  const notWhole = exact.filter((v) => !Number.isInteger(v));
  const floored = exact.map((v) => Math.floor(v));
  const error = exact.map((v, i) => v - floored[i]);
  return {
    percent: p,
    stackObservations: match.stackSizes.length,
    notWholeNumber: notWhole.length,
    shareOfStacksAffected: pct(notWhole.length, match.stackSizes.length),
    meanShortfallOfTheFloor: error.length ? error.reduce((a, b) => a + b, 0) / error.length : 0,
    zeroAfterFloor: floored.filter((v) => v === 0).length,
  };
});

const shareRefusals = [
  { label: 'a move that names a share instead of a count', command: { type: 'move', playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', share: 0.5 } },
  { label: 'a move that names half a unit', command: { type: 'move', playerId: 'p1', from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, unit: 'infantry', count: 3.5 } },
  { label: 'a recruit that names a share instead of a count', command: { type: 'recruit', playerId: 'p1', tile: { q: 0, r: 0 }, unit: 'infantry', share: 0.25 } },
].map((row) => ({ label: row.label, verdict: validateCommand(row.command, { players: match.players }) }));

// ---- the clock: what a step is, and what a second would be ------------------------------------------
const incomePerStep = nets.length ? nets.reduce((a, b) => a + b, 0) / nets.length : 0;
const incomePerSecond = incomePerStep / SECONDS_PER_STEP;
// A naive per-second rate that floors every second and forgets the remainder: what the match would lose.
const naivePerSecondTotal = nets.reduce((sum, net) => sum + Math.floor(net / SECONDS_PER_STEP), 0);
const exactTotal = nets.reduce((sum, net) => sum + net, 0) / SECONDS_PER_STEP;
const settlementsPerStep = [...new Set(match.rows.map((r) => r.settlements))];

// ---- growth with territory ---------------------------------------------------------------------------
const land = tilesInOrder(match.state.map).filter((tile) => tile.terrain !== 'water');
const tax = taxOf('medium');
const tileGold = land.slice(0, 1).map((tile) => {
  const y = tileYield(tile, 'medium');
  return { q: tile.q, r: tile.r, terrain: tile.terrain, population: tile.population, goldPerStep: y.ok ? y.yield.gold : null };
});
const last = match.rows[match.rows.length - 1];

// ---- the drawn state, at the phone's portrait viewport ------------------------------------------------
mkdirSync(OUT, { recursive: true });
let drawing = null;
try {
  const shot = createState({ ...MATCH_SETUP, seed: SEED });
  for (let i = 0; i < 12; i += 1) {
    const ordersAt = [];
    for (const playerId of Object.keys(shot.taxLevels)) ordersAt.push(...decide(shot, playerId, SEED, ordersAt));
    step({ state: shot, commands: ordersAt });
  }
  const viewport = { width: 393, height: 852 };
  // What one redraw costs: the page rebuilds this whole string and writes it into the page.
  const draws = [];
  let screen = null;
  for (let i = 0; i < 5; i += 1) {
    const startedDraw = process.hrtime.bigint();
    screen = demoScreen({ state: shot, viewport });
    draws.push(Number(process.hrtime.bigint() - startedDraw) / 1000);
  }
  const landscape = demoScreen({ state: shot, viewport: { width: 844, height: 390 } });
  const texts = (screen.svg.match(/<text\b/g) ?? []).length;
  const counts = shot.units.filter((u) => u.playerId === 'p1').map((u) => `${u.type} ${u.count} at ${u.q},${u.r}`);
  writeFileSync(`${OUT}/state-393.html`, `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;padding:0;background:#10141c}#map{display:block;width:100%}#map svg{display:block;width:100%;height:auto}</style>
</head><body><div id="map">${screen.svg}</div></body></html>`);
  drawing = {
    viewport,
    tick: shot.tick,
    svgBytes: Buffer.byteLength(screen.svg, 'utf8'),
    svgBytesLandscape: Buffer.byteLength(landscape.svg, 'utf8'),
    drawUsMedian: median(draws),
    textElements: texts,
    p1Stacks: counts,
    p1Army: shot.units.filter((u) => u.playerId === 'p1').reduce((s, u) => s + u.count, 0),
    html: `${OUT}/state-393.html`,
  };
} catch (error) {
  drawing = { error: String(error && error.message ? error.message : error) };
}

const report = {
  seed: SEED,
  secondsPerStep: SECONDS_PER_STEP,
  match: {
    steps,
    result: match.result,
    ordersTotal: orders.reduce((a, b) => a + b, 0),
    ordersPerStep: { min: Math.min(...orders), mean: orders.reduce((a, b) => a + b, 0) / orders.length, max: Math.max(...orders) },
    settlementsPerStep: settlementsPerStep.length === 1 ? settlementsPerStep[0] : settlementsPerStep,
    stepCostUs: { median: median(stepUs), max: Math.max(...stepUs) },
    // The cost of applying one command, which is what a tick of a few commands would cost.
    usPerCommand: median(match.rows.map((r) => r.stepUs / r.orders)),
    stackObservations: match.stackSizes.length,
    largestStack: Math.max(...match.stackSizes),
    landTiles: land.length,
    tilesAtEnd: { p1: last.tilesP1, p2: last.tilesP2 },
    armyAtEndP1: last.armyP1,
  },
  share: { rows: shareRows, refusals: shareRefusals },
  clock: {
    goldNetPerStep: { mean: incomePerStep, min: Math.min(...nets), max: Math.max(...nets) },
    goldNetPerSecond: incomePerSecond,
    naiveFloorPerSecondTotalGold: naivePerSecondTotal,
    exactPerSecondTotalGold: exactTotal,
    lostByFlooringOverTheMatch: exactTotal - naivePerSecondTotal,
    lostPercent: pct(exactTotal - naivePerSecondTotal, exactTotal),
    tax: tax.ok ? tax.level.name : null,
    firstLandTile: tileGold[0] ?? null,
  },
  drawing,
};

writeFileSync(`${OUT}/report.json`, `${JSON.stringify(report, null, 2)}\n`);
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
