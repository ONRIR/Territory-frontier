#!/usr/bin/env node
/**
 * Measures what the demo seed does when it does not decide.
 *
 *   node loop/tasks/T-013-ai-nation/evidence/probe-stalemate.mjs [seed] [steps]
 *
 * Prints the tile count, each nation's gold, upkeep and unit count, and `cannotRecover`, every 25 steps,
 * then the number of tiles each nation captured and how many times the tile count changed after the land
 * rush. The capture count is the point: a frozen tile count with a live capture count is a frontier being
 * traded back and forth, not a quiet map, and neither nation is "unable to come back" in it.
 */
import { createState, step } from '../../../../src/core/simulation.mjs';
import { decide } from '../../../../src/core/ai.mjs';
import { decided, cannotRecover } from '../../../../src/core/match.mjs';
import { nationYield, nationUpkeep } from '../../../../src/core/economy.mjs';
import { recordsOf } from '../../../../src/core/army.mjs';

const seed = Number(process.argv[2] ?? 7);
const steps = Number(process.argv[3] ?? 200);
const state = createState({ width: 24, height: 18, seed, players: ['p1', 'p2'], budget: 150 });

const captures = { p1: 0, p2: 0 };
let last = '';
let changes = 0;
let refusals = 0;
console.log(`seed ${seed}, ${steps} steps, budget 150, 24x18`);

for (let i = 1; i <= steps; i += 1) {
  const orders = [];
  for (const p of ['p1', 'p2']) orders.push(...decide(state, p, seed, orders));
  const { outcomes } = step({ state, commands: orders });
  refusals += outcomes.filter((o) => !o.ok).length;
  for (const o of outcomes) if (o.captured) captures[o.playerId] = (captures[o.playerId] ?? 0) + 1;

  const tiles = `${state.ownership.ownedTiles('p1').length}/${state.ownership.ownedTiles('p2').length}`;
  if (tiles !== last) changes += 1;
  last = tiles;

  if (i % 25 === 0 || i === steps) {
    const row = { step: i, tiles };
    for (const p of ['p1', 'p2']) {
      const y = nationYield({ map: state.map, ownership: state.ownership, playerId: p, taxLevel: state.taxLevels[p], buildings: state.buildings });
      const u = nationUpkeep({ map: state.map, ownership: state.ownership, playerId: p, buildings: state.buildings, units: state.units });
      row[p] = { gold: y.yield.gold, upkeep: u.upkeep.gold, units: recordsOf(state.units, p).length, cannotRecover: cannotRecover(state, p) };
    }
    console.log(JSON.stringify(row));
  }
  const d = decided(state);
  if (d) {
    console.log(`decided at step ${i}: ${JSON.stringify(d)}`);
    break;
  }
}
console.log(`captures ${JSON.stringify(captures)}, tile-count changes ${changes}, refusals ${refusals}`);
console.log(`decided: ${JSON.stringify(decided(state))}`);
