/**
 * T-017b round 5: the toast's refusal line is cut to the box it is drawn in (Main's 03:54 decision).
 *
 * The numbers here are the measured ones: at 360x800 the toast's detail box is 168 pixels wide at size 8, the engine's
 * longest page-reachable refusal is 219.75 pixels by this model (219.22 by Chrome's own measurement), and five of its
 * reasons are wider than the box. A line that fits must come back **identical** - not re-rendered, not trimmed - so
 * nothing that was already correct changes.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { ELLIPSIS, FIT_MARGIN, fitText, widthOf } from '../../src/ui/text-width.mjs';

const BOX = { width: 168, size: 8 };

test('the width model is additive, empty-safe, and scales with the size', () => {
  assert.equal(widthOf(''), 0);
  assert.ok(widthOf('a') > 0, 'a character has no width');
  assert.ok(widthOf('aaa') > widthOf('aa'), 'width does not grow with length');
  assert.equal(widthOf('aa', 16), widthOf('aa', 8) * 2, 'width does not scale with the size');
});

test('a line that fits is returned identical, character for character', () => {
  for (const line of ['TURN 12', '3 NATIONS IN PLAY', 'REFUSED', '-12,-12 carries no building to upgrade',
    'p1 has 0 gold, cannot pay 12 upkeep', '0,0 already carries a city at level 1']) {
    assert.ok(widthOf(line) <= BOX.width - FIT_MARGIN, `${line} does not fit the box, so this case proves nothing`);
    assert.equal(fitText(line, BOX), line, `a line that fits was changed: ${line}`);
  }
});

test('a line that does not fit is cut at a word boundary, ellipsis included, inside the box', () => {
  const cases = [
    'p1 cannot pay 3 more gold, 2 more food, 1 more wood',
    'p1 owns nothing, so it may only take its start tile -1,2',
    'p1 does not own -1,2, so it cannot recruit there',
    'tile -1,2 is water; land expansion cannot take it',
    'tile -1,2 is not adjacent to any tile p1 owns',
  ];
  for (const line of cases) {
    assert.ok(widthOf(line) > BOX.width - FIT_MARGIN, `${line} fits the box, so it is not a case of this rule`);
    const cut = fitText(line, BOX);
    assert.ok(cut.endsWith(ELLIPSIS), `the cut line carries no ellipsis: ${cut}`);
    assert.ok(widthOf(cut) <= BOX.width - FIT_MARGIN, `the cut line is ${widthOf(cut)} wide, past the box: ${cut}`);
    const kept = cut.slice(0, -ELLIPSIS.length);
    assert.ok(line.startsWith(kept), `the cut line is not a prefix of the reason: ${cut}`);
    // The cut lands on a space: what is kept ends where a word ended, not in the middle of one.
    assert.equal(line[kept.length], ' ', `the line was cut mid-word: ${cut}`);
    assert.ok(!kept.endsWith(' '), `the cut line keeps a trailing space: ${cut}`);
  }
});

test('the widest page-reachable refusal is cut to the box, and the engine\'s own reason is untouched', () => {
  const worst = 'p1 cannot pay 3 more gold, 2 more food, 1 more wood';
  assert.ok(widthOf(worst) > 210, `the worst case is only ${widthOf(worst)} wide, so it is not the worst case`);
  const cut = fitText(worst, BOX);
  assert.ok(widthOf(cut) < BOX.width, `the cut line still does not fit: ${widthOf(cut)}`);
  assert.match(cut, /^p1 cannot pay 3 more gold, 2 more\.\.\.$/, `the cut line reads wrong: ${cut}`);
  assert.equal(worst, 'p1 cannot pay 3 more gold, 2 more food, 1 more wood', 'fitText changed its argument');
});

test('a single word longer than the box is cut by characters rather than drawn out of the panel', () => {
  const word = 'x'.repeat(400);
  const cut = fitText(word, BOX);
  assert.ok(cut.endsWith(ELLIPSIS));
  assert.ok(widthOf(cut) <= BOX.width - FIT_MARGIN, `the fallback cut is ${widthOf(cut)} wide`);
});
