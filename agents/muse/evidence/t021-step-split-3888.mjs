/*
 * T-021's step cost at the owner's density, 72x54 = 3,888 cells: what the step spends its time on.
 *
 *   node agents/muse/evidence/t021-step-split-3888.mjs
 *
 * Seed 7, budget 150, 56% of the land split between the two nations, the bench's own preparation. The output is
 * recorded in evidence/t021-step-cost-at-3888-2026-12-10.md. Nothing under src/ or tests/ is touched.
 */

import { createState, step } from '../../../src/core/simulation.mjs';
import { decide } from '../../../src/core/ai.mjs';
const now = () => Number(process.hrtime.bigint()) / 1e6;
const r = (n) => Math.round(n * 100) / 100;
const prep = () => {
  const state = createState({ width: 72, height: 54, seed: 7, players: ['p1', 'p2'], budget: 150 });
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
  return state;
};
const decideAll = (state) => {
  const orders = [];
  for (const id of ['p1', 'p2']) orders.push(...decide(state, id, 7, orders));
  return orders;
};
// live state: two cycles, keeping both order sets so the grown state can be replayed without deciding again
const live = prep();
const orders1 = decideAll(live); step({ state: live, commands: orders1 });
const orders2 = decideAll(live); step({ state: live, commands: orders2 });
const orders3 = decideAll(live);
const endStep = ['p1', 'p2'].map((playerId) => ({ type: 'end-step', playerId }));
const grown = () => { const s = prep(); step({ state: s, commands: orders1 }); step({ state: s, commands: orders2 }); return s; };
const time = (cmds) => {
  const xs = [];
  for (let i = 0; i < 3; i += 1) {
    const s = grown();
    const t = now();
    step({ state: s, commands: cmds });
    xs.push(now() - t);
  }
  xs.sort((a, b) => a - b);
  return r(xs[1]);
};
console.log(JSON.stringify({
  tiles: live.map.tiles.size,
  ownedP1: live.ownership.ownedTiles('p1').length,
  ownedP2: live.ownership.ownedTiles('p2').length,
  ordersCycle3: orders3.length,
  stepWithThoseOrders: time(orders3),
  stepEndStepOnly: time(endStep),
  stepNoCommands: time([]),
}));
