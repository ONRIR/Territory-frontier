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
 * The second is taken by drawing the base commit's geometry from the current code (`layoutHud({ strip: STRIP.base, resources: SIX_CHIP_ROWS })`,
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
import { CARD_ARMY_ROW, STRIP, layoutHud } from '../../src/ui/layout.mjs';
import { buildSnapshot } from '../../src/ui/snapshot.mjs';
import { formatValue } from '../../src/ui/format.mjs';
import { drawHud } from '../../src/ui/draw.mjs';
import { mountScreen } from '../../src/ui/viewport.mjs';
import { createWindowStub } from './helpers/dom.mjs';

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


/**
 * T-025 (A-102 point 2): the six rows T-017b's golden was drawn with, so the base-geometry drawing is taken through the
 * same layout path as the shipped bar instead of a second copy of the geometry inside the test. The values are the ones
 * that golden holds, read back out of it: population 222 and +11, money 3.6K and +47, and so on.
 */
const SIX_CHIP_ROWS = Object.freeze([
  Object.freeze({ id: 'population', label: 'POPULATION', glyph: 'ring', value: 222, delta: 11 }),
  Object.freeze({ id: 'money', label: 'MONEY', glyph: 'coin', value: 3600, delta: 47 }),
  Object.freeze({ id: 'power', label: 'POWER', glyph: 'bolt', value: 26, delta: 7 }),
  Object.freeze({ id: 'tanks', label: 'TANKS', glyph: 'hull', value: 0, delta: 0 }),
  Object.freeze({ id: 'ships', label: 'SHIPS', glyph: 'sail', value: 5, delta: 5 }),
  Object.freeze({ id: 'planes', label: 'PLANES', glyph: 'wing', value: 31, delta: 3 }),
]);

test('A3: with the five fields back at their base values the current code draws the base commit\'s golden, byte for byte', () => {
  const base = demoScreen({ state: demoState(), viewport: VIEWPORT, strip: STRIP.base, resources: SIX_CHIP_ROWS }).svg;
  assert.equal(base.length, GOLDEN.length, `the base-geometry drawing is ${base.length} bytes, the golden is ${GOLDEN.length}`);
  assert.equal(base, GOLDEN, 'the drawing at base geometry is not the base commit\'s drawing, so something outside the strip moved');
});

