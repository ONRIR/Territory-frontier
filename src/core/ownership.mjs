/**
 * Who owns what (A7, A8, A9).
 *
 * The map never holds an owner (D-002). This is the only structure that does, and counts are
 * recomputed from the tiles on every read rather than cached, so they cannot drift.
 */

import { key, parseKey } from './hex.mjs';

export function createOwnership() {
  const owners = new Map(); // tile key -> player id
  const starts = new Map(); // player id -> tile key
  // Bumped on every change to `owners`, so a reader that caches a derived view of this ownership (T-018's pockets)
  // can tell a stale answer from a current one instead of walking the board again on every question.
  let version = 0;

  function ownerOf(tile) {
    return owners.get(key(tile.q, tile.r)) ?? null;
  }

  function countFor(playerId) {
    let n = 0;
    for (const owner of owners.values()) if (owner === playerId) n += 1;
    return n;
  }

  function counts() {
    const m = new Map();
    for (const owner of owners.values()) m.set(owner, (m.get(owner) || 0) + 1);
    return m;
  }

  function ownedTiles(playerId) {
    return [...owners.entries()].filter(([, o]) => o === playerId).map(([k]) => parseKey(k));
  }

  // T-028 (D-002): the expansion scan asks for a player's tiles once per candidate, and re-walking the owner map with a
  // `parseKey` per entry was 30.1% and 18.3% of a decide() call (T-020c's profile). This keeps the parsed list per player
  // and rebuilds it only when `version` moves, which is what `claim` and `transfer` bump - so a reader that caches it
  // cannot hold a stale answer any more than T-018's pockets can. It is a separate reader rather than a cache inside
  // `ownedTiles` because a caller sorts what `ownedTiles` returns (tests/unit/economy-one-home.test.mjs:58), and the
  // array here is frozen so nobody can reorder it for the next reader.
  const ownedCache = new Map(); // playerId -> { version, tiles }
  function ownedIndex(playerId) {
    const hit = ownedCache.get(playerId);
    if (hit && hit.version === version) return hit.tiles;
    const tiles = Object.freeze(ownedTiles(playerId));
    ownedCache.set(playerId, { version, tiles });
    return tiles;
  }

  /**
   * Claim an unowned tile. Used by expansion; refuses a tile that already has an owner.
   * Pass the map and it also refuses a tile that is not on it and a water tile, so the
   * invariant "no owner on water" holds for every caller, not only the one that remembers.
   */
  function claim(tile, playerId, map) {
    const k = key(tile.q, tile.r);
    if (map) {
      const t = map.tiles.get(k);
      if (!t) return { ok: false, reason: `tile ${k} is not on the map` };
      if (t.terrain === 'water') return { ok: false, reason: `tile ${k} is water` };
    }
    if (owners.has(k)) return { ok: false, reason: `tile ${k} already has an owner` };
    owners.set(k, playerId);
    version += 1;
    return { ok: true };
  }

  /**
   * Move a tile from one player to another. A8: an unowned tile or a tile the player already
   * owns is a no-op, and a tile owned by someone else is refused.
   */
  function transfer(tile, fromPlayerId, toPlayerId) {
    const k = key(tile.q, tile.r);
    const actual = owners.get(k) ?? null;
    if (actual === null) return { ok: true, noop: true, reason: `tile ${k} is owned by nobody` };
    if (actual === toPlayerId) return { ok: true, noop: true, reason: `${toPlayerId} already owns ${k}` };
    if (actual !== fromPlayerId) return { ok: false, reason: `${fromPlayerId} does not own ${k}` };
    owners.set(k, toPlayerId);
    version += 1;
    return { ok: true, noop: false };
  }

  /** One designated start tile per player (A9). */
  function setStart(playerId, tile, map) {
    const k = key(tile.q, tile.r);
    const t = map.tiles.get(k);
    if (!t) return { ok: false, reason: `tile ${k} is not on the map` };
    if (t.terrain === 'water') return { ok: false, reason: `tile ${k} is water` };
    const held = owners.get(k) ?? null;
    if (held !== null) return { ok: false, reason: `tile ${k} is already owned by ${held}` };
    for (const [other, otherKey] of starts) {
      if (other !== playerId && otherKey === k) {
        return { ok: false, reason: `tile ${k} is already ${other}'s start` };
      }
    }
    // Set once (O-11). Re-setting the same tile is a no-op that succeeds; a different tile is
    // refused, or a player with no tiles could move their start to wherever it pays off.
    const existing = starts.get(playerId);
    if (existing !== undefined && existing !== k) {
      return { ok: false, reason: `${playerId} already has start ${existing}; a start tile is set once` };
    }
    starts.set(playerId, k);
    return { ok: true };
  }

  function startOf(playerId) {
    const k = starts.get(playerId);
    return k ? parseKey(k) : null;
  }

  /** Sorted entries, for the serializer (D-006). */
  function entries() {
    return [...owners.entries()].sort((a, b) => {
      const A = parseKey(a[0]);
      const B = parseKey(b[0]);
      return (A.q - B.q) || (A.r - B.r);
    });
  }

  function startEntries() {
    return [...starts.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  }

  return {
    ownerOf, countFor, counts, ownedTiles, ownedIndex, claim, transfer,
    setStart, startOf, entries, startEntries,
    totalOwned: () => owners.size,
    version: () => version,
  };
}
