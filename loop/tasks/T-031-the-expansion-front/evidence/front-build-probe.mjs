/**
 * T-031 build probe: what the front adds to a tick, measured with the front in it.
 *
 * Run from the worktree root:
 *   node loop/tasks/T-031-the-expansion-front/evidence/front-build-probe.mjs
 *
 * One nation on empty ground (seed 7, today's 24x18 map). Each match re-issues an `attack` at an unowned border hex on every
 * tick, so the front is never idle until the land runs out: the worst case for the queue and for the border walk. Three
 * variants, five runs each, 20 matches a run, and every tick of every match is one sample:
 *   front on   - the engine as built
 *   front off  - the same orders with `front: false`, so the orders are validated and applied and nothing is taken
 *   no orders  - no attack at all, the idle tick
 * p95 and the worst tick are reported per run, and across runs as the median p95 and the range of the worst, never an
 * average on its own (the owner's rule, 2026-12-10). This is a simulation figure on this box; it is not a drawing figure and
 * not a phone figure.
 */
import { performance } from 'node:perf_hooks';
import os from 'node:os';
import { createState, advance } from '../../../../src/core/simulation.mjs';
import { key, neighbors } from '../../../../src/core/hex.mjs';

const SETUP = { width: 24, height: 18, seed: 7, players: ['p1'], budget: 5000 };
const RUNS = 5;
const MATCHES = 20;
const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];

function borderLand(state) {
  const seen = new Set();
  const out = [];
  for (const own of state.ownership.ownedTiles('p1')) {
    for (const n of neighbors(own.q, own.r)) {
      const land = state.map.tiles.get(key(n.q, n.r));
      if (land && land.terrain !== 'water' && state.ownership.ownerOf(n) === null && !seen.has(key(n.q, n.r))) {
        seen.add(key(n.q, n.r));
        out.push({ q: n.q, r: n.r });
      }
    }
  }
  return out;
}

function match(variant, times) {
  const state = createState(SETUP);
  for (let tick = 0; tick < 60; tick += 1) {
    const border = variant === 'no orders' ? [] : borderLand(state);
    if (variant !== 'no orders' && border.length === 0) break;
    const commands = variant === 'no orders' ? [] : [{ type: 'attack', playerId: 'p1', target: border[border.length - 1], ratio: 100 }];
    const t0 = performance.now();
    advance({ state, commands, ticks: 1, front: variant !== 'front off' });
    times.push(performance.now() - t0);
  }
  return state.ownership.countFor('p1');
}

function run(variant) {
  const times = [];
  let owned = 0;
  for (let m = 0; m < MATCHES; m += 1) owned = match(variant, times);
  const sorted = [...times].sort((a, b) => a - b);
  return { variant, samples: times.length, p50: +pct(sorted, 50).toFixed(4), p95: +pct(sorted, 95).toFixed(4), worst: +Math.max(...times).toFixed(4), ownedAtEnd: owned };
}

const variants = ['front on', 'front off', 'no orders'];
const runs = [];
for (let r = 1; r <= RUNS; r += 1) runs.push({ run: r, ...Object.fromEntries(variants.map((v) => [v, run(v)])) });
const across = (variant) => {
  const p95s = runs.map((r) => r[variant].p95);
  const worsts = runs.map((r) => r[variant].worst);
  return { p95: { values: p95s, median: +p95s.slice().sort((a, b) => a - b)[Math.floor(p95s.length / 2)].toFixed(4) }, worst: { values: worsts, min: Math.min(...worsts), max: Math.max(...worsts) } };
};

console.log(JSON.stringify({
  script: 'loop/tasks/T-031-the-expansion-front/evidence/front-build-probe.mjs',
  date: new Date().toISOString().slice(0, 10),
  device: { hostname: os.hostname(), platform: os.platform(), release: os.release(), node: process.version, cpus: os.cpus().length, cpuModel: os.cpus()[0]?.model ?? null, totalMemGb: +(os.totalmem() / 1e9).toFixed(2) },
  runs: RUNS,
  matchesPerRun: MATCHES,
  results: runs,
  across: Object.fromEntries(variants.map((v) => [v, across(v)])),
}, null, 2));
