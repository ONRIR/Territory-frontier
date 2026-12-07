/**
 * Reviewer's adversarial test for A12: the byte form must depend on the state, not on the order
 * the state was built in. A serializer that leans on Map insertion order passes the
 * implementation's own test (one scripted sequence, run twice) and fails this one.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, tilesInOrder } from '../../src/core/map.mjs';
import { createOwnership } from '../../src/core/ownership.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { serializeState } from '../../src/core/serialize.mjs';
import { key } from '../../src/core/hex.mjs';

function land(map, n) {
  return [...tilesInOrder(map)].filter((t) => t.terrain !== 'water').slice(0, n);
}

test('the same state built in a different order serializes byte-identically', () => {
  const map = generateMap({ width: 9, height: 7, seed: 606 });
  const [a, b, c] = land(map, 3);

  const forward = createOwnership();
  forward.setStart('p1', a, map);
  forward.setStart('p2', b, map);
  forward.claim(a, 'p1');
  forward.claim(b, 'p2');
  forward.claim(c, 'p1');
  const ledgerForward = createLedger({ p1: 100, p2: 50 });

  const backward = createOwnership();
  backward.setStart('p2', b, map);
  backward.setStart('p1', a, map);
  backward.claim(c, 'p1');
  backward.claim(b, 'p2');
  backward.claim(a, 'p1');
  const ledgerBackward = createLedger();
  ledgerBackward.credit('p2', 20);
  ledgerBackward.credit('p1', 60);
  ledgerBackward.credit('p2', 30);
  ledgerBackward.credit('p1', 40);

  assert.equal(ledgerForward.balanceOf('p1'), ledgerBackward.balanceOf('p1'));
  assert.equal(ledgerForward.balanceOf('p2'), ledgerBackward.balanceOf('p2'));
  assert.equal(
    serializeState({ map, ownership: forward, ledger: ledgerForward }),
    serializeState({ map, ownership: backward, ledger: ledgerBackward }),
    'two routes to the same state produced different bytes',
  );
});

test('the serialized form lists every tile once, in ascending q then r', () => {
  const map = generateMap({ width: 6, height: 5, seed: 607 });
  const ownership = createOwnership();
  const ledger = createLedger({ p1: 10 });
  const text = serializeState({ map, ownership, ledger });
  const tileLines = text.split('\n').filter((l) => l.startsWith('tile:'));
  assert.equal(tileLines.length, map.tiles.size, 'a tile is missing from or duplicated in the byte form');
  const coords = tileLines.map((l) => l.split(':')[1].split(',').map(Number));
  for (let i = 1; i < coords.length; i += 1) {
    const [q0, r0] = coords[i - 1];
    const [q1, r1] = coords[i];
    assert.ok(q0 < q1 || (q0 === q1 && r0 < r1), `tiles out of order at line ${i}`);
  }
  assert.ok(text.startsWith(`map:${map.width}x${map.height}:${map.seed}`), 'the header is not the map identity');
});

test('a tile with no owner serializes as a dash, and an owner id with a colon cannot break the format', () => {
  const map = generateMap({ width: 3, height: 3, seed: 608 });
  const ownership = createOwnership();
  const ledger = createLedger();
  const first = [...tilesInOrder(map)][0];
  assert.ok(serializeState({ map, ownership, ledger }).includes(`${key(first.q, first.r)}:`));
  assert.ok(serializeState({ map, ownership, ledger }).includes(':-'));
  ownership.claim(first, 'p:1');
  const text = serializeState({ map, ownership, ledger });
  assert.ok(text.includes('p:1'), 'an owner id containing a colon was dropped');
  assert.equal(text.split('\n').filter((l) => l.startsWith('tile:')).length, map.tiles.size);
});
