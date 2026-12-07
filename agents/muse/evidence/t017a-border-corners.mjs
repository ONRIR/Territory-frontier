/**
 * How long a nation's border is on the demo state, and how much of it a contour that may only cut inward can move.
 *
 *   node agents/muse/evidence/t017a-border-corners.mjs
 *
 * D-006 carried "54 corners per nation on the demo", and no script produced it: it is the number of border *edges*,
 * not of corners, and a contour cannot move every border edge (the Reviewer's ruling on A-056). So the count is
 * measured here, on the state the page draws, and split the way the geometry splits it:
 *
 * - A **border edge** is one side of an owned cell whose neighbour across it is not owned by the same nation. The
 *   drawn boundary runs along every one of them.
 * - A **convex corner** is a border vertex where the nation holds one of the three cells that meet there. The outline
 *   turns by 120 degrees, and a contour that stays inside owned ground can cut it - at the price of painting that
 *   nation's own ground as somebody else's.
 * - A **notch** is a border vertex where the nation holds two of the three. The third cell is a 60-degree wedge of
 *   somebody else's ground. A contour that stays inside owned ground cannot fill it, so it cannot be smoothed at all.
 *
 * Only a convex corner can be cut, and the cost of cutting it is the triangle of that nation's own ground between the
 * corner and the contour. At the furthest a contour that stays inside owned ground may go - half an edge along each of
 * the two sides meeting at the corner - that triangle is (1/2)(size/2)^2 sin(120 degrees) = 0.108 size^2, against a
 * cell of 2.598 size^2: 4.2% of one cell per corner. The script computes it rather than asserting it.
 */
import { demoState } from '../../../src/ui/screen.mjs';
import { cornerKey } from './t017a-irregular-geometry.mjs';

const NEIGHBOURS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

const state = demoState();
const owner = new Map();
for (const [k, player] of state.ownership.entries()) if (player !== null && player !== undefined) owner.set(k, player);

const cells = new Map();
for (const [k, tile] of state.map.tiles) {
  const q = Number.isInteger(tile.q) ? tile.q : Number(k.split(',')[0]);
  const r = Number.isInteger(tile.r) ? tile.r : Number(k.split(',')[1]);
  cells.set(k, { q, r });
}
const cellKey = (q, r) => {
  const found = [...cells.entries()].find(([, c]) => c.q === q && c.r === r);
  return found ? found[0] : null;
};
const byCoord = new Map([...cells.entries()].map(([k, c]) => [`${c.q},${c.r}`, k]));

/** Every vertex of the board, and the cells that meet there. */
const aroundVertex = new Map();
for (const [k, c] of cells) {
  for (let i = 0; i < 6; i += 1) {
    const v = cornerKey(c.q, c.r, i);
    if (!aroundVertex.has(v)) aroundVertex.set(v, []);
    aroundVertex.get(v).push(k);
  }
}

const nations = [...new Set(owner.values())].sort();
const rows = nations.map((player) => {
  const mine = (k) => owner.get(k) === player;
  let borderEdges = 0;
  const borderEdgeList = [];
  for (const [k, c] of cells) {
    if (!mine(k)) continue;
    for (const [dq, dr] of NEIGHBOURS) {
      const n = byCoord.get(`${c.q + dq},${c.r + dr}`);
      if (n !== undefined && mine(n)) continue;
      borderEdges += 1;
      borderEdgeList.push([k, dq, dr]);
    }
  }
  let convexCorners = 0;
  let notches = 0;
  let mapEdgeVertices = 0;
  for (const [, incident] of aroundVertex) {
    // only an interior vertex carries the full geometry: three cells meet there, and one or two of them can be ours
    if (incident.length !== 3) { mapEdgeVertices += 1; continue; }
    const held = incident.filter(mine).length;
    if (held === 1) convexCorners += 1;
    else if (held === 2) notches += 1;
  }
  const size = 1;                                                   // areas are in cell units, so the size cancels
  const cellArea = (3 * Math.sqrt(3) / 2) * size * size;
  const cornerTriangle = 0.5 * (size / 2) * (size / 2) * Math.sin((120 * Math.PI) / 180);
  const cellsPainted = (convexCorners * cornerTriangle) / cellArea;
  return {
    nation: player,
    cells: [...cells.keys()].filter(mine).length,
    borderEdges,
    convexCorners,
    notches,
    mapEdgeVertices,
    cornerTriangleInCells: +cornerTriangle.toFixed(4),
    cellsPaintedIfEveryConvexCornerIsCut: +cellsPainted.toFixed(2),
    fractionOfNationPainted: +((cellsPainted / [...cells.keys()].filter(mine).length)).toFixed(4),
  };
});

console.log(JSON.stringify({
  state: 'demoState(), the state the page draws',
  nations: rows,
  note: 'convexCorners is the number of places an inward cut can act, notches the number where it can never help, and cellsPaintedIfEveryConvexCornerIsCut the ground it would paint as not its own if it acted everywhere it may.',
}, null, 2));
