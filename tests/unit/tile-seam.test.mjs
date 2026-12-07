/**
 * T-017a's A2, first clause: "in the renders at all three sizes no hex edge is visible inside a nation's
 * territory". The reviewer's O-6 is why this file exists: removing the tile stroke removed the drawn line and left
 * the seam, because a polygon covers only part of its own boundary pixel and two adjacent fills are each blended
 * against the background along the edge they share. The picture still read as 432 cells with the lines taken off.
 *
 * The fix is a stroke in the tile's own fill colour, and the assertions here are the ones that can see it: every
 * tile polygon's stroke, where present, is its fill (so no tile draws a line of another colour), every tile has one
 * (so no tile leaves its edge to the background), and the nation borders are still one stroked path each. The seam
 * itself is a rendering fact that no attribute can prove, so the render at 4x is the evidence for it and the
 * attributes are what stop it coming back.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { buildScene, SEAM_WIDTH } from '../../src/render/scene.mjs';
import { toSvg } from '../../src/render/svg.mjs';
import { demoWorld, DEMO, demoScreen, demoState } from '../../src/ui/screen.mjs';
import { fitCamera } from '../../src/render/camera.mjs';
import { overlayToSvg } from '../../src/render/overlay-svg.mjs';
import { buildOverlay } from '../../src/render/overlay.mjs';
import { nationName } from '../../src/ui/snapshot.mjs';
import { formatValue } from '../../src/ui/format.mjs';

const { map, ownership } = demoWorld(DEMO);
const VIEWPORTS = [{ width: 393, height: 852 }, { width: 360, height: 800 }, { width: 844, height: 390 }];

const polygons = (svg) => [...svg.matchAll(/<polygon[^>]*>/g)].map((m) => m[0]);
const attr = (tag, name) => {
  const found = new RegExp(` ${name}="([^"]*)"`).exec(tag);
  return found ? found[1] : null;
};

test('A2: every tile polygon strokes its own fill, at the three sizes, so no tile leaves its edge to the background', () => {
  for (const viewport of VIEWPORTS) {
    const scene = buildScene({ map, ownership, camera: fitCamera(map, viewport, DEMO.padding), viewport });
    const drawn = polygons(toSvg(scene));
    assert.equal(drawn.length, scene.shapes.length, `${viewport.width}x${viewport.height}: not one polygon per shape`);
    const wrongColour = drawn.filter((tag) => attr(tag, 'stroke') !== attr(tag, 'fill'));
    assert.equal(wrongColour.length, 0, `${viewport.width}x${viewport.height}: ${wrongColour.length} polygons stroke a colour that is not their fill`);
    const unstroked = drawn.filter((tag) => attr(tag, 'stroke') === null);
    assert.equal(unstroked.length, 0, `${viewport.width}x${viewport.height}: ${unstroked.length} polygons have no stroke, so their edge is left to the background`);
    // The stroke is a hairline that covers the boundary pixel, not a drawn grid line.
    for (const tag of drawn.slice(0, 20)) {
      const width = Number(attr(tag, 'stroke-width'));
      assert.ok(width > 0 && width <= 1, `a tile stroke is ${width} wide, outside the hairline A2 allows`);
    }
  }
  assert.ok(SEAM_WIDTH > 0 && SEAM_WIDTH <= 1, 'the seam width is outside the hairline range');
});

test('A2: the page draws no line border, and one stroked path per nation', () => {
  const viewport = { width: 393, height: 852 };
  const { svg } = demoScreen({ state: demoState(DEMO), viewport });
  assert.equal((svg.match(/<line/g) || []).length, 0, 'a per-segment line border survives in the page');
  // The map's own outline is a path with an empty data-owner; a nation's path is one with a name.
  const strokedPaths = [...svg.matchAll(/<path[^>]*data-owner="([^"]*)"[^>]*>/g)]
    .filter((m) => m[1] !== '')
    .map((m) => m[0])
    .filter((tag) => attr(tag, 'stroke') !== null);
  const nations = new Set([...ownership.entries()].map(([, owner]) => owner));
  assert.equal(strokedPaths.length, nations.size, 'the page does not draw one stroked path per nation');
});
