/**
 * Buildings (T-009, A1-A4): the design document's twelve types, five levels each, what they cost and
 * what they do to the economy they pay into.
 *
 * The records this module implements: D-001 (the types, their production and what the six that wait
 * for a system produce - nothing), D-002 (the cost curve, one closed form), D-003 (how the economy
 * reads a building), D-004 (the store, the refusals, the byte form), D-005 (upkeep whole or idle).
 *
 * Integers only, no clock, no randomness: every function is a pure function of the state it is given,
 * and every refusal is decided before anything is written.
 */

import { key } from './hex.mjs';
import { spend } from './economy.mjs';

export const MAX_LEVEL = 5;

/** D-001's table, in the document's section 7.2 order. `produces` is null for the six that wait. */
export const BUILDING_TABLE = Object.freeze({
  city: Object.freeze({ purpose: 'population and army capacity', produces: 'gold', rate: 3, upkeep: 2, waits: null }),
  factory: Object.freeze({ purpose: 'manufacturing equipment', produces: 'minerals', rate: 2, upkeep: 3, waits: null }),
  'iron-mine': Object.freeze({ purpose: 'iron production', produces: 'iron', rate: 2, upkeep: 2, waits: null }),
  'oil-refinery': Object.freeze({ purpose: 'fuel production', produces: 'oil', rate: 1, upkeep: 3, waits: null }),
  'power-plant': Object.freeze({ purpose: 'electricity production', produces: 'energy', rate: 3, upkeep: 2, waits: null }),
  harbour: Object.freeze({ purpose: 'trade and ships', produces: null, rate: 0, upkeep: 3, waits: "T-012's fleets" }),
  'rail-station': Object.freeze({ purpose: 'land transport', produces: null, rate: 0, upkeep: 2, waits: 'the transport system' }),
  airport: Object.freeze({ purpose: 'aircraft operations', produces: null, rate: 0, upkeep: 4, waits: "T-012's aircraft" }),
  'research-centre': Object.freeze({ purpose: 'unlocking technology', produces: 'research', rate: 2, upkeep: 3, waits: null }),
  warehouse: Object.freeze({ purpose: 'storing resources', produces: null, rate: 0, upkeep: 1, waits: "T-010's storage" }),
  'trade-centre': Object.freeze({ purpose: 'facilitating exchange', produces: null, rate: 0, upkeep: 2, waits: 'the trade system' }),
  'command-centre': Object.freeze({ purpose: 'managing forces', produces: null, rate: 0, upkeep: 3, waits: "T-012's forces" }),
});

export const BUILDING_TYPES = Object.freeze(Object.keys(BUILDING_TABLE));

/** D-002's base cost per type. */
export const BASE_COST = Object.freeze({
  city: 30,
  factory: 35,
  'iron-mine': 30,
  'oil-refinery': 45,
  'power-plant': 30,
  harbour: 50,
  'rail-station': 40,
  airport: 60,
  'research-centre': 40,
  warehouse: 30,
  'trade-centre': 45,
  'command-centre': 55,
});

/**
 * The cost of reaching `level` in `type`, D-002's one normative form:
 * `ceil(base * 3^(level-1) / 2^(level-1))`, computed in integers. Level 5 of the cheapest base is 152
 * and of the dearest is 304; the record's ladders are these numbers.
 */
export function costOf(type, level) {
  if (!Object.hasOwn(BASE_COST, type)) throw new Error(`${type} is not one of the twelve building types`);
  if (!Number.isInteger(level) || level < 1 || level > MAX_LEVEL) {
    throw new Error(`level must be an integer from 1 to ${MAX_LEVEL}, got ${level}`);
  }
  const numerator = 3 ** (level - 1);
  const denominator = 2 ** (level - 1);
  return Math.ceil((BASE_COST[type] * numerator) / denominator);
}

/** The five levels' costs for a type, for the tests and for a UI that wants the ladder. */
export function ladderOf(type) {
  return Array.from({ length: MAX_LEVEL }, (_, index) => costOf(type, index + 1));
}

/**
 * The store (D-004): one building per tile, keyed by tile, holding a type and a level.
 * `productionOf` and `upkeepOf` are what the economy reads (D-003).
 */
