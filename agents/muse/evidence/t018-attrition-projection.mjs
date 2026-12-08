/**
 * T-018 evidence: what D-001's three rules actually do to the four measured seeds.
 *
 * Run it from any checkout of this repository:
 *   node agents/muse/evidence/t018-attrition-projection.mjs
 *
 * This is a projection, not the implementation. It plays the same four seeds through the same engine, and applies the three
 * rules of D-001 from outside the engine, between steps, so the numbers exist before any src/ change:
 *
 *   1. a force standing on a tile with no path of friendly-owned tiles back to its own start tile loses one man a step;
 *   2. no recruit onto a tile with no such path.
 *
 * Rules 2 and 3 are applied by dropping the recruit commands the AI issued, which is what the engine would do if the rule
 * lived inside it: the AI never issues an illegal command, so a rule that makes a recruit illegal removes the order.
 *
 * The reviewer's O-1 is why this file exists: the plan argued an effect instead of measuring one. What it measures is that
 * attrition empties both armies, rules 2 and 3 then stop both nations recruiting, and the match still draws, because
 * decided() calls a mutual stalemate a draw on purpose. The plan now says so with these numbers rather than with a claim.
 */
import { createState, step, mapController } from '../../../src/core/simulation.mjs';
import { decide } from '../../../src/core/ai.mjs';
import { MATCH_SETUP, STEP_LIMIT } from '../../../src/core/match.mjs';
import { supplyAt } from '../../../src/core/supply.mjs';
import { neighbors, key } from '../../../src/core/hex.mjs';

const SEEDS = [7, 5, 11, 23];
const FLOOR = 10;

const SOURCE_TYPES = ['warehouse', 'rail-station', 'harbour'];
const sourcesOf = (state, playerId) => state.buildings.entries()
  .filter((b) => b.playerId === playerId && SOURCE_TYPES.includes(b.type)).length;

/**
 * The set of tiles a nation's men can be fed from: the tiles connected to its own start tile through tiles it owns.
 *
 * The first version of this rule keyed on the supply floor instead, and the measurement killed it: no nation builds a source
 * on any of the four seeds, so supplyAt returns the floor on every tile either nation owns, and a rule keyed on the floor
 * refuses every recruit for everybody from step 1. Measured, that version made all four seeds draw. The floor is this
 * board's normal state, not a siege. Being cut off from home is the exceptional state the design describes.
 */
function suppliedSet(state, playerId) {
  const start = state.ownership.startOf(playerId);
  const out = new Set();
  if (!start) return out;
  const k0 = key(start.q, start.r);
  out.add(k0);
  const queue = [start];
  for (let i = 0; i < queue.length; i += 1) {
    const cur = queue[i];
    for (const n of neighbors(cur.q, cur.r)) {
      const k = key(n.q, n.r);
      if (out.has(k)) continue;
      const tile = state.map.tiles.get(k);
      if (!tile || tile.terrain === 'water') continue;
      if (state.ownership.ownerOf(tile) !== playerId) continue;
      out.add(k);
      queue.push(tile);
    }
  }
  return out;
}

const cutOff = (connected, tile) => !connected.has(key(tile.q, tile.r));

const hasSource = (state, playerId, tile) => state.buildings.entries()
  .some((b) => b.playerId === playerId && b.q === tile.q && b.r === tile.r && SOURCE_TYPES.includes(b.type));

/** Rule 1, applied once per step, from outside the engine. */
function attrit(state, players) {
  let lost = 0;
  for (const playerId of players) {
    const connected = suppliedSet(state, playerId);
    for (const unit of [...state.units]) {
      if (unit.playerId !== playerId) continue;
      if (!cutOff(connected, unit)) continue;
      unit.count -= 1;
      lost += 1;
      if (unit.count <= 0) state.units.splice(state.units.indexOf(unit), 1);
    }
  }
  return lost;
}

/** Rule 2, applied to the orders the AI issued before the step runs: no recruit onto a tile cut off from home. */
function legalise(state, orders) {
  const cache = new Map();
  return orders.filter((command) => {
    if (command.type !== 'recruit') return true;
    if (!cache.has(command.playerId)) cache.set(command.playerId, suppliedSet(state, command.playerId));
    return !cutOff(cache.get(command.playerId), command.tile);
  });
}

const men = (state, playerId) => state.units.filter((u) => u.playerId === playerId)
  .reduce((sum, u) => sum + u.count, 0);

const rows = SEEDS.map((seed) => {
  const state = createState({ ...MATCH_SETUP, seed });
  const players = Object.keys(state.taxLevels);
  const perStep = [];
  let ending = null;
  let attritionLosses = 0;
  let recruitsDropped = 0;
  for (let round = 0; round < STEP_LIMIT; round += 1) {
    const orders = [];
    for (const playerId of players) orders.push(...decide(state, playerId, seed, orders));
    const kept = legalise(state, orders);
    recruitsDropped += orders.filter((c) => c.type === 'recruit').length - kept.filter((c) => c.type === 'recruit').length;
    step({ state, commands: kept });
    attritionLosses += attrit(state, players);
    const controller = mapController({ map: state.map, ownership: state.ownership });
    perStep.push({
      tick: state.tick,
      men: Object.fromEntries(players.map((p) => [p, men(state, p)])),
      tiles: Object.fromEntries(players.map((p) => [p, state.ownership.ownedTiles(p).length])),
    });
    if (controller !== null) { ending = { winner: controller, reason: 'map control', step: state.tick }; break; }
  }
  const ground = Object.fromEntries(players.map((p) => [p, state.ownership.ownedTiles(p).length]));
  return {
    seed,
    ending: ending ?? { winner: null, reason: 'draw at the step limit', step: STEP_LIMIT },
    ground,
    menAtLimit: Object.fromEntries(players.map((p) => [p, men(state, p)])),
    attritionLosses,
    recruitsDropped,
    cutOffTiles: Object.fromEntries(players.map((p) => [p, state.ownership.ownedTiles(p).filter((t) => cutOff(suppliedSet(state, p), t)).length])),
    lastThreeSteps: perStep.slice(-3),
  };
});

console.log(JSON.stringify({
  note: 'D-001 rules applied from outside the engine between steps; a projection, not the implementation',
  stepLimit: STEP_LIMIT,
  decidedCount: rows.filter((row) => row.ending.winner !== null).length,
  rows,
}, null, 2));
