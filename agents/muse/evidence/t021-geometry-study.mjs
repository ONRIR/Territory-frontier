/**
 * The geometry study's measurements: how a nation's border is derived from the cells it owns, and what that costs.
 *
 *   node agents/muse/evidence/t021-geometry-study.mjs
 *
 * Geometry only. Nothing here writes to `src/`, `demo/` or a state; every number is computed from polygons the
 * renderer already knows how to draw (`src/render/layout.mjs`'s `tilePolygon`) or from the area-preserving irregular
 * tessellation in `t017a-irregular-geometry.mjs`.
 *
 * The five conditions the study has to answer with numbers:
 *   1. no change to any nation's owned area          -> areaBefore, areaAfter, worst relative error
 *   2. no land connection the engine does not have   -> exterior rings vs connected components of cells
 *   3. no corridor, island or pocket disappears      -> the corridor, island, pocket and enclave cases
 *   4. no render layer disagreeing with the state    -> ownership agreement over cell centroids and neighbours
 *   5. performance and memory, in numbers            -> path bytes and build milliseconds, per-cell vs one path per nation
 */

import { demoState } from '../../../src/ui/screen.mjs';
import { tilePolygon } from '../../../src/render/layout.mjs';
import { buildBoard, areaError } from './t017a-irregular-geometry.mjs';

const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const K = (q, r) => `${q},${r}`;
const now = () => Number(process.hrtime.bigint()) / 1e6;
const round = (x, places = 6) => (Number.isFinite(x) ? Math.round(x * 10 ** places) / 10 ** places : String(x));

function shoelace(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i];
    const n = points[(i + 1) % points.length];
    sum += p.x * n.y - n.x * p.y;
  }
  return sum / 2;
}

function centroid(points) {
  let x = 0, y = 0;
  for (const p of points) { x += p.x; y += p.y; }
  return { x: x / points.length, y: y / points.length };
}

/** Ray casting: is the point inside the ring? A point on the boundary counts as inside. */
function inside(point, ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i], b = ring[j];
    const crosses = (a.y > point.y) !== (b.y > point.y)
      && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) hit = !hit;
  }
  return hit;
}

const vertexKey = (p) => `${Math.round(p.x * 1000)},${Math.round(p.y * 1000)}`;

/**
 * The border edges of one nation, from the polygons alone: an edge is a border edge when exactly one of the two
 * cells sharing it belongs to the nation. Cells that are not on the board are simply absent from the map, so the
 * outer edge of the board is a border too - which is what the page draws.
 */
function borderEdges(nationCells, polygonOf) {
  const sides = new Map();
  for (const cell of nationCells) {
    const ring = polygonOf(cell);
    for (let i = 0; i < ring.length; i += 1) {
      const a = vertexKey(ring[i]);
      const b = vertexKey(ring[(i + 1) % ring.length]);
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      const acc = sides.get(key) || { count: 0, a: ring[i], b: ring[(i + 1) % ring.length] };
      acc.count += 1;
      sides.set(key, acc);
    }
  }
  return [...sides.values()].filter((s) => s.count === 1);
}

/** Chain border edges into closed rings. Each vertex of a well-formed tessellation has exactly two border edges. */
function ringsOf(edges) {
  const byVertex = new Map();
  edges.forEach((edge, index) => {
    for (const [key, other] of [[vertexKey(edge.a), vertexKey(edge.b)], [vertexKey(edge.b), vertexKey(edge.a)]]) {
      const list = byVertex.get(key) || [];
      list.push({ index, other });
      byVertex.set(key, list);
    }
  });
  const used = new Array(edges.length).fill(false);
  const rings = [];
  let openChains = 0;
  for (let start = 0; start < edges.length; start += 1) {
    if (used[start]) continue;
    const ring = [];
    let current = start;
    let edge = edges[start];
    let from = edge.a;
    let guard = 0;
    let closed = false;
    while (guard <= edges.length + 2) {
      guard += 1;
      const to = vertexKey(from) === vertexKey(edge.a) ? edge.b : edge.a;
      ring.push(from);
      used[current] = true;
      const options = (byVertex.get(vertexKey(to)) || []).filter((o) => !used[o.index]);
      if (options.length === 0) {
        // the closing edge returns to the first vertex, which the path's Z already states: pushing it again would
        // spend a whole extra vertex per ring on a vertex the path repeats
        closed = vertexKey(to) === vertexKey(ring[0]);
        break;
      }
      const next = options[0];
      current = next.index;
      edge = edges[current];
      from = to;
    }
    if (!closed) openChains += 1;
    if (ring.length >= 3) rings.push(ring);
  }
  return { rings, openChains };
}

/** Which rings are holes: a ring inside an odd number of other rings is one. */
function classify(rings) {
  return rings.map((ring, index) => {
    const probe = ring[0];
    let depth = 0;
    rings.forEach((other, j) => {
      if (j === index) return;
      if (inside({ x: probe.x + 1e-6, y: probe.y + 1e-6 }, other)) depth += 1;
    });
    return { ring, index, hole: depth % 2 === 1, area: Math.abs(shoelace(ring)) };
  });
}