export function createBuildings() {
  const placed = new Map(); // "q,r" -> { playerId, type, level }

  function buildingAt(tile) {
    const found = placed.get(key(tile.q, tile.r));
    return found === undefined ? null : { ...found };
  }

  /** Sorted by player, then by tile in map order, for the byte form (D-004). */
  function entries() {
    return [...placed.entries()]
      .map(([tileKey, building]) => {
        const [q, r] = tileKey.split(',').map(Number);
        return { q, r, playerId: building.playerId, type: building.type, level: building.level };
      })
      .sort((a, b) => String(a.playerId).localeCompare(String(b.playerId)) || a.q - b.q || a.r - b.r);
  }

  /** What a nation's buildings produce at their levels, before the tiles are counted (D-001). */
  function productionOf(playerId) {
    const totals = {};
    for (const building of placed.values()) {
      if (building.playerId !== playerId) continue;
      const row = BUILDING_TABLE[building.type];
      if (row.produces === null) continue;
      totals[row.produces] = (totals[row.produces] || 0) + row.rate * building.level;
    }
    return totals;
  }

  /** What a nation's buildings cost to run, in gold, at their levels (D-001, D-003). */
  function upkeepOf(playerId) {
    let total = 0;
    for (const building of placed.values()) {
      if (building.playerId !== playerId) continue;
      total += BUILDING_TABLE[building.type].upkeep * building.level;
    }
    return total;
  }

  function countFor(playerId) {
    let n = 0;
    for (const building of placed.values()) if (building.playerId === playerId) n += 1;
    return n;
  }

  /**
   * Build a type on an owned, empty tile at a level. The refusals are decided in this order and each
   * one is decided before anything is written (D-004): the type, the tile's owner, the tile's
   * occupancy, the level, and then the cost through the economy's all-or-nothing spend.
   */
  function build({ map, ownership, ledger, treasury, playerId, tile, type, level = 1 }) {
    if (!Object.hasOwn(BUILDING_TABLE, type)) {
      return { ok: false, reason: `${type} is not one of the twelve building types` };
    }
    const held = ownership.ownerOf(tile);
    if (held !== playerId) {
      return {
        ok: false,
        reason: held === null ? `${playerId} does not own ${key(tile.q, tile.r)}` : `${key(tile.q, tile.r)} belongs to ${held}`,
      };
    }
    const existing = placed.get(key(tile.q, tile.r));
    if (existing !== undefined) {
      return { ok: false, reason: `${key(tile.q, tile.r)} already carries a ${existing.type} at level ${existing.level}` };
    }
    if (!Number.isInteger(level) || level < 1 || level > MAX_LEVEL) {
      return { ok: false, reason: `a building's level must be an integer from 1 to ${MAX_LEVEL}, got ${level}` };
    }
    const cost = costOf(type, level);
    const paid = spend({ map, ownership, ledger, treasury, playerId }, { gold: cost });
    if (!paid.ok) return { ok: false, reason: paid.reason, cost };
    placed.set(key(tile.q, tile.r), { playerId, type, level });
    return { ok: true, cost, balance: ledger.balanceOf(playerId) };
  }

  /**
   * Raise a building one level, at the difference between the two levels' costs (D-002). A tile with no
   * building is refused rather than given one (A2's third clause).
   */
  function upgrade({ map, ownership, ledger, treasury, playerId, tile }) {
    const existing = placed.get(key(tile.q, tile.r));
    if (existing === undefined) {
      return { ok: false, reason: `${key(tile.q, tile.r)} carries no building to upgrade` };
    }
    if (existing.playerId !== playerId) {
      return { ok: false, reason: `${key(tile.q, tile.r)} carries ${existing.playerId}'s ${existing.type}` };
    }
    const next = existing.level + 1;
    if (next > MAX_LEVEL) {
      return { ok: false, reason: `${existing.type} at ${key(tile.q, tile.r)} is already at level ${MAX_LEVEL}` };
    }
    const cost = costOf(existing.type, next) - costOf(existing.type, existing.level);
    const paid = spend({ map, ownership, ledger, treasury, playerId }, { gold: cost });
    if (!paid.ok) return { ok: false, reason: paid.reason, cost };
    placed.set(key(tile.q, tile.r), { playerId, type: existing.type, level: next });
    return { ok: true, cost, level: next, balance: ledger.balanceOf(playerId) };
  }

  return { buildingAt, entries, productionOf, upkeepOf, countFor, build, upgrade };
}
