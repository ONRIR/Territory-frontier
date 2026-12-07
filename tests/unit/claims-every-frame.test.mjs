/**
 * T-017a's A3, the criterion the owner's direction document calls the hard test: at every animation frame, not at a
 * sample of frames, the tiles the picture claims as owned equal the engine's owner map for that frame's time, and at
 * the end of the animation the drawn edge is identical to the settled border.
 *
 * The reviewer's O-7 is why this file exists: the round had two tests adjacent to A3 - a frame leaves the drawing's
 * html byte-identical, and the band is a stroke with no fill - and neither is the comparison A3 names. An implication
 * is not an assertion.
 *
 * Every frame is visited by construction: the loop bound is the frame count, and each iteration captures the page as
 * it stands at that frame. The last test mutates the drawn html once, in memory, to show the comparison bites.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { mountScreen } from '../../src/ui/viewport.mjs';
import { bandAt, BAND_WIDTH } from '../../src/render/front.mjs';
import { demoState, DEMO } from '../../src/ui/screen.mjs';
import { fitCamera } from '../../src/render/camera.mjs';
import { buildOverlay, frontLine } from '../../src/render/overlay.mjs';
import { nationName } from '../../src/ui/snapshot.mjs';
import { formatValue } from '../../src/ui/format.mjs';
import { key } from '../../src/core/hex.mjs';

const VIEWPORT = { width: 393, height: 852 };
const FRAMES = 6;

function stubPage() {
  const attrs = new Map();
  const band = {
    setAttribute(name, value) { attrs.set(name, String(value)); },
    getAttribute(name) { return attrs.has(name) ? attrs.get(name) : null; },
  };
  const element = { innerHTML: '', querySelector: (s) => (s === '[data-band="1"]' ? band : null) };
  const window = {
    innerWidth: VIEWPORT.width,
    innerHeight: VIEWPORT.height,
    document: { documentElement: { clientWidth: VIEWPORT.width, clientHeight: VIEWPORT.height }, getElementById: () => element },
    addEventListener() {}, removeEventListener() {}, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {},
  };
  return { window, element, band, attrs };
}

/** The picture's own claim: the owner each drawn tile says it has, in the engine's key form. */
function drawnClaims(html) {
  return [...html.matchAll(/<polygon[^>]*>/g)]
    .map((m) => m[0])
    .map((tag) => {
      const tile = / data-tile="([^"]*)"/.exec(tag)[1];
      const owner = / data-owner="([^"]*)"/.exec(tag)[1];
      return `${tile}=${owner}`;
    })
    .sort();
}

/**
 * The engine's own claim: every tile on the board with the owner the engine gives it, in the same form. The
 * ownership holds only the tiles somebody owns, so the unowned ones are read as the empty owner the drawing uses.
 */
function engineClaims(map, ownership) {
  const owned = new Map(ownership.entries());
  return [...map.tiles.keys()]
    .map((tile) => `${tile}=${owned.has(tile) && owned.get(tile) !== null ? owned.get(tile) : ''}`)
    .sort();
}

function setup() {
  const state = demoState(DEMO);
  const { map, ownership } = state;
  const camera = fitCamera(map, VIEWPORT, DEMO.padding);
  const claimed = ownership.entries().find(([, owner]) => owner !== null);
  const diff = [{ tile: claimed[0], from: claimed[1], to: claimed[1] === 'p1' ? 'p2' : 'p1' }];
  const path = frontLine({ map, ownership, camera, viewport: VIEWPORT, diff }).d;
  const page = stubPage();
  const screen = mountScreen({ window: page.window, document: page.window.document, state, front: { diff, path }, framesPerStep: FRAMES });
  return { state, map, ownership, camera, diff, path, page, screen };
}

test('A3: at every frame the picture claims exactly the engine\'s tiles, and the band is that frame\'s pure function', () => {
  const { map, ownership, diff, page, screen } = setup();
  const engine = engineClaims(map, ownership);
  const visited = [];
  for (let frame = 0; frame <= FRAMES; frame += 1) {
    if (frame > 0) screen.advance(1);
    const captured = screen.capture();
    assert.deepEqual(drawnClaims(page.element.innerHTML), engine, `frame ${frame}: the picture's claim is not the engine's map`);
    assert.equal(captured.frame, Math.min(frame, FRAMES), `frame ${frame}: the counter is not the frame visited`);
    assert.equal(captured.width, bandAt({ diff, frame: Math.min(frame, FRAMES), framesPerStep: FRAMES }).width,
      `frame ${frame}: the band is not the pure function of the counter`);
    visited.push(captured.frame);
  }
  // Every frame from the first to the settled one, in order, with none skipped and none repeated.
  assert.deepEqual(visited, [0, 1, 2, 3, 4, 5, 6]);
});

test('A3: the settled frame leaves no band, and the drawn nation edge is the settled border', () => {
  const { state, map, ownership, camera, page, screen } = setup();
  screen.advance(FRAMES);
  const settled = screen.capture();
  assert.equal(settled.settled, true);
  assert.equal(settled.width, 0, 'the settled frame still carries a band');
  assert.equal(settled.opacity, 0);
  assert.equal(Number(page.band.getAttribute('stroke-width')), 0);

  // The border the page draws for each nation is the settled overlay's own path, byte for byte.
  const overlay = buildOverlay({ map, ownership, camera, viewport: VIEWPORT, nameOf: nationName, formatValue });
  const drawn = [...page.element.innerHTML.matchAll(/<path[^>]*data-owner="([^"]*)"[^>]*d="([^"]*)"/g)]
    .map((m) => [m[1], m[2]]);
  const drawnPaths = new Map([...page.element.innerHTML.matchAll(/<path d="([^"]*)"[^>]*data-owner="([^"]*)"/g)].map((m) => [m[2], m[1]]));
  for (const border of overlay.borders) {
    if (border.owner === '') continue;
    assert.equal(drawnPaths.get(border.owner), border.d, `nation ${border.owner}: the drawn edge is not the settled border`);
  }
  // The picture's nations are the engine's owners, with no extra claim on any element.
  const owners = new Set([...page.element.innerHTML.matchAll(/data-owner="([^"]*)"/g)].map((m) => m[1]).filter((o) => o !== ''));
  const engineOwners = new Set([...ownership.entries()].map(([, owner]) => owner));
  assert.deepEqual([...owners].sort(), [...engineOwners].sort());
});

test("A3: the comparison bites - one tile's claim changed in the drawn html fails it", () => {
  const { map, ownership, page, screen } = setup();
  screen.advance(2);
  const engine = engineClaims(map, ownership);
  const html = page.element.innerHTML;
  const [first] = [...html.matchAll(/<polygon[^>]*>/g)];
  const owner = / data-owner="([^"]*)"/.exec(first[0])[1];
  const wrong = owner === 'p1' ? 'p2' : 'p1';
  const mutated = html.replace(first[0], first[0].replace(` data-owner="${owner}"`, ` data-owner="${wrong}"`));
  assert.notDeepEqual(drawnClaims(mutated), engine, 'a frame that claims a tile the engine does not own passed the comparison');
});
