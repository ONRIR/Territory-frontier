// The two real-tick rows the study still owes: 432 and 8,000 cells, ten reps each.
//
//   node loop/tasks/T-020c-the-ai-asks-the-engine/evidence/tick-ten-rep.mjs
//
// Same case as scripts/bench/tick.mjs and the same shape as results.md's "Real tick" table: one order set generated once
// by the AI on a prepared state, then replayed on a fresh state per rep, so a rep measures applying the orders and not
// deciding them. tick.mjs hardcodes three reps; this takes ten and prints the median, the worst and the accepted count.
// Nothing is reused between reps: the state is rebuilt by the same deterministic claim prep (seed 7, budget 150, 56% of
// the land split between two nations, no AI in prep).

import { createState, step } from '../../../../src/core/simulation.mjs';
import { decide } from '../../../../src/core/ai.mjs';

const SIZES = { 432: [24, 18], 8000: [100, 80] };
const REPS = 10;
const NATIONS = 2;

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
  return { state: s, ids };
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const round = (x) => Math.round(x * 100) / 100;
const now = () => Number(process.hrtime.bigint()) / 1e6;

const report = [];
for (const [label, [w, h]] of Object.entries(SIZES)) {
  const base = prep(w, h);
  const orders = [];
  for (const p of base.ids) orders.push(...decide(base.state, p, 7, orders));
  const types = {}; for (const o of orders) types[o.type] = (types[o.type] || 0) + 1;
  const ms = [], accepted = [];
  for (let rep = 0; rep < REPS; rep += 1) {
    const { state } = prep(w, h);
    const t0 = now();
    const res = step({ state, commands: orders });
    ms.push(now() - t0);
    accepted.push(`${res.outcomes.filter((o) => o.ok).length}/${res.outcomes.length}`);
  }
  report.push({
    cells: Number(label), commands: orders.length, commandTypes: types,
    reps: REPS, medianMs: round(median(ms)), worstMs: round(Math.max(...ms)),
    allMs: ms.map(round), acceptedPerRep: accepted,
  });
}
console.log(JSON.stringify({ case: 'real tick, orders replayed on a fresh state per rep', nations: NATIONS, seed: 7, landShare: 0.56, rows: report }, null, 2));