/** The nation's region area from its rings: exteriors add, holes subtract. */
const regionArea = (classified) => classified.reduce((sum, r) => sum + (r.hole ? -r.area : r.area), 0);

function components(nationCells) {
  const owned = new Set(nationCells.map((c) => K(c.q, c.r)));
  const seen = new Set();
  let count = 0;
  for (const key of owned) {
    if (seen.has(key)) continue;
    count += 1;
    const stack = [key];
    seen.add(key);
    while (stack.length) {
      const [q, r] = stack.pop().split(',').map(Number);
      for (const [dq, dr] of DIRS) {
        const next = K(q + dq, r + dr);
        if (owned.has(next) && !seen.has(next)) { seen.add(next); stack.push(next); }
      }
    }
  }
  return count;
}

/** Unowned cells with no unowned path to the edge of the board: the pockets the border must still show. */
function pockets(unownedCells, boardCells) {
  const all = new Set(boardCells.map((c) => K(c.q, c.r)));
  const free = new Set(unownedCells.map((c) => K(c.q, c.r)));
  const edge = boardCells.filter((c) => !free.has(K(c.q, c.r)) ? false
    : DIRS.some(([dq, dr]) => !all.has(K(c.q + dq, c.r + dr)))).map((c) => K(c.q, c.r));
  const reached = new Set(edge);
  const stack = [...edge];
  while (stack.length) {
    const [q, r] = stack.pop().split(',').map(Number);
    for (const [dq, dr] of DIRS) {
      const next = K(q + dq, r + dr);
      if (free.has(next) && !reached.has(next)) { reached.add(next); stack.push(next); }
    }
  }
  return [...free].filter((key) => !reached.has(key)).length;
}

