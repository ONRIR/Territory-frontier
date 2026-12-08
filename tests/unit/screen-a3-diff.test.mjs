/**
 * T-017b, test 4: the switch is inert, and the drawing differs from the base commit only where A3 says it may.
 *
 * A3 as Main amended it at 02:36 on 2026-12-08 asks for two things and this file checks both, in the strongest form
 * the words allow (R-4-plan, "The reading this approval carries for test 4"):
 *
 * 1. **Inertness** - the same state and viewport drawn with `interaction: true` and `interaction: false` produce the
 *    same bytes.
 * 2. **The named diff** - the drawing differs from the one at this task's base commit only in the send control and in
 *    the strip row it occupies: the strip's height, the rail's height, the rail's and the leaderboard's y and the map
 *    frame.
 *
 * The second is taken by drawing the base commit's geometry from the current code (`layoutHud({ strip: STRIP.base })`,
 * which is the five fields set back to their base values and the send row absent) and comparing that drawing with the
 * **golden the base commit produced** - `agents/muse/evidence/t017b-a3-golden-844x390.svg`, drawn at `13cdbbe` by
 * `agents/muse/evidence/t017b-a3-golden.mjs` - **byte for byte**. A colour, a label, a glyph or a box that moved in both
 * modes survives that comparison and fails here; nothing weaker would catch it. What remains is then read off: outside
 * the strip, the rail and the leaderboard, the shipped drawing must be byte-identical to the base drawing, and the
 * changes inside those three must be exactly the ones A3 names.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { DEMO, demoState, demoScreen } from '../../src/ui/screen.mjs';
import { STRIP } from '../../src/ui/layout.mjs';
import { mountScreen } from '../../src/ui/viewport.mjs';
import { createWindowStub } from '../helpers/dom.mjs';

const GOLDEN = readFileSync(fileURLToPath(new URL('../../agents/muse/evidence/t017b-a3-golden-844x390.svg', import.meta.url)), 'utf8');
const VIEWPORT = DEMO.viewport;

/** The panel groups the drawing emits, in the order it emits them. */
function groupsOf(svg) {
  const out = new Map();
  for (const match of svg.matchAll(/<g data-panel="([^"]+)">\n([\s\S]*?)\n<\/g>/g)) out.set(match[1], match[2]);
  return out;
}

