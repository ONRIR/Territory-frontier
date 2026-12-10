/*
 * T-021's step cost at the owner's density, 72x54 = 3,888 cells: one running match.
 *
 *   node agents/muse/evidence/t021-step-at-3888.mjs
 *
 * Seed 7, budget 150, 56% of the land split between the two nations, the bench's own preparation. The output is
 * recorded in evidence/t021-step-cost-at-3888-2026-12-10.md. Nothing under src/ or tests/ is touched.
 */

import { createState, step } from '../../../src/core/simulation.mjs';
import { decide } from '../../../src/core/ai.mjs';
const now = () => Number(process.hrtime.bigint()) / 1e6;
const r = (n) => Math.round(n * 100) / 100;
const [W, H] = [72, 54];
const state = createState({ width: W, height: H, seed: 7, players: ['p1', 'p2'], budget: 150 });
const land = [...state.map.tiles.values()].filter((t) => t.terrain !== 'water');
const share = Math.floor((land.length * 0.56) / 2);
let cursor = 0;
for (const id of ['p1', 'p2']) {
  let claimed = 0;
  for (const tile of land.slice(cursor)) {
    if (claimed >= share) break;
    if (state.ownership.claim(tile, id, state.map).ok) claimed += 1;
    cursor += 1;
  }
}
console.log(JSON.stringify({ tiles: state.map.tiles.size, owned0: state.ownership.ownedTiles('p1').length }));
for (let cycle = 1; cycle <= 4; cycle += 1) {
  const orders = [];
  const t0 = now();
  for (const id of ['p1', 'p2']) orders.push(...decide(state, id, 7, orders));
  const decideMs = now() - t0;
  const t1 = now();
  const res = step({ state, commands: orders });
  const stepMs = now() - t1;
  console.log(JSON.stringify({
    cycle, orders: orders.length, decideMs: r(decideMs), stepMs: r(stepMs),
    accepted: `${res.outcomes.filter((o) => o.ok).length}/${res.outcomes.length}`,
    ownedP1: state.ownership.ownedTiles('p1').length, ownedP2: state.ownership.ownedTiles('p2').length,
  }));
}