function pathBytes(polygons) {
  let bytes = 0;
  for (const ring of polygons) {
    const parts = ring.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`);
    bytes += Buffer.byteLength(`${parts.join('')}Z`, 'utf8');
  }
  return bytes;
}

function measureCase({ name, cells, ownerOf, polygonOf, boardCells }) {
  const nations = [...new Set(cells.map((c) => ownerOf(c)).filter((o) => o !== null && o !== undefined))].sort();
  const rows = [];
  for (const nation of nations) {
    const nationCells = cells.filter((c) => ownerOf(c) === nation);
    const before = nationCells.reduce((sum, c) => sum + Math.abs(shoelace(polygonOf(c))), 0);
    const edges = borderEdges(nationCells, polygonOf);
    const { rings, openChains } = ringsOf(edges);
    const classified = classify(rings);
    const after = regionArea(classified);
    const holeCount = classified.filter((r) => r.hole).length;
    const comps = components(nationCells);

    // condition 4: the drawn region must contain every cell it owns and no cell it does not
    let disagreements = 0;
    const sample = [];
    for (const cell of nationCells) {
      const c = centroid(polygonOf(cell));
      const inRegion = classified.reduce((acc, r) => acc + (inside(c, r.ring) ? (r.hole ? -1 : 1) : 0), 0) > 0;
      if (!inRegion) { disagreements += 1; if (sample.length < 4) sample.push({ at: K(cell.q, cell.r), owned: true, drawn: false }); }
    }
    const ownedSet = new Set(nationCells.map((c) => K(c.q, c.r)));
    for (const cell of cells) {
      if (ownedSet.has(K(cell.q, cell.r))) continue;
      const adjacent = DIRS.some(([dq, dr]) => ownedSet.has(K(cell.q + dq, cell.r + dr)));
      if (!adjacent) continue;
      const c = centroid(polygonOf(cell));
      const inRegion = classified.reduce((acc, r) => acc + (inside(c, r.ring) ? (r.hole ? -1 : 1) : 0), 0) > 0;
      if (inRegion) { disagreements += 1; if (sample.length < 8) sample.push({ at: K(cell.q, cell.r), owned: false, drawn: true }); }
    }

    rows.push({
      nation,
      cells: nationCells.length,
      areaBefore: round(before),
      areaAfter: round(after),
      worstRelativeAreaError: round(before === 0 ? 0 : Math.abs(after - before) / before),
      borderEdges: edges.length,
      rings: rings.length,
      exteriorRings: classified.filter((r) => !r.hole).length,
      holeRings: holeCount,
      connectedComponents: comps,
      openChains,
      ownershipDisagreements: disagreements,
      disagreementSample: sample,
    });
  }
  const owned = cells.filter((c) => ownerOf(c) !== null && ownerOf(c) !== undefined);
  const perCellBytes = pathBytes(owned.map((c) => polygonOf(c)));
  const perNationBytes = nations.reduce((sum, nation) => {
    const nationCells = cells.filter((c) => ownerOf(c) === nation);
    const { rings } = ringsOf(borderEdges(nationCells, polygonOf));
    return sum + pathBytes(rings);
  }, 0);
  const unowned = boardCells ? boardCells.filter((c) => ownerOf(c) === null || ownerOf(c) === undefined) : [];
  return {
    case: name,
    boardCells: cells.length,
    nations: rows,
    borderBytesPerCellPath: perCellBytes,
    borderBytesPerNationPath: perNationBytes,
    borderBytesSaved: perCellBytes === 0 ? 0 : round(1 - perNationBytes / perCellBytes, 4),
    unownedPockets: boardCells ? pockets(unowned, boardCells) : null,
  };
}

/* ---------- the cases ---------- */

const results = [];

// 1. the state the page draws, on the renderer's own polygons
{
  const state = demoState();
  const tiles = [...state.map.tiles.values()];
  const polygonOf = (tile) => tilePolygon(tile, { size: 18 });
  results.push(measureCase({
    name: 'demo-state (renderer polygons, size 18)',
    cells: tiles,
    ownerOf: (tile) => state.ownership.ownerOf(tile),
    polygonOf,
    boardCells: tiles,
  }));
}

// 2. synthetic cases on the area-preserving irregular tessellation: corridor, island, pocket, enclave
{
  const board = buildBoard({ radius: 6, size: 18, jitter: true, sweeps: 60 });
  const index = new Map(board.cells.map((c, i) => [`${c.q},${c.r}`, board.shapes[i]]));
  const polygonOf = (cell) => index.get(`${cell.q},${cell.r}`);
  const key = (q, r) => `${q},${r}`;
  const empty = new Map();

  // corridor: a one-cell-wide line of 7 cells
  {
    const owners = new Map(empty);
    for (let r = -3; r <= 3; r += 1) owners.set(key(0, r), 'p1');
    results.push(measureCase({
      name: 'corridor (one cell wide, 7 cells)', cells: board.cells,
      ownerOf: (c) => owners.get(key(c.q, c.r)) ?? null, polygonOf, boardCells: board.cells,
    }));
  }
  // island: one cell alone
  {
    const owners = new Map([[key(0, 0), 'p1']]);
    results.push(measureCase({
      name: 'island (a single cell)', cells: board.cells,
      ownerOf: (c) => owners.get(key(c.q, c.r)) ?? null, polygonOf, boardCells: board.cells,
    }));
  }
  // pocket: a cell enclosed by one nation on all six sides
  {
    const owners = new Map();
    for (const [dq, dr] of DIRS) owners.set(key(dq, dr), 'p1');
    results.push(measureCase({
      name: 'pocket (one unowned cell enclosed on six sides)', cells: board.cells,
      ownerOf: (c) => owners.get(key(c.q, c.r)) ?? null, polygonOf, boardCells: board.cells,
    }));
  }
  // enclave: an enemy cell inside a nation's blob
  {
    const owners = new Map();
    for (let q = -2; q <= 2; q += 1) for (let r = -2; r <= 2; r += 1) owners.set(key(q, r), 'p1');
    owners.set(key(0, 0), 'p2');
    results.push(measureCase({
      name: 'enclave (an enemy cell inside a 25-cell blob)', cells: board.cells,
      ownerOf: (c) => owners.get(key(c.q, c.r)) ?? null, polygonOf, boardCells: board.cells,
    }));
  }
}

// 3. the cost at the sizes the design talks about: 4,000 and 16,000 cells, half the board each
for (const radius of [36, 72]) {
  const started = now();
  const board = buildBoard({ radius, size: 4, jitter: true, sweeps: 20 });
  const built = now() - started;
  const index = new Map(board.cells.map((c, i) => [`${c.q},${c.r}`, board.shapes[i]]));
  const polygonOf = (cell) => index.get(`${cell.q},${cell.r}`);
  const owners = new Map(board.cells.map((c) => [`${c.q},${c.r}`, c.q + c.r <= 0 ? 'p1' : 'p2']));
  const t0 = now();
  const row = measureCase({
    name: `scale ${board.cells.length} cells`, cells: board.cells,
    ownerOf: (c) => owners.get(`${c.q},${c.r}`) ?? null, polygonOf, boardCells: board.cells,
  });
  row.tessellationMs = round(built, 1);
  row.measureMs = round(now() - t0, 1);
  // the tessellation itself: per-cell area error, and each nation's area against the lattice it replaces
  const lattice = buildBoard({ radius, size: 4, jitter: false });
  row.tessellationAreaError = (() => { const e = areaError(lattice, board); return { worst: round(e.worst), mean: round(e.mean) }; })();
  const latticeIndex = new Map(lattice.cells.map((c, i) => [`${c.q},${c.r}`, lattice.shapes[i]]));
  row.nations = row.nations.map((n) => {
    const nationCells = board.cells.filter((c) => owners.get(`${c.q},${c.r}`) === n.nation);
    const onLattice = nationCells.reduce((sum, c) => sum + Math.abs(shoelace(latticeIndex.get(`${c.q},${c.r}`))), 0);
    return { ...n, areaOnLattice: round(onLattice), areaVsLattice: round(Math.abs(n.areaAfter - onLattice) / onLattice) };
  });
  results.push(row);
}

console.log(JSON.stringify({ cases: results }, null, 2));
