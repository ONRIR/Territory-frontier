/**
 * T-031 plan probe 1: what a tick costs today, before a front is in it.
 *
 * Run from the worktree root:
 *   node loop/tasks/T-031-the-expansion-front/evidence/front-probe-tick.mjs
 *
 * It measures the engine's own `advance` over single ticks, twice: with no commands, and with a season-like order set
 * (the AI's own decisions for both nations), so the figure is not the idle case only. Percentiles and the worst tick are
 * reported, never an average on its own (the owner's rule, 2026-12-10).
 */
import { performance } from 'node:perf_hooks';
import os from 'node:os';
import { createState, advance } from '../../../../src/core/simulation.mjs';
import { MATCH_SETUP } from '../../../../src/core/match.mjs';
import { decide } from '../../../../src/core/ai.mjs';

const TICKS = 300;
const RUNS = 5;
const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];

function run({ withOrders, label }) {
  const state = createState({ ...MATCH_SETUP, seed: 7 });
  const players = Object.keys(state.taxLevels);
  const times = [];
  for (let i = 0; i < TICKS; i += 1) {
    let commands = [];
    if (withOrders) {
      const orders = [];
      for (const playerId of players) orders.push(...decide(state, playerId, 7, orders));
      commands = orders;
    }
    const t0 = performance.now();
    advance({ state, commands, ticks: 1 });
    times.push(performance.now() - t0);
  }
  const sorted = [...times].sort((a, b) => a - b);
  return {
    label,
    ticks: TICKS,
    mapTiles: state.map.tiles.size,
    p50: +pct(sorted, 50).toFixed(3),
    p95: +pct(sorted, 95).toFixed(3),
    worst: +Math.max(...times).toFixed(3),
    men: state.units.reduce((sum, unit) => sum + unit.count, 0),
    owned: Object.fromEntries(players.map((playerId) => [playerId, state.ownership.countFor(playerId)])),
  };
}

const runs = [];
for (let r = 1; r <= RUNS; r += 1) {
  runs.push({ run: r, noCommands: run({ withOrders: false, label: 'no commands' }), aiOrders: run({ withOrders: true, label: 'AI orders, both nations' }) });
}
const across = (pick) => {
  const p95s = runs.map((r) => pick(r).p95);
  const worsts = runs.map((r) => pick(r).worst);
  return {
    p95: { values: p95s, median: +p95s.slice().sort((a, b) => a - b)[Math.floor(p95s.length / 2)].toFixed(3) },
    worst: { values: worsts, min: +Math.min(...worsts).toFixed(3), max: +Math.max(...worsts).toFixed(3) },
  };
};

console.log(JSON.stringify({
  script: 'loop/tasks/T-031-the-expansion-front/evidence/front-probe-tick.mjs',
  date: '2026-12-10',
  device: {
    hostname: os.hostname(),
    platform: os.platform(),
    release: os.release(),
    node: process.version,
    cpus: os.cpus().length,
    cpuModel: os.cpus()[0]?.model ?? null,
    totalMemGb: +(os.totalmem() / 1e9).toFixed(2),
  },
  runs: RUNS,
  ticksPerRun: TICKS,
  results: runs,
  across: { noCommands: across((r) => r.noCommands), aiOrders: across((r) => r.aiOrders) },
}, null, 2));
