/**
 * T-017 evidence: the landscape arrangement before and after the round, and how much of the board the panels
 * cover at 844x390 - measured from the layout and the drawn SVG, never from a screenshot.
 *
 * Run it from any checkout of this repository:  node agents/muse/evidence/t017-landscape-unchanged.mjs
 * The panels come from layoutHud; the map's drawn rect is the bounding box of the polygons the screen actually
 * draws, so it is the fit the screen uses and not a second one computed beside it. A hex "touches" a panel when
 * its own bounding box overlaps the panel's rect, is "fully hidden" when its box sits entirely inside a panel,
 * and has its "centre covered" when the hex's centre point falls inside a panel. The reviewer's definitions.
 */
import { execFileSync } from 'node:child_process';
import { layoutHud } from '../../../src/ui/layout.mjs';
import { demoScreen, demoState } from '../../../src/ui/screen.mjs';

const VIEWPORT = { width: 844, height: 390 };
const rects = (svg) => [...svg.matchAll(/<polygon[^>]*points="([^"]+)"/g)].map((m) => {
  const pts = m[1].trim().split(/\s+/).map((p) => p.split(',').map(Number));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs); const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
});
const inside = (hex, p) => hex.x >= p.x && hex.y >= p.y && hex.x + hex.w <= p.x + p.w && hex.y + hex.h <= p.y + p.h;
const overlaps = (hex, p) => hex.x < p.x + p.w && hex.x + hex.w > p.x && hex.y < p.y + p.h && hex.y + hex.h > p.y;
const coversCentre = (hex, p) => {
  const cx = hex.x + hex.w / 2; const cy = hex.y + hex.h / 2;
  return cx >= p.x && cx <= p.x + p.w && cy >= p.y && cy <= p.y + p.h;
};

const layout = layoutHud({ viewport: VIEWPORT, rows: 2 });
const svg = demoScreen({ state: demoState(), viewport: VIEWPORT }).svg;
const hexes = rects(svg);
const panels = Object.entries(layout.panels).map(([name, p]) => ({ name, ...p }));
const xs = hexes.map((h) => h.x); const ys = hexes.map((h) => h.y);
const xe = hexes.map((h) => h.x + h.w); const ye = hexes.map((h) => h.y + h.h);
const drawn = [Math.min(...xs), Math.min(...ys), Math.max(...xe) - Math.min(...xs), Math.max(...ye) - Math.min(...ys)];

const touching = hexes.filter((h) => panels.some((p) => overlaps(h, p)));
const hidden = hexes.filter((h) => panels.some((p) => inside(h, p)));
const centres = hexes.filter((h) => panels.some((p) => coversCentre(h, p)));
const under = (h) => panels.filter((p) => inside(h, p) || coversCentre(h, p)).map((p) => p.name).sort().join('+');

console.log(JSON.stringify({
  commit: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(),
  panels: Object.fromEntries(panels.map((p) => [p.name, [p.x, p.y, p.w, p.h]])),
  mapDrawn: drawn.map((n) => +n.toFixed(4)),
  hexes: hexes.length,
  touching: touching.length,
  fullyHidden: hidden.length,
  centreCovered: centres.length,
  hiddenByPanel: hidden.reduce((acc, h) => { const k = under(h); acc[k] = (acc[k] || 0) + 1; return acc; }, {}),
}));
