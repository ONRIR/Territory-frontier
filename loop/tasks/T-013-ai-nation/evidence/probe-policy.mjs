/**
 * A crude version of the policy T-013's plan proposes, run to see whether it reaches a decision.
 *
 * What it shows, and what it does not. It shows that a policy which checks every command against a
 * scratch copy of the state, advanced by the orders already planned this step, is legal by
 * construction: one or two refusals in thirty steps, and both of them the economy refusing a bankrupt
 * nation's settlement rather than the AI issuing a bad command. It shows the spend order decides the
 * match: expanding before recruiting took one nation to 397 of the map's 400 land tiles by step 21.
 * It does not show a decided match: the last three tiles never fall, because an enemy tile with no
 * units on it cannot be attacked at all (T-012's D-006 needs a defender) and because a nation that
 * cannot pay its upkeep is refused its settlement and then never earns again. Both are in the plan as
 * decisions rather than as surprises. It is not the implementation: no build step, no seed tie-breaks,
 * no losing behaviour, and no finish rule beyond attacking at any odds when the enemy holds five
 * tiles or fewer.
 *
 * Run: node loop/tasks/T-013-ai-nation/evidence/probe-policy.mjs [budget] [reserve]
 *   the reserve is what the policy refuses to spend on land, in gold; 0 is "spend everything on land".
 *   The plan quotes three rows and each prints the invocation it was run with, so a reader can reproduce
 *   the row rather than guess it: `... 150 0`, `... 150 100`, `... 150 200`.
 */

import { createState, step, mapController } from '../../../../src/core/simulation.mjs';
import { tilesInOrder } from '../../../../src/core/map.mjs';
import { neighbors, key, distance } from '../../../../src/core/hex.mjs';
import { expansionCost } from '../../../../src/core/expansion.mjs';
import { nationIncome, nationUpkeep } from '../../../../src/core/economy.mjs';
import { powerOf } from '../../../../src/core/combat.mjs';
import { recordsAt, recordsOf } from '../../../../src/core/army.mjs';
import { createOwnership } from '../../../../src/core/ownership.mjs';
import { createLedger } from '../../../../src/core/ledger.mjs';
import { createTreasury } from '../../../../src/core/economy.mjs';
import { createBuildings } from '../../../../src/core/buildings.mjs';
import { serializeState } from '../../../../src/core/serialize.mjs';

const BUDGET = Number(process.argv[2] ?? 150);
const SETUP = { width: 24, height: 18, seed: 7, players: ['p1', 'p2'], budget: BUDGET };
const TAX = 'medium';
const LIMIT = 30;
const ATTACK_MARGIN = 1.5;
const RESERVE = Number(process.argv[3] ?? 100);

/** An exact copy of a state, built from the parts' own published entries. */
function cloneState(state) {
  const ownership = createOwnership();
  for (const [k, owner] of state.ownership.entries()) {
    const [q, r] = k.split(',').map(Number);
    ownership.claim({ q, r }, owner, state.map);
  }
  for (const [playerId, k] of state.ownership.startEntries()) {
    const [q, r] = k.split(',').map(Number);
    ownership.setStart(playerId, { q, r }, state.map);
  }
  // Buildings are rebuilt through the module's own `build`, which charges gold and checks the tile's owner.
  // Both checks are worked around rather than skipped: the payer is a ledger with room in it, so a rebuild
  // cannot drop a building silently, and each building is placed on a throwaway ownership that gives its
  // owner the tile - because a captured tile keeps the building the previous owner raised on it, and that
  // building has to be in the clone even though its owner no longer owns the ground.
  const payer = createLedger(Object.fromEntries(Object.keys(state.taxLevels).map((playerId) => [playerId, 1_000_000_000])));
  const payerTreasury = createTreasury();
  const buildings = createBuildings();
  for (const entry of state.buildings.entries()) {
    const holder = createOwnership();
    const claimed = holder.claim({ q: entry.q, r: entry.r }, entry.playerId, state.map);
    if (!claimed.ok) throw new Error(`cannot place ${entry.type} at ${entry.q},${entry.r} in the clone: ${claimed.reason}`);
    const placed = buildings.build({
      map: state.map,
      ownership: holder,
      ledger: payer,
      treasury: payerTreasury,
      playerId: entry.playerId,
      tile: { q: entry.q, r: entry.r },
      type: entry.type,
      level: entry.level,
    });
    if (!placed.ok) throw new Error(`cannot rebuild ${entry.type} at ${entry.q},${entry.r} in the clone: ${placed.reason}`);
  }
  const ledger = createLedger(Object.fromEntries(state.ledger.entries()));
  const treasury = createTreasury();
  for (const [playerId, resource, amount] of state.treasury.entries()) treasury.credit(playerId, resource, amount);
  return {
    map: state.map,
    ownership,
    ledger,
    treasury,
    buildings,
    units: state.units.map((unit) => ({ ...unit })),
    taxLevels: { ...state.taxLevels },
    tick: state.tick,
  };
}
const at = (q, r) => ({ q, r });
const enemyTiles = (state, playerId) => tilesInOrder(state.map).filter((t) => {
  const owner = state.ownership.ownerOf(t);
  return owner !== null && owner !== playerId;
});
const nearEnemy = (state, playerId, tile, radius) => enemyTiles(state, playerId).some((e) => distance(at(e.q, e.r), at(tile.q, tile.r)) <= radius);

