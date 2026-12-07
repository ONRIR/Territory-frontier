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

  /** Claim an unowned tile. Used by expansion; refuses a tile that already has an owner. */
  function claim(tile, playerId) {
    const k = key(tile.q, tile.r);
    if (owners.has(k)) return { ok: false, reason: `tile ${k} already has an owner` };
    owners.set(k, playerId);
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
    ownerOf, countFor, counts, ownedTiles, claim, transfer,
    setStart, startOf, entries, startEntries,
    totalOwned: () => owners.size,
  };
}
