/**
 * The map's overlay as data (A1-A5).
 *
 * Three layers over the tiles, all derived from the map and the ownership and nothing else:
 * borders between nations, one label per visible nation, and unit icons for land, sea and air.
 * This module produces plain data - segments, labels, icons, stats - and no SVG; `overlay-svg.mjs`
 * turns it into elements. Nothing here reads a clock or a random number, so the same inputs are the
 * same overlay.
 *
 * Coordinates: every function that takes a camera returns screen pixels, the same shift
 * `buildScene` applies, so a border cannot drift from the tiles it separates. `boundaries` takes no
 * camera and returns world coordinates at the size it is given; `buildOverlay` applies the shift.
 */

import { DIRECTIONS, key, neighbors, parseKey } from '../core/hex.mjs';
import { tileCenter, tilePolygon, pixelToTile } from './layout.mjs';
import { visibleRect, visibleTiles } from './camera.mjs';
import { playerColor } from './palette.mjs';

const OVERLAY_SQRT3 = Math.sqrt(3);

/**
 * The corners of the edge a direction leads across, as indices into `CORNERS` (D-001). Each entry
 * is `[i, i + 1]` on the hexagon, so the six edges of a tile are covered exactly once, and the
 * table is fixed rather than derived from a floating-point comparison of vertices.
 */
const EDGE_CORNERS = Object.freeze({
  '1,0': [0, 1],
  '1,-1': [5, 0],
  '0,-1': [4, 5],
  '-1,0': [3, 4],
  '-1,1': [2, 3],
  '0,1': [1, 2],
});

/** The icons a nation gets, and how many owned tiles each one stands for (D-004). */
const ICON_PLAN = Object.freeze([
  Object.freeze({ kind: 'land', per: 8 }),
  Object.freeze({ kind: 'sea', per: 3 }),
  Object.freeze({ kind: 'air', per: 12 }),
]);

/** The three widths a label is tried at, in hex columns, widest first (D-002). */
const LABEL_COLUMNS = Object.freeze([3, 2, 1]);

/** A gap between two labels, in pixels, so two boxes that merely touch still read as two. */
const LABEL_GAP = 2;

/**
 * The shortest a label box gets. A hex row is `2 * size` tall, which at the portrait viewport is
 * 17.6 pixels - less than two 9-pixel lines, so the name and the value would sit on top of each
 * other. The box is one hex row or this, whichever is taller, and the page render is where it gets
 * looked at.
 */
const LABEL_MIN_HEIGHT = 22;

function checkMapAndOwnership(map, ownership, what) {
  if (!map || !map.tiles) throw new Error(`${what} needs a map`);
  if (!ownership) throw new Error(`${what} needs an ownership`);
}

function checkCameraAndViewport(camera, viewport, what) {
  if (!camera || !camera.center || !(camera.size > 0)) throw new Error(`${what} needs a camera with a positive size`);
  if (!viewport || !(viewport.width > 0) || !(viewport.height > 0)) {
    throw new Error(`${what} needs a viewport with positive width and height, got ${JSON.stringify(viewport)}`);
  }
}

/** Every tile in one fixed order: ascending q, then r. Nothing here depends on Map order. */
function orderedTiles(map) {
  return [...map.tiles.values()].sort((a, b) => (a.q - b.q) || (a.r - b.r));
}

/** Whether `b` sorts after `a` on (q, r): the half of the six directions a boundary walk visits. */
function isHigherTile(a, b) {
  return b.q > a.q || (b.q === a.q && b.r > a.r);
}

/** The distinct owners, sorted: the list the palette indexes into, as `buildScene` sorts it. */
function sortedPlayerIds(ownership) {
  const ids = new Set();
  for (const [, owner] of ownership.entries()) ids.add(owner);
  return [...ids].sort();
}

function tileOfKey(map, k) {
  return map.tiles.get(k) || null;
}

function ownedTilesOf(map, ownership, playerId) {
  return ownership.ownedTiles(playerId)
    .map((t) => map.tiles.get(key(t.q, t.r)))
    .filter(Boolean);
}

