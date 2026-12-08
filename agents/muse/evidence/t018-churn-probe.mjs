/**
 * T-018 evidence: what the churn is made of, on the two seeds the record calls churn cases (7 and 11).
 *
 * Run it from any checkout of this repository:
 *   node agents/muse/evidence/t018-churn-probe.mjs
 *
 * The plan for T-018 has to say which rule it lands and why, and a rule chosen from the shape of the ending
 * alone is a guess. This probe plays the same two seeds the harness measures, one step at a time, and prints
 * what each nation holds, what it spends its step on, and what supply the tiles its men stand on actually have.
 * It changes nothing: it reads the engine and reports.
 */
import { createState, step, mapController } from '../../../src/core/simulation.mjs';
import { decide } from '../../../src/core/ai.mjs';
import { MATCH_SETUP, STEP_LIMIT, cannotRecover } from '../../../src/core/match.mjs';
import { recordsOf } from '../../../src/core/army.mjs';
import { supplyAt } from '../../../src/core/supply.mjs';
import { neighbors } from '../../../src/core/hex.mjs';
import { key } from '../../../src/core/hex.mjs';

const SEEDS = [7, 11];
const SOURCE_TYPES = ['warehouse', 'rail-station', 'harbour'];

const unitsOn = (state, playerId, tile) =>
  recordsOf(state.units, playerId).filter((unit) => unit.q === tile.q && unit.r === tile.r)
    .reduce((sum, unit) => sum + unit.count, 0);
const armyOf = (state, playerId) => recordsOf(state.units, playerId)
  .reduce((sum, unit) => sum + unit.count, 0);
const typesOf = (state, playerId) => recordsOf(state.units, playerId)
  .reduce((counts, unit) => { counts[unit.type] = (counts[unit.type] || 0) + unit.count; return counts; }, {});

function census(state, players) {
  return players.map((playerId) => {
    const tiles = state.ownership.ownedTiles(playerId);
    const supplies = tiles.map((tile) => supplyAt({ map: state.map, ownership: state.ownership, buildings: state.buildings, playerId, tile }))
      .filter((r) => r.ok).map((r) => r.supply);
    const withMen = tiles.filter((tile) => unitsOn(state, playerId, tile) > 0);
    const sources = state.buildings.entries().filter((b) => b.playerId === playerId && SOURCE_TYPES.includes(b.type)).length;
    const front = tiles.filter((tile) => neighbors(tile.q, tile.r).some((n) => {
      const other = state.map.tiles.get(key(n.q, n.r));
      if (!other) return false;
      const owner = state.ownership.ownerOf(other);
      return owner !== null && owner !== playerId;
    })).length;
    return {
      playerId,
      tiles: tiles.length,
      men: armyOf(state, playerId),
      types: typesOf(state, playerId),
      gold: state.ledger.balanceOf(playerId),
      sources,
      tilesAtSupplyFloor: supplies.filter((s) => s <= 10).length,
      tilesWithMen: withMen.length,
      supplyOnTilesWithMen: withMen.map((tile) => supplyAt({ map: state.map, ownership: state.ownership, buildings: state.buildings, playerId, tile }).supply),
      frontTiles: front,
      cannotRecover: cannotRecover(state, playerId),
    };
  });
}

const rows = SEEDS.map((seed) => {
  const state = createState({ ...MATCH_SETUP, seed });
  const players = Object.keys(state.taxLevels);
  const perStep = [];
  let ending = null;
  for (let round = 0; round < STEP_LIMIT; round += 1) {
    const orders = [];
    const byPlayer = {};
    for (const playerId of players) {
      const mine = decide(state, playerId, seed, orders);
      orders.push(...mine);
      byPlayer[playerId] = mine.reduce((counts, command) => {
        counts[command.type] = (counts[command.type] || 0) + 1;
        return counts;
      }, {});
    }
    step({ state, commands: orders });
    const controller = mapController({ map: state.map, ownership: state.ownership });
    const last = census(state, players).map((row) => ({
      player: row.playerId, tiles: row.tiles, men: row.men, gold: row.gold, cannotRecover: row.cannotRecover,
    }));
    perStep.push({ tick: state.tick, orders: byPlayer, state: last });
    if (controller !== null) { ending = { winner: controller, reason: 'map control', step: state.tick }; break; }
    const stuck = players.filter((playerId) => cannotRecover(state, playerId));
    if (stuck.length === 1) {
      const other = players.find((id) => id !== stuck[0]);
      if (!cannotRecover(state, other)) { ending = { winner: other, reason: 'surrender', step: state.tick }; break; }
    }
  }
  const final = census(state, players);
  // The last six steps only: the shape of a churn is in the endgame, and forty steps of opening is noise.
  return { seed, ending, final, lastSixSteps: perStep.slice(-6) };
});

console.log(JSON.stringify({
  note: 'seeds 7 and 11, the drawn set after A-020; nothing here changes the engine',
  rows,
}, null, 2));
