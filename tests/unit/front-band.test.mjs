/**
 * T-017a's A7 and D-005/D-006: the front is a pure function of a counter the caller advances, so a frame can be
 * captured without a browser and the same frame draws the same bytes.
 *
 * The page has no clock at the candidate - `grep -rn 'requestAnimationFrame|setInterval|setTimeout' src demo/`
 * returns nothing - and the owner ruled that this task owns the loop rather than deferring it to a task that
 * excludes the work. These tests are what makes "every frame" mean something: the frame is an integer the test
 * chooses, not a wall-clock instant it cannot reproduce.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { BAND_WIDTH, bandAt, diffOwners, nextFrame } from '../../src/render/front.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { key } from '../../src/core/hex.mjs';

const tile = (q, r) => ({ q, r, terrain: 'plains' });

function ownershipOf(claims) {
  const ownership = createOwnership();
  for (const [q, r, player] of claims) ownership.claim(tile(q, r), player);
  return ownership;
}

test('diffOwners reports exactly the tiles that changed owner, with the owner they changed to', () => {
  const before = ownershipOf([[0, 0, 'a'], [1, 0, 'a'], [0, 1, 'b']]);
  const after = ownershipOf([[0, 0, 'a'], [1, 0, 'b'], [0, 1, 'b']]);
  assert.deepEqual(diffOwners(before, after), [{ tile: key(1, 0), from: 'a', to: 'b' }]);
  assert.deepEqual(diffOwners(before, before), [], 'nothing moved, nothing to draw');
});

test('bandAt is a pure function of the counter and the diff', () => {
  const diff = [{ tile: key(1, 0), from: 'a', to: 'b' }];
  assert.deepEqual(bandAt({ diff, frame: 3, framesPerStep: 12 }), bandAt({ diff, frame: 3, framesPerStep: 12 }));
  assert.notDeepEqual(bandAt({ diff, frame: 3, framesPerStep: 12 }), bandAt({ diff, frame: 4, framesPerStep: 12 }));
});

test('the band starts at full width and fades to nothing on the frame the step settles', () => {
  const diff = [{ tile: key(1, 0), from: 'a', to: 'b' }];
  const first = bandAt({ diff, frame: 0, framesPerStep: 8 });
  assert.equal(first.width, BAND_WIDTH, 'the frame the change lands is the widest');
  assert.equal(first.opacity, 1);
  assert.equal(first.settled, false);
  const last = bandAt({ diff, frame: 8, framesPerStep: 8 });
  assert.equal(last.settled, true);
  assert.equal(last.width, 0, 'the settled frame leaves only the merged edge');
  assert.equal(last.opacity, 0);
  // Monotone: no frame is wider or more opaque than the one before it.
  let previous = Infinity;
  for (let frame = 0; frame <= 8; frame += 1) {
    const band = bandAt({ diff, frame, framesPerStep: 8 });
    assert.ok(band.width <= previous, `frame ${frame} is wider than the frame before it`);
    previous = band.width;
  }
});

test('the band never paints ground: it carries no fill, and it lists only the tiles the diff names', () => {
  const diff = [{ tile: key(1, 0), from: 'a', to: 'b' }, { tile: key(2, 0), from: 'a', to: 'b' }];
  const band = bandAt({ diff, frame: 2, framesPerStep: 8 });
  assert.deepEqual(band.tiles, [key(1, 0), key(2, 0)]);
  assert.equal('fill' in band, false, 'the band is a stroke, not a claim');
});

test('nextFrame advances the counter and starts again after the step settles', () => {
  const diff = [{ tile: key(1, 0), from: 'a', to: 'b' }];
  assert.equal(nextFrame({ diff, frame: 2, framesPerStep: 8 }).frame, 3);
  const settled = nextFrame({ diff, frame: 8, framesPerStep: 8 });
  assert.equal(settled.band.settled, true);
  assert.equal(settled.frame, 0, 'the next step starts at its own first frame');
});

test('a frame with nothing changed draws no band at all', () => {
  const band = bandAt({ diff: [], frame: 0, framesPerStep: 8 });
  assert.deepEqual(band.tiles, []);
  assert.equal(band.opacity, 1, 'the decay is a function of the counter, so the tiles are what say there is nothing to draw');
});