test('A3: the shipped drawing differs from the base drawing only in the strip, the rail, the leaderboard and the card\'s army row', () => {
  const base = demoScreen({ state: demoState(), viewport: VIEWPORT, strip: STRIP.base, resources: SIX_CHIP_ROWS }).svg;
  const now = demoScreen({ state: demoState(), viewport: VIEWPORT }).svg;
  assert.notEqual(now, base, 'the taller strip and the send control changed nothing, so this test proves nothing');

  const baseGroups = groupsOf(base);
  const nowGroups = groupsOf(now);
  assert.deepEqual([...nowGroups.keys()], [...baseGroups.keys()], 'the drawing gained or lost a panel');

  // Everything A3 does not name is byte-identical: the action bar, the minimap, the toast and the map.
  for (const name of ['actionBar', 'minimap', 'toast']) {
    assert.equal(nowGroups.get(name), baseGroups.get(name), `the ${name} panel moved or changed`);
  }

  // T-025 A8 (Main's 05:10 ruling on 2026-12-08, Option 1a): the card gains exactly one 14-pixel row for the army's own
  // gold and the count per unit type, growing upward from the bottom edge, and the rail below it pays the row. The card's
  // buttons therefore move down by exactly that row, which is why this is asserted by number and by text rather than
  // byte for byte: the panel's own two numbers, and the two strings the row adds and nothing else.
  const baseCard = baseGroups.get('card').split('\n');
  const nowCard = nowGroups.get('card').split('\n');
  assert.equal(Number(attributeOf(nowCard[0], 'height')), Number(attributeOf(baseCard[0], 'height')) + CARD_ARMY_ROW,
    'the card did not grow by exactly the army row');
  assert.equal(Number(attributeOf(nowCard[0], 'y')), Number(attributeOf(baseCard[0], 'y')) - CARD_ARMY_ROW,
    'the card did not grow upward from the bottom edge');
  const demoSnapshot = buildSnapshot({ state: demoState() });
  const addedTexts = textsOf(nowGroups.get('card')).filter((content) => !textsOf(baseGroups.get('card')).includes(content));
  assert.deepEqual(addedTexts, ['ARMY COST'],
    `the card gained ${JSON.stringify(addedTexts)}, not just the army row's label`);
  const armyCost = nowCard.filter((line) => line.includes('data-value-for="armyCost"'));
  assert.equal(armyCost.length, 1, `the card draws ${armyCost.length} army-cost values, not one`);
  assert.ok(armyCost[0].includes(`>${formatValue(demoSnapshot.selected.armyUpkeep)}<`),
    'the card\'s army cost is not the army\'s own gold');
  assert.ok(!nowCard.some((line) => line.includes('data-army-type=')),
    'the demo state has no units, so the card drew a per-type count that is not there');
  assert.equal(groupsOf(now).size, 8, 'the drawing does not carry seven panels and the map band');

  // The strip: the panel is 30 pixels taller and the send control adds exactly its own three elements.
  //
  // T-025 (A-102 point 1): the removed/added counts and the four added objects that used to be read off here are moved
  // to the new golden the reviewer draws for the bar's new content, because the six-chip bar this test draws at base
  // geometry and the engine's nine rows the page ships can no longer be counted against each other - every chip in the
  // strip differs, which is a content change and not a diff A3 names. What is still checked here is the geometry and the
  // send control those numbers were standing in for, and both are checked without counting chip elements.
  const snapshot = buildSnapshot({ state: demoState() });
  const hud = layoutHud({ viewport: VIEWPORT, resources: snapshot.resources });
  const baseStrip = baseGroups.get('strip').split('\n');
  const nowStrip = nowGroups.get('strip').split('\n');
  const basePanel = baseStrip.filter((line) => line.includes('data-panel="strip"'));
  const nowPanel = nowStrip.filter((line) => line.includes('data-panel="strip"'));
  assert.equal(basePanel.length, 1, `the base strip draws ${basePanel.length} panel rectangles, not one`);
  assert.equal(nowPanel.length, 1, `the shipped strip draws ${nowPanel.length} panel rectangles, not one`);
  assert.equal(attributeOf(basePanel[0], 'height'), '30.00', 'the base strip is not the base commit\'s 30-pixel panel');
  // The shipped strip's own height is T-025's number (the taller strip that carries the bar's second chip row), so it is
  // read from the layout the drawing was given instead of being restated here: the drawing must follow its layout, and
  // the height itself is the new golden's business (A-102 point 1).
  assert.equal(attributeOf(nowPanel[0], 'height'), hud.strip.h.toFixed(2),
    `the shipped strip draws ${attributeOf(nowPanel[0], 'height')} tall, its layout says ${hud.strip.h.toFixed(2)}`);

  // The send control, read off against the same shipped strip with the control taken out of its layout: the difference
  // is exactly the control's own three elements and nothing else, whatever the bar's rows are.
  assert.ok(hud.strip.send, 'the shipped strip has no send control to measure');
  const withSend = groupsOf(drawHud({ hud, snapshot })).get('strip').split('\n');
  const withoutSend = groupsOf(drawHud({ hud: { ...hud, strip: { ...hud.strip, send: null } }, snapshot })).get('strip').split('\n');
  const send = withSend.filter((line) => !withoutSend.includes(line));
  assert.equal(send.length, 3, `the send control draws ${send.length} elements, not three: ${JSON.stringify(send)}`);
  assert.ok(send.some((line) => line.includes('data-glyph="send"')), 'the send control draws no glyph of its own');
  assert.ok(send.some((line) => line.includes('data-control="send"')), 'the send control draws no label of its own');
  assert.ok(send.some((line) => line.startsWith('<rect')), 'the send control draws no box of its own');
  assert.ok(!baseStrip.some((line) => line.includes('data-glyph="send"')), 'the base strip already drew a send control');

  // The rail: the same elements and the same words, starting lower and shorter by exactly the strip's own growth.
  const stripDelta = hud.strip.h - 30;
  const baseRail = baseGroups.get('rail');
  const nowRail = nowGroups.get('rail');
  assert.deepEqual(textsOf(nowRail), textsOf(baseRail), 'the rail draws different words');
  assert.equal(nowRail.split('\n').length, baseRail.split('\n').length, 'the rail gained or lost an element');
  const baseRailPanel = baseRail.split('\n')[0];
  const nowRailPanel = nowRail.split('\n')[0];
  assert.equal(Number(attributeOf(nowRailPanel, 'y')), Number(attributeOf(baseRailPanel, 'y')) + stripDelta, 'the rail did not move down by the strip\'s new rows');
  // T-025 A8: the rail hangs from the strip and ends at the card's top edge, so it gives up the strip's growth and the
  // card's army row - and nothing else.
  assert.equal(Number(attributeOf(nowRailPanel, 'height')), Number(attributeOf(baseRailPanel, 'height')) - stripDelta - CARD_ARMY_ROW,
    'the rail did not give up exactly the strip\'s new rows and the card\'s army row');

  // The leaderboard: the same elements and the same words, lower by the same amount, the same height.
  const baseBoard = baseGroups.get('leaderboard');
  const nowBoard = nowGroups.get('leaderboard');
  assert.deepEqual(textsOf(nowBoard), textsOf(baseBoard), 'the leaderboard draws different words');
  assert.equal(nowBoard.split('\n').length, baseBoard.split('\n').length, 'the leaderboard gained or lost an element');
  const baseBoardPanel = baseBoard.split('\n')[0];
  const nowBoardPanel = nowBoard.split('\n')[0];
  assert.equal(Number(attributeOf(nowBoardPanel, 'y')), Number(attributeOf(baseBoardPanel, 'y')) + stripDelta, 'the leaderboard did not move down by the strip\'s new rows');
  assert.equal(attributeOf(nowBoardPanel, 'height'), attributeOf(baseBoardPanel, 'height'), 'the leaderboard changed height, which A3 does not permit');

  // The map frame is untouched: at 844x390 it is the fitted map rectangle, and it did not move.
  assert.equal(groupsOf(now).get('mapArea'), groupsOf(base).get('mapArea'), 'the map frame moved');
});

test('A3: the hit rectangles gain the send control and the rail\'s own follow its shorter panel', () => {
  const baseSvg = demoScreen({ state: demoState(), viewport: VIEWPORT, strip: STRIP.base, resources: SIX_CHIP_ROWS }).svg;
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
