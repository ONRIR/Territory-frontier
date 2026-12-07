/**
 * Axial hex coordinates (D-001).
 *
 * A tile is addressed by two integers (q, r) and identified by the string key "q,r".
 * Six neighbours, one integer distance, no floating point in any rule.
 */

export const DIRECTIONS = Object.freeze([
  [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1],
]);

/** The identity of a tile. Everything that stores per-tile data is keyed by this. */
export function key(q, r) {
  return `${q},${r}`;
}

export function parseKey(k) {
  const comma = k.indexOf(',');
  if (comma < 0) throw new Error(`not a tile key: ${k}`);
  return { q: Number(k.slice(0, comma)), r: Number(k.slice(comma + 1)) };
}

export function sameTile(a, b) {
  return a.q === b.q && a.r === b.r;
}

/** The six tiles at distance 1, in a fixed order so nothing depends on iteration order. */
export function neighbors(q, r) {
  return DIRECTIONS.map(([dq, dr]) => ({ q: q + dq, r: r + dr }));
}

/** Hex distance in steps: zero to itself, one to a neighbour, symmetric, a metric. */
export function distance(a, b) {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/** Every tile at exactly `radius` steps from the centre: 6 * radius tiles for radius > 0. */
export function ring(center, radius) {
  if (!Number.isInteger(radius) || radius < 0) throw new Error('radius must be a non-negative integer');
  if (radius === 0) return [{ q: center.q, r: center.r }];
  const out = [];
  let tile = {
    q: center.q + DIRECTIONS[4][0] * radius,
    r: center.r + DIRECTIONS[4][1] * radius,
  };
  for (let side = 0; side < 6; side += 1) {
    for (let step = 0; step < radius; step += 1) {
      out.push({ q: tile.q, r: tile.r });
      tile = { q: tile.q + DIRECTIONS[side][0], r: tile.r + DIRECTIONS[side][1] };
    }
  }
  return out;
}

/**
 * Offset (column/row) conversion for rendering later: odd-r layout, where odd rows are
 * shifted right. Round-trips exactly, including for negative coordinates.
 */
export function toOffset(tile) {
  const { q, r } = tile;
  return { col: q + (r - (r & 1)) / 2, row: r };
}

export function toAxial(offset) {
  const { col, row } = offset;
  return { q: col - (row - (row & 1)) / 2, r: row };
}

/** The neighbours of a tile that fall inside a width x height offset grid, in a fixed order. */
export function neighborsOnGrid(q, r, width, height) {
  return neighbors(q, r).filter((t) => {
    const { col, row } = toOffset(t);
    return col >= 0 && col < width && row >= 0 && row < height;
  });
}
