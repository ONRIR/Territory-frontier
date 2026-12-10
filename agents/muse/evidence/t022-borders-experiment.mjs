/**
 * The borders comparison the owner asked to see in the page, as a module: five fixtures, three ways to draw them, and
 * the numbers each one costs.
 *
 * This is an instrument, not a renderer for the game: it draws the whole board at once (no camera, no viewport), and
 * it writes plain `<polygon>` and `<path>` strings rather than the game's scene and overlay data. What it does share
 * with the game is the geometry - `tilePolygon` from `src/render/layout.mjs` and the area-preserving irregular
 * tessellation from `t017a-irregular-geometry.mjs` - and the colours and seam width, which the page build injects from
 * `src/render/palette.mjs` and `src/render/scene.mjs` so the two cannot drift in silence.
 *
 * The three modes:
 *   today     the hex lattice the game draws now, one polygon per cell, a same-colour stroke at SEAM_WIDTH, and one
 *             border path per nation at the overlay's own colour and width.
 *   irregular the same drawing on the irregular tessellation: same cell count, same owners, same edges, jittered
 *             vertices that every cell touching them agrees on.
 *   bare      the irregular cells with the seam stroke switched off, so a crack would be visible if there were one.
 *
 * The one property the study cared about is measured, not argued: `sharedEdges` counts the edges two cells both use,
 * and `cracks` counts the cells whose own boundary does not coincide with the boundary its neighbour has, which is what
 * a per-cell scale produces and a per-vertex displacement cannot.
 */

import { buildBoard } from './t017a-irregular-geometry.mjs';

const HEX_SQRT3 = Math.sqrt(3);

/**
 * `tilePolygon` from `src/render/layout.mjs`, restated here for one reason: the page inlines its modules into one
 * script scope, and `layout.mjs` and `t017a-irregular-geometry.mjs` both declare `SQRT3` and `CORNERS`, so the two
 * cannot share a scope. The build compares this copy with the real one over every cell on the board, so a drift in
 * the renderer's corner lattice fails the page build rather than quietly drawing a second geometry.
 */
export function hexPolygon(q, r, size, origin = { x: 0, y: 0 }) {
  const corners = [[1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1], [0, -2]];
  return corners.map(([a, b]) => ({
    x: origin.x + (HEX_SQRT3 / 2) * size * ((2 * q + r) + a),
    y: origin.y + (size * (3 * r + b)) / 2,
  }));
}

export const RADIUS = 6;
export const SIZE = 18;

/** The colours the page build replaces with the game's own. */
export const COLORS = {
  background: '#0b1015',
  border: '#0a0f14',
  borderWidth: 1.6,
  seamWidth: 0.75,
  terrain: {
    plains: '#6f9c4a', forest: '#2f6b3a', desert: '#c8a86a',
    mountains: '#7b7468', river: '#3f7fa6', water: '#1d4b73',
  },
  players: ['#d1495b', '#00798c', '#edae49', '#30638e'],
};

const TERRAINS = Object.keys(COLORS.terrain);
const key = (q, r) => `${q},${r}`;

/** A deterministic 0..1 from a cell, so the terrain pattern is the same on every device and every run. */
function hash01(q, r, salt = 0) {
  let h = 2166136261 ^ salt;
  const text = `${q},${r}`;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}

/** The board every fixture sits on: one tessellation, built once, with the cells indexed by their lattice key. */
function board() {
  const irregular = buildBoard({ radius: RADIUS, size: SIZE, jitter: true, sweeps: 60 });
  const hex = new Map(irregular.cells.map((c) => [key(c.q, c.r), hexPolygon(c.q, c.r, SIZE)]));
  const irr = new Map(irregular.cells.map((c, i) => [key(c.q, c.r), irregular.shapes[i]]));
  return { cells: irregular.cells, hex, irregular: irr };
}

const BOARD = board();

/** The five fixtures: what the owner asked the comparison to keep. */
export const FIXTURES = Object.freeze([
  { id: 'map', label: 'الخريطة', owners: (q, r) => (q > 1 ? 'p1' : r > 1 ? 'p2' : q + r < -2 ? 'p3' : null) },
  { id: 'corridor', label: 'الممر', owners: (q, r) => (q === 0 && r >= -3 && r <= 3 ? 'p1' : null) },
  { id: 'island', label: 'الجزيرة', owners: (q, r) => (q === 0 && r === 0 ? 'p1' : null) },
  {
    id: 'pocket',
    label: 'الجيب',
    owners: (q, r) => {
      if (q === 0 && r === 0) return null;
      const ring = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
      return ring.some(([dq, dr]) => dq === q && dr === r) ? 'p1' : null;
    },
  },
  {
    id: 'enclave',
    label: 'الجيب المغلق',
    owners: (q, r) => {
      if (q === 0 && r === 0) return 'p2';
      return q >= -2 && q <= 2 && r >= -2 && r <= 2 ? 'p1' : null;
    },
  },
]);

export const MODES = Object.freeze([
  { id: 'today', label: 'اليوم' },
  { id: 'irregular', label: 'الجديد' },
  { id: 'bare', label: 'الجديد بلا خط اللحام' },
]);