/** The crude policy: expand where it is safe, keep a small army, attack when the odds favour it. */
function decide(state, playerId, earlier) {
  const scratch = cloneState(state);
  if (earlier.length) step({ state: scratch, commands: earlier });
  const orders = [];
  const accepted = (command) => {
    const { outcomes } = step({ state: scratch, commands: [command] });
    if (!outcomes[0].ok) return false;
    orders.push(command);
    return true;
  };
  const enemies = enemyTiles(scratch, playerId);

  // 1. Attack where the real formula says the odds are good, best ratio first.
  const fights = [];
  for (const stack of recordsOf(scratch.units, playerId)) {
    for (const n of neighbors(stack.q, stack.r)) {
      const tile = scratch.map.tiles.get(key(n.q, n.r));
      if (!tile) continue;
      const owner = scratch.ownership.ownerOf(tile);
      if (owner === null || owner === playerId) continue;
      const mine = recordsAt(scratch.units, playerId, at(stack.q, stack.r));
      const theirs = recordsAt(scratch.units, owner, at(tile.q, tile.r));
      const attacking = powerOf({ map: scratch.map, ownership: scratch.ownership, buildings: scratch.buildings, playerId, tile: scratch.map.tiles.get(key(stack.q, stack.r)), units: mine, role: 'attacker' });
      const defending = powerOf({ map: scratch.map, ownership: scratch.ownership, buildings: scratch.buildings, playerId: owner, tile, units: theirs, role: 'defender' });
      if (!attacking.ok || !defending.ok) continue;
      // Finish: once the enemy is down to a handful of tiles, take them whatever the odds.
      const margin = enemies.length <= 5 ? 0 : ATTACK_MARGIN;
      if (attacking.P < margin * defending.P) continue;
      fights.push({ stack, tile, ratio: attacking.P / defending.P });
    }
  }
  fights.sort((a, b) => b.ratio - a.ratio || a.tile.q - b.tile.q || a.tile.r - b.tile.r);
  for (const fight of fights) {
    const type = fight.stack.type;
    const count = recordsAt(scratch.units, playerId, at(fight.stack.q, fight.stack.r)).find((r) => r.type === type).count;
    accepted({ type: 'move', playerId, from: at(fight.stack.q, fight.stack.r), to: at(fight.tile.q, fight.tile.r), unit: type, count });
  }

  // 2. Expand first: a tile compounds, a unit does not (T-008's D-005). Cheapest first, and among
  //    equals the tile that closes the distance to the enemy, because a match ends by meeting one.
  for (;;) {
    let best = null;
    for (const tile of tilesInOrder(scratch.map)) {
      if (tile.terrain === 'water') continue;
      if (scratch.ownership.ownerOf(tile) !== null) continue;
      if (!neighbors(tile.q, tile.r).some((n) => scratch.ownership.ownerOf(scratch.map.tiles.get(key(n.q, n.r)) ?? {}) === playerId)) continue;
      const cost = expansionCost({ map: scratch.map, ownership: scratch.ownership, playerId, tile });
      // Keep an army reserve: a nation that spends every coin on land owns the map and cannot take it.
      if (cost > scratch.ledger.balanceOf(playerId) - RESERVE) continue;
      const gap = enemies.length ? Math.min(...enemies.map((e) => distance(at(tile.q, tile.r), at(e.q, e.r)))) : 0;
      const score = cost + 3 * gap;
      if (!best || score < best.score) best = { tile, cost, score };
    }
    if (!best) break;
    if (!accepted({ type: 'expand', playerId, tile: at(best.tile.q, best.tile.r) })) break;
  }

  // 3. March towards the nearest enemy: a stack that is not at the front walks one tile a step along
  //    ground the nation already holds, so the army meets the enemy instead of standing at home.
  const front = enemies.length ? Math.min(...enemies.map((e) => distance(at(e.q, e.r), at(recordsOf(scratch.units, playerId)[0]?.q ?? 0, recordsOf(scratch.units, playerId)[0]?.r ?? 0)))) : 0;
  for (const stack of [...recordsOf(scratch.units, playerId)]) {
    if (!enemies.length) break;
    const mine = at(stack.q, stack.r);
    const gap = Math.min(...enemies.map((e) => distance(mine, at(e.q, e.r))));
    if (gap <= 1) continue;
    let step1 = null;
    for (const n of neighbors(stack.q, stack.r)) {
      const tile = scratch.map.tiles.get(key(n.q, n.r));
      if (!tile) continue;
      if (scratch.ownership.ownerOf(tile) !== playerId) continue;
      const closer = Math.min(...enemies.map((e) => distance(at(n.q, n.r), at(e.q, e.r))));
      if (closer < gap && (!step1 || closer < step1.closer)) step1 = { n, closer };
    }
    if (!step1) continue;
    const record = recordsAt(scratch.units, playerId, mine).find((r) => r.type === stack.type);
    if (!record) continue;
    accepted({ type: 'move', playerId, from: mine, to: at(step1.n.q, step1.n.r), unit: stack.type, count: record.count });
  }

  // 4. Recruit with what the tiles did not need, at the front where the men are used.
  const owned = tilesInOrder(scratch.map).filter((tile) => scratch.ownership.ownerOf(tile) === playerId);
  owned.sort((a, b) => {
    const da = enemies.length ? Math.min(...enemies.map((e) => distance(at(a.q, a.r), at(e.q, e.r)))) : 0;
    const db = enemies.length ? Math.min(...enemies.map((e) => distance(at(b.q, b.r), at(e.q, e.r)))) : 0;
    return da - db || a.q - b.q || a.r - b.r;
  });
  for (const tile of owned.slice(0, 3)) {
    while (scratch.ledger.balanceOf(playerId) >= 25) {
      if (!accepted({ type: 'recruit', playerId, tile: at(tile.q, tile.r), unit: 'infantry', count: 1 })) break;
    }
  }

  orders.push({ type: 'end-step', playerId });
  return orders;
}

