/**
 * The three cases the owner named for any smoothing of the border, drawn by the renderer we actually have.
 *
 *   node agents/muse/evidence/t017a-smoothing-cases.mjs
 *
 * Each case is a small hex board built here, drawn through the page's own modules - buildScene, toSvg, buildOverlay,
 * overlayToSvg - into one standalone page per case, then screenshotted twice: once at a phone viewport (393x852, the
 * size the owner judges) and once with the camera four times closer on the feature, which is the 4x reading.
 *
 * What the pictures are for: they are the baseline. Each one draws the exact boundary of the owned set through the
 * renderer we have, so the picture keeps every feature the engine has - and that is what a smoothed contour would
 * break: a one-cell corridor that vanishes if the edge cuts inward, a one-cell pocket that shrinks to a blob, and a
 * one-cell gap that a smoothing which fills notches would close into a land bridge. The pictures show the features
 * the refusal is about; the refusal itself is geometry, not these renders.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { buildScene } from '../../../src/render/scene.mjs';
import { toSvg } from '../../../src/render/svg.mjs';
import { buildOverlay } from '../../../src/render/overlay.mjs';
import { overlayToSvg } from '../../../src/render/overlay-svg.mjs';
import { createOwnership } from '../../../src/core/ownership.mjs';
import { key, ring } from '../../../src/core/hex.mjs';
import { tileCenter } from '../../../src/render/layout.mjs';

const OUT = new URL('./', import.meta.url).pathname;
const VIEWPORT = { width: 393, height: 852 };
const CHROME = process.env.CHROME || 'google-chrome';
const RADIUS = 4;

const tile = (q, r) => ({ q, r, terrain: 'plains', population: 10, resource: 2 });

function board() {
  const tiles = new Map();
  const add = (q, r) => tiles.set(key(q, r), tile(q, r));
  add(0, 0);
  for (let step = 1; step <= RADIUS; step += 1) for (const t of ring({ q: 0, r: 0 }, step)) add(t.q, t.r);
  return { width: 9, height: 9, seed: 1, tiles };
}

function ownershipOf(map, claims) {
  const ownership = createOwnership();
  const seen = new Set();
  for (const [q, r, player] of claims) {
    const k = key(q, r);
    if (seen.has(k)) continue;           // two fixtures may name the same tile; the first claim wins
    seen.add(k);
    const claimed = ownership.claim(map.tiles.get(k), player);
    if (!claimed.ok) throw new Error(claimed.reason);
  }
  return ownership;
}

/**
 * A corridor of `a` one cell wide, joining a blob of `a` at each end, with `b` on both sides of the corridor.
 *
 * The first version of this fixture claimed the single row `r = 0, q = -3..3` and put `b` above and below it, with
 * nothing at the ends: a bar of `a` with `b` on both sides and no land it connects. That picture cannot show a
 * connection disappearing, because it has no connection to lose (the Reviewer's ruling on A-056). The blobs at the
 * ends are what make the corridor a corridor: `a` at the left end, one cell wide through the middle, `a` again at the
 * right end.
 */
function corridor() {
  const map = board();
  const claims = [];
  for (let q = -3; q <= 3; q += 1) claims.push([q, 0, 'a']);                       // the corridor itself
  for (const q of [-3, -2, 2, 3]) for (const r of [1, -1]) claims.push([q, r, 'a']); // the two blobs it joins
  for (const q of [-1, 0, 1]) for (const r of [1, -1]) claims.push([q, r, 'b']);     // `b` on both sides of it
  return { name: 'corridor', map, ownership: ownershipOf(map, claims), focus: { q: 0, r: 0 } };
}

/** One cell of `a` inside `b`: the pocket. */
function pocket() {
  const map = board();
  const claims = [[0, 0, 'a']];
  for (const t of ring({ q: 0, r: 0 }, 1)) claims.push([t.q, t.r, 'b']);
  for (const t of ring({ q: 0, r: 0 }, 2)) claims.push([t.q, t.r, 'b']);
  return { name: 'pocket', map, ownership: ownershipOf(map, claims), focus: { q: 0, r: 0 } };
}

/**
 * Two parts of `a` separated by a single cell of `b`: the one-cell gap.
 *
 * This replaces the "contact point" case, which cannot exist on a hexagonal grid: three cells meet at every vertex
 * and any two of them share an edge, so two cells cannot share a vertex without also sharing an edge. The old fixture
 * built (0,0) and (2,-1), which are a whole edge apart - the picture showed a cell of `b` between two cells of `a`,
 * which is this case, not a contact point (the Reviewer's ruling on A-056).
 *
 * The gap is the case where a connection can be *drawn that the engine does not have*: a smoothing that closes narrow
 * notches - which is what makes a border look organic, and is the opposite of cutting corners - fills the one cell of
 * `b` between the two parts and joins them into one shape. The exact drawing keeps them apart, because they are apart.
 */
function gap() {
  const map = board();
  const claims = [];
  for (const q of [-3, -2, -1, 1, 2, 3]) for (const r of [-1, 0, 1]) claims.push([q, r, 'a']);
  for (const r of [-1, 0, 1]) claims.push([0, r, 'b']);      // one cell of `b` between the two parts of `a`
  return { name: 'gap', map, ownership: ownershipOf(map, claims), focus: { q: 0, r: 0 } };
}

function page(caseWorld, size) {
  const centre = tileCenter(caseWorld.map.tiles.get(key(caseWorld.focus.q, caseWorld.focus.r)), { size });
  const camera = { center: centre, size };
  const scene = buildScene({ map: caseWorld.map, ownership: caseWorld.ownership, camera, viewport: VIEWPORT });
  const overlay = buildOverlay({
    map: caseWorld.map, ownership: caseWorld.ownership, camera, viewport: VIEWPORT,
    nameOf: (id) => String(id), formatValue: String,
  });
  const sceneSvg = toSvg(scene).replace(/<\/svg>\s*$/, '');
  // The labels and the unit icons are not what these pictures are about, and both would sit on top of the feature:
  // the evidence is the fill and the border, so the page carries those two layers and nothing else.
  overlay.labels = [];
  overlay.icons = [];
  const fragment = overlayToSvg(overlay, { viewport: VIEWPORT });
  return `<!doctype html><html><head><meta charset="utf-8"><title>${caseWorld.name} at size ${size}</title></head>`
    + `<body style="margin:0;background:#0b1015">${sceneSvg}${fragment}</svg></body></html>`;
}

const NORMAL_SIZE = 18;
const cases = [corridor(), pocket(), gap()];
const written = [];
for (const caseWorld of cases) {
  for (const [label, size] of [['normal', NORMAL_SIZE], ['4x', NORMAL_SIZE * 4]]) {
    const html = `${OUT}t017a-case-${caseWorld.name}-${label}.html`;
    const png = `${OUT}t017a-case-${caseWorld.name}-${label}.png`;
    writeFileSync(html, page(caseWorld, size));
    execFileSync(CHROME, [
      '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      `--window-size=${VIEWPORT.width},${VIEWPORT.height}`, '--force-device-scale-factor=2',
      `--screenshot=${png}`, `file://${html}`,
    ], { stdio: 'ignore' });
    written.push(png);
  }
}
console.log(JSON.stringify({ cases: cases.map((c) => c.name), files: written.map((f) => f.replace(OUT, '')), viewport: `${VIEWPORT.width}x${VIEWPORT.height}`, normalCellPx: NORMAL_SIZE, zoomCellPx: NORMAL_SIZE * 4 }, null, 2));
