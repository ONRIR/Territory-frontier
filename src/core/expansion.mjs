/**
 * The expansion rule (A9, A10, A11).
 *
 * Five refusals in a fixed order, then an exact integer cost, then one deduction. Every check
 * happens before any mutation, so a refused expansion changes nothing at all.
 */

import { key, distance, neighbors } from './hex.mjs';
import { TERRAINS } from './map.mjs';

const EXPAND_BASE_COST = 10;

/** The cost of taking a tile, from D-003. Always a positive integer for a legal target. */
export function expansionCost({ map, ownership, playerId, tile }) {
  const t = map.tiles.get(key(tile.q, tile.r));
  if (!t) throw new Error(`tile ${key(tile.q, tile.r)} is not on the map`);

  // T-028 (D-002, D-004): the parsed owned list comes from `ownedIndex` when the ownership offers one, and falls back to
  // `ownedTiles` when it does not, so a hand-built ownership in a test keeps working. The nearest distance is a loop
  // rather than `Math.min(...spread)`: the same integers, no array per call, and no argument limit on a large board.
  const owned = (ownership.ownedIndex ?? ownership.ownedTiles)(playerId);
  let nearest = 0; // a player's first tile is at distance 0 from the nearest tile it owns
  if (owned.length > 0) {
    nearest = Infinity;
    for (const o of owned) {
      const d = distance(o, t);
      if (d < nearest) nearest = d;
    }
  }

  const distanceFactor = 1 + 2 * Math.max(0, nearest - 1); // clamped: 0 and 1 cost the same
  const terrainFactor = TERRAINS[t.terrain].difficulty;
  const valueFactor = 1 + Math.floor(t.resource / 4);
  return Math.ceil((EXPAND_BASE_COST * distanceFactor * terrainFactor * valueFactor) / 4);
}

/** Whether the player may take this tile, and if not, why. Pure: changes nothing. */
export function canExpand({ map, ownership, ledger, playerId, tile }) {
  const k = key(tile.q, tile.r);
  const t = map.tiles.get(k);
  if (!t) return { ok: false, reason: `tile ${k} is not on the map` };
  if (t.terrain === 'water') return { ok: false, reason: `tile ${k} is water; land expansion cannot take it` };
  if (ownership.ownerOf(t) === playerId) return { ok: false, reason: `${playerId} already owns ${k}` };
  const held = ownership.ownerOf(t);
  if (held !== null) return { ok: false, reason: `tile ${k} is already owned by ${held}; expansion takes unowned tiles` };

  const owned = (ownership.ownedIndex ?? ownership.ownedTiles)(playerId);
  if (owned.length === 0) {
    const start = ownership.startOf(playerId);
    if (!start) return { ok: false, reason: `${playerId} has no start tile and owns nothing` };
    if (start.q !== t.q || start.r !== t.r) {
      return { ok: false, reason: `${playerId} owns nothing, so it may only take its start tile ${key(start.q, start.r)}` };
    }
  } else {
    const adjacent = neighbors(t.q, t.r).some((n) => ownership.ownerOf(n) === playerId);
    if (!adjacent) return { ok: false, reason: `tile ${k} is not adjacent to any tile ${playerId} owns` };
  }

  const cost = expansionCost({ map, ownership, playerId, tile: t });
  if (ledger.balanceOf(playerId) < cost) {
    return { ok: false, reason: `${playerId} has ${ledger.balanceOf(playerId)}, cannot pay ${cost} for ${k}`, cost };
  }
  return { ok: true, cost };
}

/** Take the tile. Returns { ok, cost, balance } or { ok: false, reason }, changing nothing on refusal. */
export function expand({ map, ownership, ledger, playerId, tile }) {
  const verdict = canExpand({ map, ownership, ledger, playerId, tile });
  if (!verdict.ok) return verdict;

  const t = map.tiles.get(key(tile.q, tile.r));
  const payment = ledger.debit(playerId, verdict.cost);
  if (!payment.ok) return { ok: false, reason: payment.reason }; // unreachable, canExpand checked

  const claimed = ownership.claim(t, playerId, map);
  if (!claimed.ok) {
    // Unreachable while canExpand refuses an owned tile. If it ever happens, the money goes back.
    ledger.credit(playerId, verdict.cost);
    return { ok: false, reason: claimed.reason };
  }

  return { ok: true, cost: verdict.cost, balance: payment.balance };
}