/** The cell list for one fixture: owner and terrain per cell, in the tessellation's own order. */
export function cellsOf(fixture) {
  return BOARD.cells.map((cell) => {
    const owner = fixture.owners(cell.q, cell.r);
    const h = hash01(cell.q, cell.r, 7);
    return { q: cell.q, r: cell.r, owner, terrain: TERRAINS[Math.floor(h * TERRAINS.length)] };
  });
}

const f = (n) => (Math.round(n * 100) / 100).toString();

/** The key two cells agree on for the edge they share: its endpoints, rounded and sorted. */
function edgeKey(a, b) {
  const p = (v) => `${v.x.toFixed(4)},${v.y.toFixed(4)}`;
  const ends = [p(a), p(b)].sort();
  return `${ends[0]}|${ends[1]}`;
}

/** Which edges of the board are used by two cells, and which cells share them. */
function edgeIndex(shapes) {
  const index = new Map();
  shapes.forEach((ring, cell) => {
    for (let i = 0; i < ring.length; i += 1) {
      const k = edgeKey(ring[i], ring[(i + 1) % ring.length]);
      const list = index.get(k) || [];
      list.push({ cell, i, a: ring[i], b: ring[(i + 1) % ring.length] });
      index.set(k, list);
    }
  });
  return index;
}

/**
 * One case drawn: the svg fragment, its size, and the counts the page prints.
 *
 * `cracks` is the number of edges that look shared - two cells' edges land within a thousandth of a pixel of each
 * other - but do not use identical endpoints. The irregular tessellation is built from a shared vertex map, so it
 * comes out zero; a per-cell scale is what makes it non-zero, and the field is here so the claim is checked.
 */
export function buildCase({ fixture, mode, size = SIZE, colours = COLORS }) {
  const cells = cellsOf(fixture);
  const shapes = cells.map((cell) => (mode === 'today' ? BOARD.hex : BOARD.irregular).get(key(cell.q, cell.r)));
  const index = edgeIndex(shapes);
  const playerIds = ['p1', 'p2', 'p3', 'p4'];
  const polygons = [];
  let cracks = 0;
  let sharedEdges = 0;

  for (const [k, list] of index) {
    if (list.length === 2) {
      sharedEdges += 1;
      const [a, b] = list;
      const same = Math.abs(a.a.x - b.b.x) < 1e-9 && Math.abs(a.a.y - b.b.y) < 1e-9
        && Math.abs(a.b.x - b.a.x) < 1e-9 && Math.abs(a.b.y - b.a.y) < 1e-9;
      if (!same) cracks += 1;
    }
    if (list.length > 2) cracks += list.length - 2;
  }

  cells.forEach((cell, i) => {
    const ring = shapes[i];
    const fill = cell.owner ? colours.players[playerIds.indexOf(cell.owner) % colours.players.length]
      : colours.terrain[cell.terrain];
    const stroke = mode === 'bare' ? 'none' : fill;
    const points = ring.map((p) => `${f(p.x)},${f(p.y)}`).join(' ');
    polygons.push(`<polygon points="${points}" fill="${fill}"${stroke === 'none' ? '' : ` stroke="${stroke}" stroke-width="${colours.seamWidth}" stroke-linejoin="round"`}/>`);
  });

  // The nation border: one path per nation, from the edges whose two cells have different owners (or that have no
  // second cell, which is the edge of the board - the game draws that edge too, so it is drawn here).
  const byNation = new Map();
  for (const [, list] of index) {
    const owners = list.map((e) => cells[e.cell].owner);
    const distinct = new Set(owners);
    const edgeOf = list[0];
    const nation = owners.find((o) => o !== null && o !== undefined) ?? null;
    const isBorder = list.length === 1 || distinct.size > 1;
    if (!isBorder || nation === null) continue;
    const d = byNation.get(nation) || [];
    d.push(`M${f(edgeOf.a.x)} ${f(edgeOf.a.y)}L${f(edgeOf.b.x)} ${f(edgeOf.b.y)}`);
    byNation.set(nation, d);
  }
  const borders = [...byNation.entries()].map(([nation, segments]) =>
    `<path data-nation="${nation}" d="${segments.join('')}" fill="none" stroke="${colours.border}" stroke-width="${colours.borderWidth}" stroke-linejoin="round"/>`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox()}" width="100%" role="img">`
    + polygons.join('') + borders.join('') + '</svg>';

  return {
    svg,
    // Every character written above is ASCII, so the string's length is its byte count on both the phone and node.
    bytes: svg.length,
    cells: cells.length,
    polygons: polygons.length,
    borderPaths: borders.length,
    borderSegments: [...byNation.values()].reduce((n, s) => n + s.length, 0),
    sharedEdges,
    cracks,
  };
}

/** The board's own extent, with a margin, so the page can scale the drawing to the screen it is on. */
export function viewBox() {
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const ring of BOARD.irregular.values()) {
    for (const p of ring) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
  }
  const m = SIZE;
  return `${f(minX - m)} ${f(minY - m)} ${f(maxX - minX + 2 * m)} ${f(maxY - minY + 2 * m)}`;
}

/** The median of a list, for the timings: a single draw on a phone is too noisy to print on its own. */
export const median = (xs) => {
  const sorted = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/** Every fixture in every mode, built once, for the page build and for the node check to read the same numbers. */
export function buildAll() {
  return FIXTURES.flatMap((fixture) => MODES.map((mode) => ({
    fixture: fixture.id,
    mode: mode.id,
    ...buildCase({ fixture, mode: mode.id }),
  })));
}
