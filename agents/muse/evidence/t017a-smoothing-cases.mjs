/**
 * The three cases the owner named for any smoothing of the border, drawn by the renderer we actually have.
 *
 *   node agents/muse/evidence/t017a-smoothing-cases.mjs
 *
 * Each case is a small hex board built here, drawn through the page's own modules - buildScene, toSvg, buildOverlay,
 * overlayToSvg - into one standalone page per case, then screenshotted twice: once at a phone viewport (393x852, the
 * size the owner judges) and once with the camera four times closer on the feature, which is the 4x reading.
 *
 * What the pictures are for: the drawing today is the boundary of the owned set, so it cannot claim an ownership or a
 * connection the engine does not have. The cases are where a smoothed contour would: a one-cell corridor that
 * disappears if the edge cuts inward, a one-cell pocket that shrinks to a blob, and two holdings that touch at one
 * vertex only, which a curve would join into one border.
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

/** A corridor of `a` one cell wide, from a blob at each end, with `b` on both sides of the corridor. */
function corridor() {
  const map = board();
  const claims = [];
  for (const [q, r] of [[-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0]]) claims.push([q, r, 'a']);
  for (const [q, r] of [[-3, 1], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [3, 1]]) claims.push([q, r, 'b']);
  for (const [q, r] of [[-3, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [3, -1]]) claims.push([q, r, 'b']);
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

/** Two holdings of `a` that meet at one vertex only, with `b` everywhere around them. */
function contact() {
  const map = board();
  const claims = [[0, 0, 'a'], [2, -1, 'a']];
  for (const t of ring({ q: 0, r: 0 }, 1)) claims.push([t.q, t.r, 'b']);
  for (const t of ring({ q: 2, r: -1 }, 1)) claims.push([t.q, t.r, 'b']);
  return { name: 'contact', map, ownership: ownershipOf(map, claims), focus: { q: 1, r: -1 } };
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
const cases = [corridor(), pocket(), contact()];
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
