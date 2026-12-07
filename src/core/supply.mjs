/**
 * Supply (T-010): how far a force can fight from what feeds it.
 *
 * One exported function, because section 4.2's S factor comes from here and nowhere else
 * (D-003). A tile's supply is an integer percentage, 10 to 100: full on a tile carrying a
 * source, four less for every step of distance through the nation's own land, floored at 10
 * (D-001). A source's level buys free steps of reach (D-005). Distance is a walk over owned
 * land, so water and other nations break a line (D-004).
 */

import { key, neighborsOnGrid } from './hex.mjs';

/** D-001's numbers. */
const FULL = 100;
const STEP = 4;
const FLOOR = 10;

/** D-002: the three of T-009's twelve that section 7.5 names and the code actually has. */
const SOURCE_TYPES = Object.freeze(['warehouse', 'rail-station', 'harbour']);

/** The value one source gives a tile at `steps` away, with `free` steps of full value first. */
function valueAt(steps, free) {
  const paid = steps > free ? steps - free : 0;
  return FULL - STEP * paid;
}

/**
 * The best value one source gives this nation's tiles: a breadth-first walk over the tiles the
 * nation owns, stopping where the floor is reached. Returns the map of tile key to value.
 */
function fromSource(map, ownership, playerId, source) {
  const free = source.level - 1;
  const lastStep = free + Math.ceil((FULL - FLOOR) / STEP); // beyond this every tile is the floor
  const values = new Map();
  const start = key(source.q, source.r);
  values.set(start, valueAt(0, free));
  const queue = [{ q: source.q, r: source.r, d: 0 }];
  for (let i = 0; i < queue.length; i += 1) {
    const cur = queue[i];
    if (cur.d >= lastStep) continue;
    for (const n of neighborsOnGrid(cur.q, cur.r, map.width, map.height)) {
      const k = key(n.q, n.r);
      if (values.has(k)) continue;
      if (!map.tiles.has(k)) continue;
      if (ownership.ownerOf(n) !== playerId) continue;
      const d = cur.d + 1;
      values.set(k, valueAt(d, free));
      queue.push({ q: n.q, r: n.r, d });
    }
  }
  return values;
}

/**
 * The supply value of one tile for one nation (D-003). The single entry point: T-012's S comes
 * from here and no other module computes a supply value.
 *
 * @returns {{ok: true, supply: number}} or {{ok: false, reason: string}}
 */
export function supplyAt({ map, ownership, buildings, playerId, tile }) {
  if (!map || typeof map.tiles?.has !== 'function') {
    return { ok: false, reason: 'supplyAt needs a map' };
  }
  if (!ownership || typeof ownership.ownerOf !== 'function') {
    return { ok: false, reason: 'supplyAt needs an ownership' };
  }
  if (!buildings || typeof buildings.entries !== 'function') {
    return { ok: false, reason: 'supplyAt needs a buildings store' };
  }
  if (typeof playerId !== 'string' || playerId.length === 0) {
    return { ok: false, reason: 'supplyAt needs a player id' };
  }
  if (!tile || !Number.isInteger(tile.q) || !Number.isInteger(tile.r)) {
    return { ok: false, reason: 'supplyAt needs a tile with integer q and r' };
  }

  const tileKey = key(tile.q, tile.r);
  if (!map.tiles.has(tileKey)) {
    return { ok: false, reason: `tile ${tileKey} is not on the map` };
  }
  if (ownership.ownerOf(tile) !== playerId) {
    return { ok: false, reason: `tile ${tileKey} is not owned by ${playerId}` };
  }

  const sources = buildings.entries().filter((entry) => (
    entry.playerId === playerId
    && SOURCE_TYPES.includes(entry.type)
    && ownership.ownerOf({ q: entry.q, r: entry.r }) === playerId
  ));

  // D-002: a nation with no source is at the floor everywhere.
  if (sources.length === 0) return { ok: true, supply: FLOOR };

  // The floor is this starting value and nothing else: a tile the walk reaches with less than
  // the floor keeps the floor, and so does a tile no source can reach at all (D-001).
  let best = FLOOR;
  for (const source of sources) {
    const values = fromSource(map, ownership, playerId, source);
    const value = values.get(tileKey);
    if (value !== undefined && value > best) best = value;
  }
  return { ok: true, supply: best };
}
