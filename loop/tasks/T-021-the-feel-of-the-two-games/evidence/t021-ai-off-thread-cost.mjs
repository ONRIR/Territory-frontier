// What it costs to take the AI's decision off the page's thread: the hand-off, measured.
//
//   node loop/tasks/T-021-the-feel-of-the-two-games/evidence/t021-ai-off-thread-cost.mjs
//
// The clock in T-021 runs at 10 ticks a second, so anything that takes longer than 100 ms on the page's thread freezes both
// the drawing and the press handling. A decide() call is seconds, so it cannot run there. The two shapes that keep it off
// the thread are (a) a worker and (b) a re-entrant decide sliced across frames. This measures the hand-off that (a) needs.
//
// Two facts decide the shape of the hand-off:
//   - the state is not plain data (it holds Maps), so JSON is not an option and there is no deserialiser in the tree -
//     `serializeState` writes canonical bytes and nothing reads them back;
//   - the engine is deterministic and the orders are the whole history, so a worker can be given the seed and the orders
//     and replay to the same state instead of receiving a copy of it (the orders are measured as plain JSON bytes, which
//     is what would cross the boundary).
// So the cheap hand-off is the log, not the state, and this measures both so the choice is made on numbers.

import { createState, step } from '../../../../src/core/simulation.mjs';
import { decide } from '../../../../src/core/ai.mjs';
import { serializeState } from '../../../../src/core/serialize.mjs';

const SIZES = { '4,000': [80, 50], '8,000': [100, 80], '16,000': [160, 100] };
const NATIONS = 2;
const now = () => Number(process.hrtime.bigint()) / 1e6;
const round = (x) => Math.round(x * 100) / 100;
const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };

function prep(w, h) {
  const ids = Array.from({ length: NATIONS }, (_, i) => `p${i + 1}`);
  const s = createState({ width: w, height: h, seed: 7, players: ids, budget: 150 });
  const tiles = [...s.map.tiles.values()].filter((t) => t.terrain !== 'water');
  const share = Math.floor((tiles.length * 0.56) / NATIONS);
  let start = 0;
  for (const id of ids) {
    let n = 0;
    for (const t of tiles.slice(start)) { if (n >= share) break; if (s.ownership.claim(t, id, s.map).ok) n++; start++; }
  }
  return s;
}

const rows = [];
for (const [label, [w, h]] of Object.entries(SIZES)) {
  const state = prep(w, h);
  const orders = [];
  for (const id of ['p1', 'p2']) orders.push(...decide(state, id, 7, orders));
  const serMs = [], logMs = [];
  let stateBytes = 0, logBytes = 0;
  for (let rep = 0; rep < 5; rep += 1) {
    const t0 = now(); const text = serializeState(state); serMs.push(now() - t0); stateBytes = Buffer.byteLength(text, 'utf8');
    const t1 = now(); const log = JSON.stringify(orders); logMs.push(now() - t1); logBytes = Buffer.byteLength(log, 'utf8');
  }
  // what a worker would have to replay: the same orders applied to a fresh state, which is the cost of rebuilding there
  const fresh = prep(w, h);
  const t2 = now(); step({ state: fresh, commands: orders }); const replayMs = now() - t2;
  rows.push({
    cells: label, orders: orders.length,
    stateBytes, stateKb: Math.round(stateBytes / 1024), serialiseStateMs: round(med(serMs)),
    orderLogBytes: logBytes, orderLogJsonMs: round(med(logMs)),
    replayToSameStateMs: round(replayMs),
  });
}
console.log(JSON.stringify({ case: 'hand-off to a worker: canonical state bytes vs seed plus command log', nations: NATIONS, seed: 7, reps: 5, rows }, null, 2));
