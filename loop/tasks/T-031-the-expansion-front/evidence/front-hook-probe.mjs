/**
 * T-031 build probe 2 (O-4): what the `ownership.version()` hook costs.
 *
 * Run from the worktree root:
 *   node loop/tasks/T-031-the-expansion-front/evidence/front-hook-probe.mjs
 *
 * The hook is the border walk the front does on a tick the ownership changed by another road (`expand`): every unowned land
 * neighbour of the nation's own tiles is offered to the queue. It is timed on its own, on the nation at 50, 200 and 400 owned
 * tiles of today's 432-tile map (seed 7), in two states of the queue: empty (every offer pushes, the first walk after an
 * order) and already full (every offer is a duplicate, the usual walk after a gold purchase). 2000 walks per case, five runs;
 * p95 and the worst walk are reported per run and across runs, never an average alone.
 *
 * O-4's rule: the hook stays unless it measures above 10% of a tick's p95. That tick figure is the committed plan probe's
 * median p95 with the AI's own orders in the tick, 2.927 ms, from front-probe-tick-output.md (same device, same date).
 */
import { performance } from 'node:perf_hooks';
import os from 'node:os';
import { createState } from '../../../../src/core/simulation.mjs';
import { walkBorder, tileIndexOf } from '../../../../src/core/front.mjs';
import { key, neighbors } from '../../../../src/core/hex.mjs';
import { tilesInOrder } from '../../../../src/core/map.mjs';
import { createHeap } from '../../../../src/core/front.mjs';

const SETUP = { width: 24, height: 18, seed: 7, players: ['p1'], budget: 5000 };
const WALKS = 2000;
const RUNS = 5;
const TICK_P95_MS = 2.927;
const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];

function grown(count) {
  const state = createState(SETUP);
  const own = state.ownership;
  const frontier = [...own.ownedTiles('p1')];
  while (own.countFor('p1') < count && frontier.length > 0) {
    const from = frontier.shift();
    for (const n of neighbors(from.q, from.r)) {
      const land = state.map.tiles.get(key(n.q, n.r));
      if (land && land.terrain !== 'water' && own.ownerOf(n) === null && own.countFor('p1') < count) {
        own.claim(n, 'p1', state.map);
        frontier.push(n);
      }
    }
  }
  return state;
}

function freshFront(state) {
  const { list } = tileIndexOf(state.map);
  return { heap: createHeap(list.length), queued: new Uint8Array(list.length) };
}

function time(state, full) {
  const front = freshFront(state);
  if (full) walkBorder(state, front, 'p1');
  const times = [];
  for (let i = 0; i < WALKS; i += 1) {
    const f = full ? front : freshFront(state);
    const t0 = performance.now();
    walkBorder(state, f, 'p1');
    times.push(performance.now() - t0);
  }
  const sorted = [...times].sort((a, b) => a - b);
  return { p95: +pct(sorted, 95).toFixed(4), worst: +Math.max(...times).toFixed(4) };
}

const sizes = [50, 200, 400];
const out = [];
for (const size of sizes) {
  const state = grown(size);
  const land = tilesInOrder(state.map).filter((t) => t.terrain !== 'water').length;
  const runs = [];
  for (let r = 0; r < RUNS; r += 1) runs.push({ empty: time(state, false), full: time(state, true) });
  const med = (pick) => +runs.map(pick).sort((a, b) => a - b)[Math.floor(RUNS / 2)].toFixed(4);
  out.push({
    ownedTiles: state.ownership.countFor('p1'),
    landTilesOnMap: land,
    runs,
    medianP95: { empty: med((r) => r.empty.p95), full: med((r) => r.full.p95) },
    worstRange: {
      empty: [Math.min(...runs.map((r) => r.empty.worst)), Math.max(...runs.map((r) => r.empty.worst))],
      full: [Math.min(...runs.map((r) => r.full.worst)), Math.max(...runs.map((r) => r.full.worst))],
    },
  });
}

console.log(JSON.stringify({
  script: 'loop/tasks/T-031-the-expansion-front/evidence/front-hook-probe.mjs',
  date: new Date().toISOString().slice(0, 10),
  device: { hostname: os.hostname(), platform: os.platform(), release: os.release(), node: process.version, cpus: os.cpus().length, cpuModel: os.cpus()[0]?.model ?? null, totalMemGb: +(os.totalmem() / 1e9).toFixed(2) },
  tickP95ThresholdMs: { tickP95: TICK_P95_MS, tenPercent: +(TICK_P95_MS / 10).toFixed(4) },
  walksPerCase: WALKS,
  runs: RUNS,
  sizes: out,
}, null, 2));