/** D-007: the number the leaderboard shows, from the same two fields. */
function nationValue(tiles) {
  let value = 0;
  for (const tile of tiles) value += tile.population + tile.resource;
  return value;
}

/* ------------------------------------------------------------------ borders
 */
/* ------------------------------------------------------------------ merged borders
 */

const pointKey = (p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`;

/**
 * One group's segments walked into rings (T-017a's D-001).
 *
 * The walk chains **directed half-edges**: each segment is indexed by its start point only, never by both
 * ends. `boundaries()` emits every segment in its own tile's corner order, so within a group the emitting
 * tile - the group's own ground - lies on one fixed side of a -> b, and the direction of a segment is
 * therefore the direction the boundary is walked. An undirected index (both ends, as the first draft had)
 * lets a walk enter a segment backwards; on a nation with a hole in it the walk then steps off its ring at
 * the first vertex and the group comes out as a handful of open chains instead of two closed rings.
 *
 * A vertex where more than one unused half-edge starts can only be a float-level meeting, not a grid
 * feature - in a hex grid two tiles share an edge or nothing - but the turn rule stays: of the ways out,
 * take the sharpest turn in one fixed direction, so the choice cannot depend on insertion order.
 */
function walkRings(list) {
  const outgoing = new Map();
  const halfEdges = [];
  for (const segment of list) {
    const half = { from: segment.a, to: segment.b };
    halfEdges.push(half);
    const k = pointKey(half.from);
    if (!outgoing.has(k)) outgoing.set(k, []);
    outgoing.get(k).push(half);
  }
  const used = new Set();
  const rings = [];
  for (const start of halfEdges) {
    if (used.has(start)) continue;
    used.add(start);
    const points = [start.from];
    let prev = start.from;
    let at = start.to;
    for (let guard = 0; guard <= list.length + 1; guard += 1) {
      if (pointKey(at) === pointKey(points[0])) break;
      points.push(at);
      const cands = (outgoing.get(pointKey(at)) || []).filter((h) => !used.has(h));
      if (!cands.length) break;
      let next = cands[0];
      if (cands.length > 1) {
        const incoming = Math.atan2(at.y - prev.y, at.x - prev.x);
        let bestTurn = -Infinity;
        for (const c of cands) {
          let turn = Math.atan2(c.to.y - at.y, c.to.x - at.x) - incoming;
          while (turn <= -Math.PI) turn += 2 * Math.PI;
          while (turn > Math.PI) turn -= 2 * Math.PI;
          if (turn > bestTurn) { bestTurn = turn; next = c; }
        }
      }
      used.add(next);
      prev = at;
      at = next.to;
    }
    // A walk that came back to where it started is a closed ring and gets the Z; one that dead-ended -
    // the rim of unowned ground is an open network, not a set of rings - is emitted open rather than
    // closed with a chord across the map.
    const closed = points.length > 2 && pointKey(at) === pointKey(points[0]);
    if (points.length > 1) rings.push({ points, closed });
  }
  return rings;
}

/**
 * The boundary segments chained into closed rings, one path per owner (T-017a's D-001).
 *
 * A `<path>`'s subpaths do not join each other: a per-edge emission would put a cap-to-cap meeting at every
 * vertex, which is a hairline gap with butt caps and an overlap with round caps. So the segment list is walked
 * into rings and each ring becomes one subpath.
 *
 * A ring belongs to a **region**, not to an edge: an edge between two nations bounds both of them, so it is
 * traced in both paths, once in each direction, coincident and in the same stroke (D-007). Assigning each
 * shared edge to one nation instead leaves the other nation's ring open, and an open ring is a butt cap at a
 * vertex where three nations meet, which is the gap A2 forbids.
 *
 * `ownersOf(segment)` gives the two owners of the ground on either side of the segment, as `{ from, to }`:
 * `from` is the owner of the tile that emitted it - the ground on the right of a -> b - and `to` the owner of
 * the other side, `null` for the rim of the map. An unowned side is not traced against an owned one: the owned
 * side's own ring already draws that edge, so only the map's own rim, where neither side has an owner, is drawn
 * as the rim's path.
 */
export function mergeBorders(segments, ownersOf = () => ({ from: null, to: null })) {
  const groups = new Map();
  const add = (owner, from, to) => {
    const k = owner === null || owner === undefined ? '' : String(owner);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push({ a: from, b: to });
  };
  for (const segment of segments) {
    const { from, to } = ownersOf(segment) || {};
    const hasFrom = from !== null && from !== undefined;
    const hasTo = to !== null && to !== undefined;
    // Each side is traced with its own ground on the right of a -> b, so the direction of the half-edge is
    // the direction its region is walked.
    if (hasFrom) add(from, segment.a, segment.b);
    if (hasTo) add(to, segment.b, segment.a);
    if (!hasFrom && !hasTo) add(null, segment.a, segment.b);
  }
  const out = [];
  for (const [owner, list] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const rings = walkRings(list);
    const d = rings
      .map((ring) => `M ${ring.points.map((p) => `${Number(p.x.toFixed(3))} ${Number(p.y.toFixed(3))}`).join(' L ')}${ring.closed ? ' Z' : ''}`)
      .join(' ');
    out.push({ owner, d, rings: rings.length, closedRings: rings.filter((r) => r.closed).length, points: rings.reduce((n, r) => n + r.points.length, 0) });
  }
  return out;
}


/**
 * Every boundary segment of the map (A1, D-001).
 *
 * A segment is drawn for an edge where the two sides have different owners - including owned land
 * meeting unowned land - and for an edge that leads off the grid, which is the map's rim. The walk
 * visits a tile's six directions but only follows the three whose neighbour has a higher (q, r),
 * so an internal edge is emitted once, by the tile that owns the lower key, and can never be
 * emitted twice. Outer edges belong to one tile only, so they need no such guard.
 */
export function boundaries({ map, ownership, size = 1 } = {}) {
  checkMapAndOwnership(map, ownership, 'boundaries');
  if (!(size > 0)) throw new Error(`boundaries needs a positive size, got ${size}`);
  const segments = [];
  for (const tile of orderedTiles(map)) {
    const from = key(tile.q, tile.r);
    const owner = ownership.ownerOf(tile);
    const polygon = tilePolygon(tile, { size });
    for (const [dq, dr] of DIRECTIONS) {
      const neighbourKey = key(tile.q + dq, tile.r + dr);
      const neighbour = map.tiles.get(neighbourKey);
      const [i, j] = EDGE_CORNERS[`${dq},${dr}`];
      if (!neighbour) {
        segments.push({
          a: { x: polygon[i].x, y: polygon[i].y },
          b: { x: polygon[j].x, y: polygon[j].y },
          kind: 'outer',
          from,
          to: null,
        });
        continue;
      }
      if (!isHigherTile(tile, neighbour)) continue;
      if (ownership.ownerOf(neighbour) === owner) continue;
      segments.push({
        a: { x: polygon[i].x, y: polygon[i].y },
        b: { x: polygon[j].x, y: polygon[j].y },
        kind: 'internal',
        from,
        to: neighbourKey,
      });
    }
  }
  return { segments, count: segments.length };
}

/* ------------------------------------------------------------------ the coast
 */

/**
 * Water on a nation's coast, partitioned (D-004).
 *
 * A water tile with owned neighbours belongs to the nation with the most of them, ties going to the
 * lower player id, so the coastal sets partition the water instead of overlapping on it and one
 * mark per hex follows. The model refuses to give a player a water tile at all
 * (`ownership.claim`), which is why the coast is read from the neighbours rather than from the
 * ownership (D-003).
 */
export function coastalWater({ map, ownership } = {}) {
  checkMapAndOwnership(map, ownership, 'coastalWater');
  const partition = new Map();
  for (const tile of orderedTiles(map)) {
    if (tile.terrain !== 'water') continue;
    const counts = new Map();
    for (const n of neighbors(tile.q, tile.r)) {
      const other = map.tiles.get(key(n.q, n.r));
      if (!other) continue;
      const owner = ownership.ownerOf(other);
      if (owner === null || owner === undefined) continue;
      counts.set(owner, (counts.get(owner) || 0) + 1);
    }
    if (!counts.size) continue;
    let best = null;
    let bestCount = -1;
    for (const [playerId, count] of counts) {
      const wins = count > bestCount
        || (count === bestCount && String(playerId) < String(best));
      if (wins) { best = playerId; bestCount = count; }
    }
    partition.set(key(tile.q, tile.r), best);
  }
  return partition;
}

/* ------------------------------------------------------------------ labels
 */

function overlaps(a, b) {
  return a.x < b.x + b.w + LABEL_GAP && b.x < a.x + a.w + LABEL_GAP
    && a.y < b.y + b.h + LABEL_GAP && b.y < a.y + a.h + LABEL_GAP;
}

function insideRect(box, rect) {
  return box.x >= rect.x0 && box.x + box.w <= rect.x1
    && box.y >= rect.y0 && box.y + box.h <= rect.y1;
}

/** Whether all four corners of the box sit on tiles the nation owns, inset a hair off the vertex. */
function insideOwned({ map, ownership, playerId, size }, box) {
  const inset = Math.min(1e-6 * size, 1e-3);
  const corners = [
    { x: box.x + inset, y: box.y + inset },
    { x: box.x + box.w - inset, y: box.y + inset },
    { x: box.x + box.w - inset, y: box.y + box.h - inset },
    { x: box.x + inset, y: box.y + box.h - inset },
  ];
  return corners.every((point) => {
    const tile = pixelToTile(point, { size });
    const held = tileOfKey(map, key(tile.q, tile.r));
    return held !== null && ownership.ownerOf(held) === playerId;
  });
}

/**
 * One label per visible nation (A2, D-002).
 *
 * A nation with no tile in the camera's visible rectangle gets no label at that camera. Nations are
 * placed in leaderboard order, each trying its visible tiles from the one nearest its territory's
 * centroid outwards, and a box is accepted at the first of three widths that lies inside the
 * nation's own tiles, inside the visible rectangle and clear of every label already placed. If none
 * is accepted the label is placed at the nearest visible tile at the narrowest width and counted in
 * `flagged`, so the fallback is a number a test can read rather than a silent hole.
 */
export function nationLabels({ map, ownership, camera, viewport, nameOf } = {}) {
  checkMapAndOwnership(map, ownership, 'nationLabels');
  checkCameraAndViewport(camera, viewport, 'nationLabels');
  const size = camera.size;
  const playerIds = sortedPlayerIds(ownership);
  const visible = new Set(visibleTiles(map, camera, viewport).map((t) => key(t.q, t.r)));
  const rect = visibleRect(camera, viewport);
  const dx = viewport.width / 2 - camera.center.x;
  const dy = viewport.height / 2 - camera.center.y;

  const nations = playerIds.map((playerId) => {
    const owned = ownedTilesOf(map, ownership, playerId);
    let sumQ = 0;
    let sumR = 0;
    for (const tile of owned) { sumQ += tile.q; sumR += tile.r; }
    const centroid = owned.length ? { q: sumQ / owned.length, r: sumR / owned.length } : { q: 0, r: 0 };
    return { playerId, owned, centroid, value: nationValue(owned) };
  });
  nations.sort((a, b) => (b.value - a.value) || String(a.playerId).localeCompare(String(b.playerId)));

  // `placed` holds the boxes as the search computed them - in world coordinates - because that is
  // the space the candidates are in, the space `insideOwned` and `insideRect` are asked about, and
  // the space the overlap test has to compare in. Comparing a shifted box against an unshifted
  // candidate (O-6) is what made the guard reject placements that were right and miss pairs that
  // were not. The shift happens once, on the way out.
  const placed = [];
  const labels = [];
  let flagged = 0;
  for (const nation of nations) {
    const candidates = nation.owned
      .filter((tile) => visible.has(key(tile.q, tile.r)))
      .map((tile) => {
        const dq = tile.q - nation.centroid.q;
        const dr = tile.r - nation.centroid.r;
        return { tile, distance: dq * dq + dr * dr };
      })
      .sort((a, b) => (a.distance - b.distance) || (a.tile.q - b.tile.q) || (a.tile.r - b.tile.r))
      .map((entry) => entry.tile);
    if (!candidates.length) continue;

    let box = null;
    let anchor = null;
    for (const columns of LABEL_COLUMNS) {
      if (box) break;
      const w = columns * OVERLAY_SQRT3 * size;
      const h = Math.max(2 * size, LABEL_MIN_HEIGHT);
      for (const tile of candidates) {
        const centre = tileCenter(tile, { size });
        const candidate = { x: centre.x - w / 2, y: centre.y - h / 2, w, h };
        if (!insideOwned({ map, ownership, playerId: nation.playerId, size }, candidate)) continue;
        if (!insideRect(candidate, rect)) continue;
        if (placed.some((other) => overlaps(other.box, candidate))) continue;
        box = candidate;
        anchor = key(tile.q, tile.r);
        break;
      }
    }
    if (!box) {
      flagged += 1;
      const w = OVERLAY_SQRT3 * size;
      const h = Math.max(2 * size, LABEL_MIN_HEIGHT);
      const centre = tileCenter(candidates[0], { size });
      box = { x: centre.x - w / 2, y: centre.y - h / 2, w, h };
      anchor = key(candidates[0].q, candidates[0].r);
    }

    const shifted = { x: box.x + dx, y: box.y + dy, w: box.w, h: box.h };
    // The swatch sits on the value's line, not beside the name: the render showed a name squeezed
    // to 60% of its width at the portrait viewport when the swatch took the left of both lines, and
    // the name is the thing that has to be read.
    const lineHeight = shifted.h / 2;
    const swatchSize = Math.min(10, Math.max(4, lineHeight - 6));
    placed.push({ box });
    labels.push({
      playerId: nation.playerId,
      name: nameOf ? nameOf(nation.playerId) : String(nation.playerId),
      color: playerColor(nation.playerId, playerIds),
      value: nation.value,
      box: shifted,
      anchor,
      swatch: {
        x: shifted.x + 4,
        y: shifted.y + lineHeight + 1 + (lineHeight - 3 - swatchSize) / 2,
        w: swatchSize,
        h: swatchSize,
      },
    });
  }

  return { labels, flagged };
}

/* ------------------------------------------------------------------ icons
 */

/** A 32-bit hash of one (seed, player, tile), so the choice is spread and stable. */
function iconHash(seed, playerId, tile) {
  const text = `${seed}|${playerId}|${tile.q},${tile.r}`;
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Land, sea and air marks (A3, A4, D-004, D-005).
 *
 * The count is a ratio of what the nation holds, at least one when the set is not empty and none at
 * all when it is, so a nation with no coast has no sea icon. The tiles are chosen from the whole
 * set by the hash and only then culled by the camera, which is why the drawn set is exactly the
 * visible subset of the full set: the choice never depends on where the camera is.
 */
export function unitIcons({ map, ownership, camera, viewport, seed = 0 } = {}) {
  checkMapAndOwnership(map, ownership, 'unitIcons');
  checkCameraAndViewport(camera, viewport, 'unitIcons');
  const size = camera.size;
  const playerIds = sortedPlayerIds(ownership);
  const visible = new Set(visibleTiles(map, camera, viewport).map((t) => key(t.q, t.r)));
  const coastal = coastalWater({ map, ownership });
  const dx = viewport.width / 2 - camera.center.x;
  const dy = viewport.height / 2 - camera.center.y;

  const icons = [];
  for (const playerId of playerIds) {
    const owned = ownedTilesOf(map, ownership, playerId);
    const seaTiles = [...coastal.entries()]
      .filter(([, owner]) => owner === playerId)
      .map(([k]) => tileOfKey(map, k))
      .filter(Boolean)
      .sort((a, b) => (a.q - b.q) || (a.r - b.r));
    const color = playerColor(playerId, playerIds);

    for (const plan of ICON_PLAN) {
      const set = plan.kind === 'sea' ? seaTiles : owned;
      if (!set.length) continue;
      const count = Math.max(1, Math.floor(set.length / plan.per));
      const chosen = [...set]
        .sort((a, b) => (iconHash(seed, playerId, a) - iconHash(seed, playerId, b))
          || (a.q - b.q) || (a.r - b.r))
        .slice(0, count);
      for (const tile of chosen) {
        const k = key(tile.q, tile.r);
        if (!visible.has(k)) continue;
        const centre = tileCenter(tile, { size });
        icons.push({
          playerId,
          kind: plan.kind,
          tile: k,
          x: centre.x + dx,
          y: centre.y + dy,
          size: 1.1 * size,
          color,
        });
      }
    }
  }

  return { icons };
}

/* ------------------------------------------------------------------ the front's line
 */

/**
 * The line the growth front is drawn on (A7, D-005): the outline of the tiles whose owner just changed.
 *
 * The band is a picture of a step, not a claim about ownership: it traces the changed tiles' own outline - an
 * edge is on the front when exactly one of its two sides changed owner - and carries no fill. It is built from
 * the same `boundaries()` segment list and the same merged walk as the nation borders, so the band and the
 * settled edge cannot disagree about where an edge is.
 */
export function frontLine({ map, ownership, camera, viewport, diff } = {}) {
  checkMapAndOwnership(map, ownership, 'frontLine');
  checkCameraAndViewport(camera, viewport, 'frontLine');
  if (!Array.isArray(diff)) throw new Error('frontLine needs the step diff');
  const changed = new Set(diff.map((entry) => entry.tile));
  const dx = viewport.width / 2 - camera.center.x;
  const dy = viewport.height / 2 - camera.center.y;
  const { segments } = boundaries({ map, ownership, size: camera.size });
  const onFront = segments
    .filter((segment) => changed.has(segment.from) !== (segment.to !== null && changed.has(segment.to)))
    .map((segment) => ({
      ...segment,
      a: { x: segment.a.x + dx, y: segment.a.y + dy },
      b: { x: segment.b.x + dx, y: segment.b.y + dy },
    }));
  // One group: the front is one line whatever nations it runs between, and each edge is drawn once.
  const [line] = mergeBorders(onFront, () => ({ from: 'front', to: null }));
  return { d: line ? line.d : '', tiles: onFront.length };
}

/* ------------------------------------------------------------------ together
 */

/**
 * The whole overlay: borders, labels and icons, with the screen shift applied to every coordinate
 * and the counts a test or a caller can read.
 */
export function buildOverlay({ map, ownership, camera, viewport, nameOf, formatValue, seed = 0 } = {}) {
  checkMapAndOwnership(map, ownership, 'buildOverlay');
  checkCameraAndViewport(camera, viewport, 'buildOverlay');
  const dx = viewport.width / 2 - camera.center.x;
  const dy = viewport.height / 2 - camera.center.y;

  const { segments } = boundaries({ map, ownership, size: camera.size });
  const shifted = segments.map((segment) => ({
    ...segment,
    a: { x: segment.a.x + dx, y: segment.a.y + dy },
    b: { x: segment.b.x + dx, y: segment.b.y + dy },
  }));
  const { labels, flagged } = nationLabels({ map, ownership, camera, viewport, nameOf });
  const { icons } = unitIcons({ map, ownership, camera, viewport, seed });
  // T-017a's D-001: one merged path per owner, built from boundaries()'s own segments. boundaries() and
  // its test are untouched; the owner of a segment is the owner of the tile that emitted it, and the rim of
  // unowned ground is its own path rather than a separate line.
  const ownerAt = (k) => {
    const tile = k ? map.tiles.get(k) : null;
    return tile ? ownership.ownerOf(tile) : null;
  };
  const borders = mergeBorders(shifted, (segment) => ({ from: ownerAt(segment.from), to: ownerAt(segment.to) }));

  return {
    segments: shifted,
    borders,
    labels: labels.map((label) => ({
      ...label,
      text: formatValue ? formatValue(label.value) : String(label.value),
    })),
    icons,
    stats: {
      segments: shifted.length,
      borderPaths: borders.length,
      rings: borders.reduce((n, b) => n + b.rings, 0),
      labels: labels.length,
      flaggedLabels: flagged,
      icons: icons.length,
    },
  };
}

export { EDGE_CORNERS, ICON_PLAN, LABEL_COLUMNS };
