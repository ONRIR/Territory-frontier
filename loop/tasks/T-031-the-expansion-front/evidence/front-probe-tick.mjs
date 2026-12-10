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

console.log(JSON.stringify({
  script: 'loop/tasks/T-031-the-expansion-front/evidence/front-probe-tick.mjs',
  date: '2026-12-10',
  box: `the architect's Linux box, node ${process.version}, ${os.cpus().length} cpus`,
  results: [run({ withOrders: false, label: 'no commands' }), run({ withOrders: true, label: 'AI orders, both nations' })],
}, null, 2));
