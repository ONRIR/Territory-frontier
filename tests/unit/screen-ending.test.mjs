/**
 * A6, the owner's 14:45 ruling: a match not decided within the step limit ends as a draw, the record names no
 * winner, and the screen shows it as a draw.
 *
 * Mutation that must fail this file: make `runMatch` return a winner on a stalemate, or colour the leader on a
 * drawn result.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { demoScreen } from '../../src/ui/screen.mjs';
import { runMatch, STEP_LIMIT } from '../../src/core/match.mjs';

const VIEWPORT = { width: 844, height: 390 };
const texts = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => ({ attrs: m[1], content: m[2] }));

test('A6: a stalemate is a draw in the record and on the screen, and names no winner', () => {
  const match = runMatch({ seed: 7, steps: STEP_LIMIT });

  assert.equal(match.result.winner, null, 'the drawn match names a winner');
  assert.equal(match.result.reason, 'draw at the step limit', 'the draw does not say why');
  assert.ok(match.result.ground && Number.isInteger(match.result.ground.p1) && Number.isInteger(match.result.ground.p2),
    'the draw does not record the ground each nation held');

  const screen = demoScreen({ state: match.state, result: match.result, viewport: VIEWPORT });
  const ending = texts(screen.svg).filter((entry) => entry.attrs.includes('data-ending='));
  assert.equal(ending.length, 1, `the screen drew ${ending.length} endings`);
  assert.match(ending[0].attrs, /data-ending="draw"/, 'the screen does not draw the ending as a draw');
  assert.equal(ending[0].content, 'DRAW');
  assert.equal(texts(screen.svg).filter((entry) => entry.attrs.includes('data-ending="winner"')).length, 0,
    'the screen named a winner on a drawn match');
});

test('A6: a decided match still names its winner', () => {
  const match = runMatch({ seed: 23, steps: STEP_LIMIT });
  assert.ok(match.result.winner, 'the decided seed reported no winner');

  const screen = demoScreen({ state: match.state, result: match.result, viewport: VIEWPORT });
  const ending = texts(screen.svg).filter((entry) => entry.attrs.includes('data-ending='));
  assert.equal(ending.length, 1);
  assert.match(ending[0].attrs, /data-ending="winner"/);
  assert.equal(ending[0].content, `${String(match.result.winner).toUpperCase()} WINS`);
});

test('A6: no result draws no ending at all', () => {
  const screen = demoScreen({ state: runMatch({ seed: 7, steps: 3 }).state, viewport: VIEWPORT });
  assert.equal(texts(screen.svg).filter((entry) => entry.attrs.includes('data-ending=')).length, 0);
});
