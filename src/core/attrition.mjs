/**
 * Siege and attrition (T-018, D-001 as revised): a force with no friendly path home loses men, and no recruit goes into a
 * pocket.
 *
 * Home is the nation's start tile while it holds it. When it does not hold it, home is the largest connected component of the
 * tiles it does hold, ties broken by the lowest tile id so the answer is deterministic (Main's ruling, 2026-12-08 07:41 EET).
 * Taking the start tile therefore moves the reference to the biggest piece the nation still holds; it does not turn every tile
 * into a pocket and drain the army in one step, which is what a rule that only knew about the start tile would do.
 *
 * One entry point for the question "which tiles are cut off", so a second definition of a pocket cannot drift from this one.
 * Nothing here reads the supply value: `supplyAt` answers a different question (how well a force fights), and the first version
 * of this rule keyed on the supply floor was measured and withdrawn - with no source built anywhere, the floor is the board's
 * normal state and that rule stopped the game on step 1 (D-001's revision, and the projection in the task's evidence).
 */

import { key, neighborsOnGrid } from './hex.mjs';
import { tilesInOrder } from './map.mjs';

/** The tiles one nation holds, in map order, so every walk here is deterministic. */
function ownedInOrder(map, ownership, playerId) {
  return tilesInOrder(map).filter((tile) => ownership.ownerOf(tile) === playerId);
}

/** Every tile reachable from `start` through tiles this nation owns. */
function componentFrom(map, ownership, playerId, start) {
  const seen = new Set([key(start.q, start.r)]);
  const queue = [start];
  for (let i = 0; i < queue.length; i += 1) {
    const cur = queue[i];
    for (const n of neighborsOnGrid(cur.q, cur.r, map.width, map.height)) {
      const k = key(n.q, n.r);
      if (seen.has(k)) continue;
      const tile = map.tiles.get(k);
      if (!tile) continue;
      if (ownership.ownerOf(tile) !== playerId) continue;
      seen.add(k);
      queue.push(tile);
    }
  }
  return seen;
}

/**
 * One labelling pass over the tiles a nation holds: every connected component in map order, plus each tile's component index.
 * A flood fill per owned tile answers the same question in quadratic time, and that is what made the four-seed harness take
 * minutes instead of seconds; every caller below reads this one pass.
 */
function componentsOf(map, ownership, playerId) {
  const owned = ownedInOrder(map, ownership, playerId);
  const indexOf = new Map();
  const components = [];
  for (const tile of owned) {
    const k = key(tile.q, tile.r);
    if (indexOf.has(k)) continue;
    const members = componentFrom(map, ownership, playerId, tile);
    const index = components.length;
    for (const member of members) indexOf.set(member, index);
    components.push({ tiles: members, first: tile });
  }
  return { owned, components, indexOf };
}

/**
 * The index of the largest component, ties broken by the lowest tile id. Components arrive in map order, so the first
 * component of a given size is the one whose lowest tile id is lowest, and `>` keeps it.
 */
function largestComponent(components) {
  let best = -1;
  for (let i = 0; i < components.length; i += 1) {
    if (best === -1 || components[i].tiles.size > components[best].tiles.size) best = i;
  }
  return best;
}

/**
 * The tile a nation's men are fed from: its start tile while it holds it, otherwise the largest connected component it holds,
 * ties broken by the lowest tile id. `null` when it holds nothing.
 */
export function homeOf({ map, ownership, playerId }) {
  if (!map || typeof map.tiles?.has !== 'function') return null;
  if (!ownership || typeof ownership.ownerOf !== 'function') return null;
  const start = ownership.startOf(playerId);
  if (start && ownership.ownerOf(start) === playerId) return start;
  const { components } = componentsOf(map, ownership, playerId);
  if (components.length === 0) return null;
  return components[largestComponent(components)].first;
}

/**
 * Cached answers, one entry per ownership and player, keyed on the ownership's own version. The engine asks this question
 * for every recruit order and the AI asks it before it places one, so the walk is done when the board changed rather than
 * once per question; a cache that cannot see a stale entry would answer about ground that has since moved.
 */
const pocketCache = new WeakMap();

/** The keys of the tiles a nation holds that have no friendly path to its home tile. */
export function pocketTiles({ map, ownership, playerId }) {
  if (!map || typeof map.tiles?.has !== 'function') return new Set();
  if (!ownership || typeof ownership.ownerOf !== 'function') return new Set();
  const stamp = typeof ownership.version === 'function' ? ownership.version() : null;
  if (stamp !== null) {
    const byPlayer = pocketCache.get(ownership);
    const hit = byPlayer?.get(playerId);
    if (hit && hit.stamp === stamp && hit.map === map) return hit.pockets;
  }
  const { owned, components, indexOf } = componentsOf(map, ownership, playerId);
  if (components.length === 0) return new Set();
  const start = ownership.startOf(playerId);
  const home = start && ownership.ownerOf(start) === playerId
    ? indexOf.get(key(start.q, start.r))
    : largestComponent(components);
  const pocket = new Set();
  owned.forEach((tile) => {
    const k = key(tile.q, tile.r);
    if (indexOf.get(k) !== home) pocket.add(k);
  });
  if (stamp !== null) {
    const byPlayer = pocketCache.get(ownership) ?? new Map();
    byPlayer.set(playerId, { stamp, map, pockets: pocket });
    pocketCache.set(ownership, byPlayer);
  }
  return pocket;
}

/**
 * One step of attrition for one nation: every record standing on a tile cut off from home loses one man, taken from that
 * tile's largest record, and a record reduced to zero is removed. Mutates `units` in place, the way every other rule here does.
 *
 * @returns {{lost: number, tiles: string[]}} men lost and the tiles they were lost on.
 */
export function attritionFor({ map, ownership, playerId, units }) {
  const pockets = pocketTiles({ map, ownership, playerId });
  if (pockets.size === 0 || !Array.isArray(units)) return { lost: 0, tiles: [] };
  const lostOn = new Set();
  let lost = 0;
  for (const tileKey of pockets) {
    const here = units.filter((unit) => unit.playerId === playerId && key(unit.q, unit.r) === tileKey);
    if (here.length === 0) continue;
    const largest = here.reduce((a, b) => (b.count > a.count ? b : a));
    largest.count -= 1;
    lost += 1;
    lostOn.add(tileKey);
    if (largest.count <= 0) units.splice(units.indexOf(largest), 1);
  }
  return { lost, tiles: [...lostOn].sort() };
}
