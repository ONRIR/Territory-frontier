/**
 * Deterministic map generation (A4, A5, A6).
 *
 * The map is immutable after generation (D-002): a tile holds terrain, population and
 * resource, and never an owner. Everything here is a pure function of the seed.
 */

import { key, toAxial, toOffset, neighborsOnGrid } from './hex.mjs';

/** The terrain table (D-004). difficulty feeds the expansion cost, movement is for later. */
export const TERRAINS = Object.freeze({
  plains: { difficulty: 1, movement: 1, population: [6, 14], resource: [0, 4] },
  forest: { difficulty: 2, movement: 2, population: [2, 8], resource: [2, 8] },
  desert: { difficulty: 3, movement: 2, population: [0, 3], resource: [0, 2] },
  mountains: { difficulty: 4, movement: 3, population: [0, 2], resource: [4, 12] },
  river: { difficulty: 2, movement: 1, population: [4, 10], resource: [1, 5] },
  water: { difficulty: 3, movement: 3, population: [0, 0], resource: [0, 3] },
});

export const TERRAIN_NAMES = Object.freeze(Object.keys(TERRAINS));

/** A 32-bit integer hash. The only source of variation in the generator. */
function hash32(q, r, seed) {
  let h = (seed >>> 0) ^ Math.imul(q, 0x27d4eb2d) ^ Math.imul(r, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x2545f491);
  h = Math.imul(h ^ (h >>> 13), 0x27d4eb2d);
  return (h ^ (h >>> 16)) >>> 0;
}

function classify(elevation, moisture) {
  if (elevation < 14) return 'water';
  if (elevation >= 82) return 'mountains';
  if (moisture >= 66) return 'forest';
  if (moisture <= 18) return 'desert';
  if (elevation % 29 === 0 && elevation < 82) return 'river';
  return 'plains';
}

/**
 * One smoothing pass: a tile takes the most common terrain among itself and its on-grid
 * neighbours, ties going to its own terrain. This turns per-tile noise into regions, which is
 * what the design's "small adjacent regions" means.
 */
function smooth(initial, width, height) {
  const out = new Map();
  for (const [k, tile] of initial) {
    const tally = new Map();
    const bump = (name, weight) => tally.set(name, (tally.get(name) || 0) + weight);
    bump(tile.terrain, 2); // the tile counts double, so a tie keeps its own terrain
    for (const n of neighborsOnGrid(tile.q, tile.r, width, height)) {
      const other = initial.get(key(n.q, n.r));
      if (other) bump(other.terrain, 1);
    }
    let best = tile.terrain;
    let bestScore = -1;
    for (const name of TERRAIN_NAMES) {
      const score = tally.get(name) || 0;
      if (score > bestScore) { best = name; bestScore = score; }
    }
    out.set(k, { ...tile, terrain: best });
  }
  return out;
}

/**
 * A map always carries more than one terrain once it is larger than a handful of tiles (A5).
 * If noise and smoothing ever collapse to a single terrain, the lowest tile becomes water and
 * the highest becomes mountains. Deterministic, and stated here rather than left to chance.
 */
function ensureVariety(tiles) {
  const seen = new Set();
  for (const tile of tiles.values()) seen.add(tile.terrain);
  if (seen.size > 1 || tiles.size < 5) return tiles;
  const ordered = [...tiles.values()].sort((a, b) => (a.q - b.q) || (a.r - b.r));
  const first = ordered[0];
  const last = ordered[ordered.length - 1];
  tiles.set(key(first.q, first.r), { ...first, terrain: 'water' });
  tiles.set(key(last.q, last.r), { ...last, terrain: 'mountains' });
  return tiles;
}

function values(rngIndex, tile, seed, field) {
  const [min, max] = TERRAINS[tile.terrain][field];
  if (max === min) return min;
  return min + (hash32(tile.q, tile.r, seed + rngIndex) % (max - min + 1));
}

/** The sum of every tile's population and resource, overall and per terrain (A6). */
export function mapTotals(map) {
  const totals = { population: 0, resource: 0, byTerrain: {} };
  for (const name of TERRAIN_NAMES) totals.byTerrain[name] = { population: 0, resource: 0, tiles: 0 };
  for (const tile of map.tiles.values()) {
    totals.population += tile.population;
    totals.resource += tile.resource;
    const t = totals.byTerrain[tile.terrain];
    t.population += tile.population;
    t.resource += tile.resource;
    t.tiles += 1;
  }
  return totals;
}

export function generateMap({ width, height, seed }) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error(`a map needs positive integer width and height, got ${width}x${height}`);
  }
  if (!Number.isInteger(seed)) throw new Error(`a map needs an integer seed, got ${seed}`);

  const initial = new Map();
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const { q, r } = toAxial({ col, row });
      const elevation = hash32(q, r, seed) % 100;
      const moisture = hash32(q, r, seed + 101) % 100;
      initial.set(key(q, r), { q, r, terrain: classify(elevation, moisture) });
    }
  }

  const smoothed = ensureVariety(smooth(initial, width, height));

  const tiles = new Map();
  for (const [k, tile] of smoothed) {
    tiles.set(k, {
      q: tile.q,
      r: tile.r,
      terrain: tile.terrain,
      population: values(7, tile, seed, 'population'),
      resource: values(13, tile, seed, 'resource'),
    });
  }

  const map = { width, height, seed, tiles };
  map.totals = mapTotals(map);
  return map;
}

export function tileAt(map, q, r) {
  return map.tiles.get(key(q, r)) || null;
}

/** Every tile in a fixed order: ascending q, then r. Used by the serializer. */
export function tilesInOrder(map) {
  return [...map.tiles.values()].sort((a, b) => (a.q - b.q) || (a.r - b.r));
}

export { toOffset };
