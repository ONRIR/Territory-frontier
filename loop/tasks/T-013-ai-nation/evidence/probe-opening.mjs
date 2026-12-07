/**
 * What the opening position gives a nation, measured from the engine's own rules.
 *
 * T-013's harness has to choose a starting purse, and the AI has to know how many tiles it can order in
 * one step. Both answers come from the rules as they are: `createState` gives each nation one tile and
 * the budget it was given, `expansionCost` prices a tile from adjacency and terrain, and the ledger
 * charges it. This script projects the expands a nation would order in one step - the same projection
 * the AI will need, because a command list is written before the step runs - and reports what it buys.
 *
 * Run: node loop/tasks/T-013-ai-nation/evidence/probe-opening.mjs
 */

import { createState, step, mapController } from '../../../../src/core/simulation.mjs';
import { tilesInOrder } from '../../../../src/core/map.mjs';
import { neighbors, key } from '../../../../src/core/hex.mjs';
import { expansionCost } from '../../../../src/core/expansion.mjs';
import { nationIncome } from '../../../../src/core/economy.mjs';

const SETUP = { width: 24, height: 18, seed: 7, players: ['p1', 'p2'] };
const TAX = 'medium';

/** An ownership view with one nation's projected tiles added, so `expansionCost` prices the projection. */
function projected(ownership, playerId, tiles) {
  return {
    ownedTiles: (id) => {
      const real = ownership.ownedTiles(id);
      return id === playerId ? [...real, ...[...tiles].map((k) => { const [q, r] = k.split(',').map(Number); return { q, r }; })] : real;
    },
    ownerOf: (tile) => (tiles.has(key(tile.q, tile.r)) ? playerId : ownership.ownerOf(tile)),
  };
}

/** The expands one nation would order this step, cheapest first, against its own projection. */
function planExpands(state, playerId, limit = 400) {
  const held = new Set(state.ownership.ownedTiles(playerId).map((t) => key(t.q, t.r)));
  const added = new Set();
  let balance = state.ledger.balanceOf(playerId);
  const out = [];
  for (let i = 0; i < limit; i += 1) {
    let best = null;
    for (const tile of tilesInOrder(state.map)) {
      if (tile.terrain === 'water') continue;
      const k = key(tile.q, tile.r);
      if (added.has(k)) continue;
      if (state.ownership.ownerOf(tile) !== null) continue;
      if (!neighbors(tile.q, tile.r).some((n) => held.has(key(n.q, n.r)) || added.has(key(n.q, n.r)))) continue;
      const cost = expansionCost({ map: state.map, ownership: projected(state.ownership, playerId, added), playerId, tile });
      if (cost > balance) continue;
      if (!best || cost < best.cost) best = { tile, cost };
    }
    if (!best) break;
    added.add(key(best.tile.q, best.tile.r));
    balance -= best.cost;
    out.push({ type: 'expand', playerId, tile: { q: best.tile.q, r: best.tile.r } });
  }
  return { commands: out, spent: state.ledger.balanceOf(playerId) - balance, balance };
}

console.log(`demo map ${SETUP.width}x${SETUP.height} seed ${SETUP.seed}, two nations, tax ${TAX}`);
console.log('');
console.log('budget  tiles after step 1 (p1/p2)  gold left (p1)  spent (p1)  income after step 1 (gold)');
for (const budget of [10, 150, 400, 1000, 4000]) {
  const state = createState({ ...SETUP, budget });
  const commands = [];
  for (const playerId of SETUP.players) commands.push(...planExpands(state, playerId).commands);
  for (const playerId of SETUP.players) commands.push({ type: 'end-step', playerId });
  const { outcomes } = step({ state, commands });
  const refused = outcomes.filter((o) => !o.ok);
  const income = nationIncome({ map: state.map, ownership: state.ownership, playerId: 'p1', taxLevel: TAX });
  console.log(`${String(budget).padStart(6)}  ${String(state.ownership.ownedTiles('p1').length).padStart(10)}/${String(state.ownership.ownedTiles('p2').length).padEnd(10)}  ${String(state.ledger.balanceOf('p1')).padStart(15)}  ${String(budget - state.ledger.balanceOf('p1')).padStart(10)}  ${String(income.income.gold).padStart(24)}   refusals ${refused.length}`);
}

// The land rush at the two budgets that matter: 150, which is the harness's own starting purse, and
// 400, which the first draft of this probe used. The fill step is the number the plan's step limit has
// to be justified from, so it is printed for both rather than quoted from one.
for (const budget of [150, 400]) {
  console.log('');
  console.log(`--- expansion only, both nations, budget ${budget}, twenty steps: does the match end?`);
  const state = createState({ ...SETUP, budget });
  console.log('step  p1  p2  controller  unowned land  p1 gold  p1 income');
  let fillStep = null;
  for (let i = 0; i < 20; i += 1) {
    const commands = [];
    for (const playerId of SETUP.players) commands.push(...planExpands(state, playerId).commands);
    for (const playerId of SETUP.players) commands.push({ type: 'end-step', playerId });
    step({ state, commands });
    const unowned = tilesInOrder(state.map).filter((t) => t.terrain !== 'water' && state.ownership.ownerOf(t) === null).length;
    if (unowned === 0 && fillStep === null) fillStep = state.tick;
    const income = nationIncome({ map: state.map, ownership: state.ownership, playerId: 'p1', taxLevel: TAX });
    console.log(`${String(state.tick).padStart(4)}  ${String(state.ownership.ownedTiles('p1').length).padStart(2)}  ${String(state.ownership.ownedTiles('p2').length).padStart(2)}  ${String(mapController({ map: state.map, ownership: state.ownership })).padStart(10)}  ${String(unowned).padStart(12)}  ${String(state.ledger.balanceOf('p1')).padStart(7)}  ${String(income.income.gold).padStart(9)}`);
  }
  console.log(`budget ${budget}: land rush over at step ${fillStep ?? 'not within 20'}, after 20 steps p1 ${state.ownership.ownedTiles('p1').length} tiles, p2 ${state.ownership.ownedTiles('p2').length}, units ${state.units.length}, controller ${mapController({ map: state.map, ownership: state.ownership })}`);
}
