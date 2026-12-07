/**
 * The geometry of the area-preserving irregular tessellation: the lattice, the vertex jitter, and the projection
 * that drives every cell's area back to its lattice area.
 *
 * Shared by `t017a-irregular-study.mjs` (the pictures), `t017a-irregular-scale.mjs` (the cost at 4,000 and 16,000
 * cells) and `t017a-irregular-cases.mjs` (the corridor, the pocket and the contact), so the three cannot drift.
 *
 * The one property that matters: the displacement belongs to the *vertex*, not to the cell. Every cell that touches
 * a vertex reads the same position for it, so two neighbours always share their edge exactly and the tessellation
 * stays a tessellation. Scaling a cell about its own centroid restores area too, and cracks every shared edge - the
 * first version of the study did that, and `t017a-study-irregular-cracked.png` is the picture of the result.
 */

export const SQRT3 = Math.sqrt(3);
export const DEFAULTS = { radius: 6, size: 18, jitter: 0.3, sweeps: 60 };

const CORNERS = [[1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1], [0, -2]];

export function boardCells(radius) {
  const cells = [{ q: 0, r: 0 }];
  for (let step = 1; step <= radius; step += 1) cells.push(...ringOf({ q: 0, r: 0 }, step));
  return cells;
}

function ringOf(centre, step) {
  const out = [];
  let q = centre.q + step;
  let r = centre.r;
  const dirs = [[-1, 1], [-1, 0], [0, -1], [1, -1], [1, 0], [0, 1]];
  for (const [dq, dr] of dirs) {
    for (let i = 0; i < step; i += 1) { out.push({ q, r }); q += dq; r += dr; }
  }
  return out;
}

/** A vertex's lattice coordinates, the key both cells sharing it agree on. */
export function cornerKey(q, r, i) {
  const [a, b] = CORNERS[i];
  return `${2 * q + r + a},${3 * r + b}`;
}

export function cornerPoint(q, r, i, size) {
  const [a, b] = CORNERS[i];
  return { x: (SQRT3 / 2) * size * ((2 * q + r) + a), y: (size * (3 * r + b)) / 2 };
}

/** A deterministic displacement per vertex: a hash of the lattice key, so every cell that touches it agrees. */
export function displacement(latticeKey, { size, jitter = DEFAULTS.jitter }) {
  let h = 2166136261;
  for (let i = 0; i < latticeKey.length; i += 1) { h ^= latticeKey.charCodeAt(i); h = Math.imul(h, 16777619); }
  const u = ((h >>> 0) % 100000) / 100000;
  let g = 2166136261;
  for (let i = latticeKey.length - 1; i >= 0; i -= 1) { g ^= latticeKey.charCodeAt(i); g = Math.imul(g, 16777619); }
  const v = ((g >>> 0) % 100000) / 100000;
  const angle = u * Math.PI * 2;
  const radius = v * jitter * size;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

export const area = (points) => {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i];
    const n = points[(i + 1) % points.length];
    sum += p.x * n.y - n.x * p.y;
  }
  return sum / 2;
};

/**
 * Jacobi sweeps: every cell pushes each of its edges along that edge's outward normal by its own area error, the
 * pushes are summed per shared vertex, and the loop repeats a fixed number of times. Deterministic: no clock, no
 * random, and the residual is reported rather than assumed.
 */
export function projectAreas(vertices, cells, { size = DEFAULTS.size, sweeps = DEFAULTS.sweeps, step = 0.09 } = {}) {
  const keysOf = (cell) => [0, 1, 2, 3, 4, 5].map((i) => cornerKey(cell.q, cell.r, i));
  const latticeArea = cells.map((cell) => Math.abs(area([0, 1, 2, 3, 4, 5].map((i) => cornerPoint(cell.q, cell.r, i, size)))));
  for (let sweep = 0; sweep < sweeps; sweep += 1) {
    const push = new Map();
    cells.forEach((cell, index) => {
      const keys = keysOf(cell);
      const points = keys.map((k) => vertices.get(k));
      const signed = area(points);
      const target = latticeArea[index];
      // positive: the cell is too small, push every edge of it outward; clamped so one bad sweep cannot throw the board apart
      const error = Math.max(-0.6, Math.min(0.6, (target - Math.abs(signed)) / target));
      const orientation = signed >= 0 ? 1 : -1;   // the outward normal depends on which way the ring winds
      for (let j = 0; j < 6; j += 1) {
        const a = points[j];
        const b = points[(j + 1) % 6];
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const len = Math.hypot(ex, ey) || 1;
        const d = error * size * step;
        const dx = (orientation * ey * d) / len;
        const dy = (-orientation * ex * d) / len;
        for (const k of [keys[j], keys[(j + 1) % 6]]) {
          const acc = push.get(k) || { x: 0, y: 0 };
          acc.x += dx;
          acc.y += dy;
          push.set(k, acc);
        }
      }
    });
    for (const [k, d] of push) {
      const v = vertices.get(k);
      vertices.set(k, { x: v.x + d.x, y: v.y + d.y });
    }
  }
}

export function buildBoard({ radius = DEFAULTS.radius, size = DEFAULTS.size, jitter = false, sweeps = DEFAULTS.sweeps } = {}) {
  const cells = boardCells(radius);
  const vertices = new Map();
  for (const cell of cells) {
    for (let i = 0; i < 6; i += 1) {
      const k = cornerKey(cell.q, cell.r, i);
      if (vertices.has(k)) continue;
      const base = cornerPoint(cell.q, cell.r, i, size);
      const d = jitter ? displacement(k, { size }) : { x: 0, y: 0 };
      vertices.set(k, { x: base.x + d.x, y: base.y + d.y });
    }
  }
  if (jitter) projectAreas(vertices, cells, { size, sweeps });
  const shapes = cells.map((cell) => [0, 1, 2, 3, 4, 5].map((i) => vertices.get(cornerKey(cell.q, cell.r, i))));
  return { cells, vertices, shapes };
}

/** Per-cell area error against the lattice, in one pass: worst, mean, and how many cells came back non-finite. */
export function areaError(lattice, irregular) {
  let worst = 0;
  let mean = 0;
  let nonFinite = 0;
  for (let i = 0; i < irregular.shapes.length; i += 1) {
    const target = Math.abs(area(lattice.shapes[i]));
    const got = Math.abs(area(irregular.shapes[i]));
    const rel = Math.abs(got - target) / target;
    if (!Number.isFinite(rel)) nonFinite += 1;
    else { worst = Math.max(worst, rel); mean += rel / irregular.shapes.length; }
  }
  return { worst, mean, nonFinite };
}

/** The side a board of `2 * radius + 1` cells across needs to fit `width` pixels. */
export const fitSize = (radius, width) => width / ((2 * radius + 1) * SQRT3);