const state = createState(SETUP);
const bytes = () => serializeState({ map: state.map, ownership: state.ownership, ledger: state.ledger, treasury: state.treasury, buildings: state.buildings, tick: state.tick, units: state.units });
console.log(`demo map ${SETUP.width}x${SETUP.height} seed ${SETUP.seed}, budget ${SETUP.budget}, reserve ${RESERVE}, attack margin ${ATTACK_MARGIN}`);
console.log(`run: node ${process.argv.slice(1).join(' ')}`);
console.log('');
console.log('step  p1 tiles  p1 units  p2 tiles  p2 units  controller  refusals');
let refusedTotal = 0;
for (let i = 0; i < LIMIT; i += 1) {
  const orders = [];
  for (const playerId of SETUP.players) orders.push(...decide(state, playerId, orders));
  const { outcomes } = step({ state, commands: orders });
  const refused = outcomes.filter((o) => !o.ok);
  refusedTotal += refused.length;
  const units = (id) => state.units.filter((u) => u.playerId === id).reduce((s, u) => s + u.count, 0);
  console.log(`${String(state.tick).padStart(4)}  ${String(state.ownership.ownedTiles('p1').length).padStart(8)}  ${String(units('p1')).padStart(8)}  ${String(state.ownership.ownedTiles('p2').length).padStart(8)}  ${String(units('p2')).padStart(8)}  ${String(mapController({ map: state.map, ownership: state.ownership })).padStart(10)}  ${String(refused.length).padStart(8)}`);
  if (refused.length) console.log(`   refused: ${refused.slice(0, 3).map((o) => JSON.stringify(o)).join(' | ')}  debug ${JSON.stringify({ bal: state.ledger.balanceOf('p2'), up: nationUpkeep({ map: state.map, ownership: state.ownership, playerId: 'p2', buildings: state.buildings, units: state.units }).upkeep.gold, ends: orders.filter((c) => c.type === 'end-step' && c.playerId === 'p2').length, idx: orders.findIndex((c) => c.type === 'end-step' && c.playerId === 'p2') })}`);
  if (mapController({ map: state.map, ownership: state.ownership }) !== null) break;
  if (state.ownership.ownedTiles('p1').length === 0 || state.ownership.ownedTiles('p2').length === 0) break;
}
console.log('');
console.log(`after ${state.tick} steps: p1 ${state.ownership.ownedTiles('p1').length} tiles, p2 ${state.ownership.ownedTiles('p2').length}, controller ${mapController({ map: state.map, ownership: state.ownership })}, refusals over the match ${refusedTotal}`);
console.log(`income p1: ${JSON.stringify(nationIncome({ map: state.map, ownership: state.ownership, playerId: 'p1', taxLevel: TAX }).income)}`);
console.log(`bytes: ${bytes().length} characters`);