/** The hit rectangles, by id, as the drawing carries them. */
function hitsOf(svg) {
  const out = new Map();
  for (const match of svg.matchAll(/<rect ([^>]*data-hit="([^"]+)"[^>]*)\/>/g)) out.set(match[2], match[1]);
  return out;
}

const textsOf = (fragment) => [...fragment.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((match) => match[1]);
const attributeOf = (line, name) => (line.match(new RegExp(`${name}="(-?[\\d.]+)"`)) ?? [])[1];

test('A3: the switch is inert - the same state and viewport draw the same bytes either way', () => {
  const on = createWindowStub(VIEWPORT);
  const off = createWindowStub(VIEWPORT);
  mountScreen({
    window: on, document: on.document, state: demoState(), interaction: true,
  });
  mountScreen({
    window: off, document: off.document, state: demoState(), interaction: false,
  });
  assert.ok(on.element.innerHTML.length > 1000, 'the interactive page drew nothing');
  assert.equal(on.element.innerHTML, off.element.innerHTML, 'the switch changed the drawing');
  assert.equal(on.element.listenerCount('pointerdown'), 1, 'the interactive page has no listener');
  assert.equal(off.element.listenerCount('pointerdown'), 0, 'the switch left a listener behind');
});

test('A3: with the five fields back at their base values the current code draws the base commit\'s golden, byte for byte', () => {
  const base = demoScreen({ state: demoState(), viewport: VIEWPORT, strip: STRIP.base }).svg;
  assert.equal(base.length, GOLDEN.length, `the base-geometry drawing is ${base.length} bytes, the golden is ${GOLDEN.length}`);
  assert.equal(base, GOLDEN, 'the drawing at base geometry is not the base commit\'s drawing, so something outside the strip moved');
});

test('A3: the shipped drawing differs from the base drawing only in the strip, the rail and the leaderboard', () => {
  const base = demoScreen({ state: demoState(), viewport: VIEWPORT, strip: STRIP.base }).svg;
  const now = demoScreen({ state: demoState(), viewport: VIEWPORT }).svg;
  assert.notEqual(now, base, 'the taller strip and the send control changed nothing, so this test proves nothing');

  const baseGroups = groupsOf(base);
  const nowGroups = groupsOf(now);
  assert.deepEqual([...nowGroups.keys()], [...baseGroups.keys()], 'the drawing gained or lost a panel');

  // Everything A3 does not name is byte-identical: the card, the action bar, the minimap, the toast and the map.
  for (const name of ['card', 'actionBar', 'minimap', 'toast']) {
    assert.equal(nowGroups.get(name), baseGroups.get(name), `the ${name} panel moved or changed`);
  }
  assert.equal(groupsOf(now).size, 8, 'the drawing does not carry seven panels and the map band');

  // The strip: the same elements, with the panel 30 pixels taller, plus the send control's own three.
  const baseStrip = baseGroups.get('strip').split('\n');
  const nowStrip = nowGroups.get('strip').split('\n');
  const added = nowStrip.filter((line) => !baseStrip.includes(line));
  const removed = baseStrip.filter((line) => !nowStrip.includes(line));
  assert.equal(removed.length, 1, `the strip lost ${removed.length} elements: ${JSON.stringify(removed)}`);
  assert.ok(removed[0].includes('data-panel="strip"'), 'the strip lost something other than its own panel rectangle');
  assert.equal(attributeOf(removed[0], 'height'), '30.00', 'the strip it lost was not the base commit\'s 30-pixel panel');
  assert.equal(added.length, 4, `the strip gained ${added.length} lines, not the panel plus the send control's three: ${JSON.stringify(added)}`);
  const taller = added.filter((line) => line.includes('data-panel="strip"'));
  assert.equal(taller.length, 1, 'the strip did not gain exactly one panel rectangle');
  assert.equal(attributeOf(taller[0], 'height'), '60.00', 'the strip is not 30 pixels taller');
  const send = added.filter((line) => line !== taller[0]);
  assert.equal(send.length, 3, `the send control draws ${send.length} elements, not three`);
  assert.ok(send.some((line) => line.includes('data-glyph="send"')), 'the send control draws no glyph of its own');
  assert.ok(send.some((line) => line.includes('data-control="send"')), 'the send control draws no label of its own');
  assert.ok(send.some((line) => line.startsWith('<rect')), 'the send control draws no box of its own');

  // The rail: the same elements and the same words, starting 30 lower and 30 shorter.
  const baseRail = baseGroups.get('rail');
  const nowRail = nowGroups.get('rail');
  assert.deepEqual(textsOf(nowRail), textsOf(baseRail), 'the rail draws different words');
  assert.equal(nowRail.split('\n').length, baseRail.split('\n').length, 'the rail gained or lost an element');
  const baseRailPanel = baseRail.split('\n')[0];
  const nowRailPanel = nowRail.split('\n')[0];
  assert.equal(Number(attributeOf(nowRailPanel, 'y')), Number(attributeOf(baseRailPanel, 'y')) + 30, 'the rail did not move down by the strip\'s new row');
  assert.equal(Number(attributeOf(nowRailPanel, 'height')), Number(attributeOf(baseRailPanel, 'height')) - 30, 'the rail did not give up exactly the strip\'s new row');

  // The leaderboard: the same elements and the same words, 30 lower, the same height.
  const baseBoard = baseGroups.get('leaderboard');
  const nowBoard = nowGroups.get('leaderboard');
  assert.deepEqual(textsOf(nowBoard), textsOf(baseBoard), 'the leaderboard draws different words');
  assert.equal(nowBoard.split('\n').length, baseBoard.split('\n').length, 'the leaderboard gained or lost an element');
  const baseBoardPanel = baseBoard.split('\n')[0];
  const nowBoardPanel = nowBoard.split('\n')[0];
  assert.equal(Number(attributeOf(nowBoardPanel, 'y')), Number(attributeOf(baseBoardPanel, 'y')) + 30, 'the leaderboard did not move down by the strip\'s new row');
  assert.equal(attributeOf(nowBoardPanel, 'height'), attributeOf(baseBoardPanel, 'height'), 'the leaderboard changed height, which A3 does not permit');

  // The map frame is untouched: at 844x390 it is the fitted map rectangle, and it did not move.
  assert.equal(groupsOf(now).get('mapArea'), groupsOf(base).get('mapArea'), 'the map frame moved');
});

test('A3: the hit rectangles gain the send control and the rail\'s own follow its shorter panel', () => {
  const baseSvg = demoScreen({ state: demoState(), viewport: VIEWPORT, strip: STRIP.base }).svg;
  const nowSvg = demoScreen({ state: demoState(), viewport: VIEWPORT }).svg;
  const base = hitsOf(baseSvg);
  const now = hitsOf(nowSvg);
  const added = [...now.keys()].filter((id) => !base.has(id));
  assert.deepEqual(added, ['action-send'], `the drawing gained hits it should not have: ${JSON.stringify(added)}`);
  assert.equal(now.size, base.size + 1);

  const railPanel = nowSvg.match(/<rect [^>]*data-panel="rail"\/>/)[0];
  for (const [id, line] of base) {
    const mine = now.get(id);
    if (id.startsWith('rail-')) {
      // The rail's buttons are laid out inside the rail, so they follow its new height rather than shifting by a row:
      // same width, same column, and every one of them still inside the rail's own rectangle.
      assert.equal(attributeOf(mine, 'x'), attributeOf(line, 'x'), `${id} moved sideways`);
      assert.equal(attributeOf(mine, 'width'), attributeOf(line, 'width'), `${id} changed width`);
      const top = Number(attributeOf(mine, 'y'));
      const bottom = top + Number(attributeOf(mine, 'height'));
      assert.ok(top >= Number(attributeOf(railPanel, 'y')) && bottom <= Number(attributeOf(railPanel, 'y')) + Number(attributeOf(railPanel, 'height')),
        `${id} left the rail`);
    } else {
      // Everything not in the rail is in a panel that did not move, so its rectangle is the base commit's, byte for byte.
      assert.equal(mine, line, `${id} moved, and the panel it is in did not`);
    }
  }
  // The send control's own hit is the box the control is drawn in, and it is inside the strip.
  const stripPanel = nowSvg.match(/<rect [^>]*data-panel="strip"\/>/)[0];
  const send = now.get('action-send');
  const bottom = Number(attributeOf(send, 'y')) + Number(attributeOf(send, 'height'));
  assert.ok(bottom <= Number(attributeOf(stripPanel, 'height')), 'the send control\'s hit rectangle leaves the strip');
});
