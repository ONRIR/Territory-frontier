/**
 * T-017b, tests 1, 2, 3, 5 and 6: the page listens and plays.
 *
 * Every press in this file is a **dispatched `pointerdown`** on the element the page draws into, at a control's own
 * centre, through the same `mountScreen` the page calls. Nothing here calls a handler: if the listener is removed, or
 * the point is mapped wrong, or the hit test misses, these tests go red. The mutation is recorded in
 * `agents/muse/evidence/t017b-press-mutation.out.txt`.
 *
 * The commands are asserted through the engine, not through a hand-written string: the send control's line is built,
 * serialised by `commandLine`, parsed back by `parseCommandLine` and compared, and the state is read afterwards to see
 * what the engine actually did with it.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { mountScreen } from '../../src/ui/viewport.mjs';
import {
  DEMO, demoState, demoScreen, drawState, sendCommand,
} from '../../src/ui/screen.mjs';
import { widthOf } from '../../src/ui/text-width.mjs';
import { layoutHud } from '../../src/ui/layout.mjs';
import { hitTest } from '../../src/ui/input.mjs';
import { commandLine, parseCommandLine, validateCommand } from '../../src/core/commands.mjs';
import { countAt, UNIT_TYPE_NAMES } from '../../src/core/army.mjs';
import { createLedger } from '../../src/core/ledger.mjs';
import { tileAt } from '../../src/core/map.mjs';
import {
  centreOf, createWindowStub, panelLines, pressAt,
} from './helpers/dom.mjs';

const SIZES = Object.freeze([
  { width: 844, height: 390 },
  { width: 393, height: 852 },
  { width: 360, height: 800 },
]);

/** The page, mounted at a size, with a press that goes through the element's own listener. */
function mount({
  width = 844, height = 390, state = demoState(), selected = null,
} = {}) {
  const window = createWindowStub({ width, height });
  const screen = mountScreen({
    window, document: window.document, state, selected,
  });
  const press = (rect) => {
    const reached = window.element.dispatch('pointerdown', pressAt(centreOf(rect)));
    assert.equal(reached, 1, 'the press reached no listener');
  };
  const control = (id) => {
    const found = screen.controls.find((entry) => entry.id === id);
    assert.ok(found, `the drawing carries no ${id} control`);
    return found;
  };
  return {
    window, screen, press, control,
  };
}

test('A1: a press at the turn control\'s centre advances the turn, and the drawing says so', () => {
  const { window, screen, press, control } = mount();
  const before = screen.state.tick;
  press(control('turn-next').rect);
  assert.equal(screen.state.tick, before + 1, 'the press did not advance the turn by one');
  assert.match(window.element.innerHTML, new RegExp(`>TURN ${before + 1}<`), 'the redrawn strip does not read the new turn');
});

test('A2: a press on a build button lands that building on the selected tile', () => {
  const { screen, press, control } = mount();
  const build = control('build-city');
  const { tile } = build.command;
  assert.equal(screen.state.buildings.buildingAt(tile), null, 'the tile already carried a building, so the press proves nothing');
  press(build.rect);
  const landed = screen.state.buildings.buildingAt(tile);
  assert.ok(landed, 'the press landed no building');
  assert.equal(landed.type, 'city');
  assert.equal(landed.playerId, 'p1');
});

test('A2: a press on expand takes a tile that is not yet owned', () => {
  // The selected tile is an input: `selectedTile` falls back to the nation's first owned tile, which expand must
  // refuse, so the tile the expand control acts on is chosen here the way a selection will choose it in T-023.
  const state = demoState();
  const owned = new Set(state.ownership.ownedTiles('p1').map((tile) => `${tile.q},${tile.r}`));
  const neighbour = state.ownership.ownedTiles('p1')
    .flatMap((tile) => [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]].map(([dq, dr]) => ({ q: tile.q + dq, r: tile.r + dr })))
    .find((tile) => !owned.has(`${tile.q},${tile.r}`) && tileAt(state.map, tile.q, tile.r)
      && tileAt(state.map, tile.q, tile.r).terrain !== 'water');
  assert.ok(neighbour, 'the demo state has no free neighbour to expand into');
  const { screen, press, control } = mount({ state, selected: neighbour });
  const countBefore = state.ownership.countFor('p1');
  press(control('action-expand').rect);
  assert.equal(screen.state.ownership.countFor('p1'), countBefore + 1, 'the press did not take the tile');
  assert.equal(screen.state.ownership.ownerOf(neighbour), 'p1', 'the pressed tile is still unowned');
});

test('A2: a refused build changes nothing but the turn, and the refusal names what it wanted', () => {
  // A nation with no money at all: the same state, a ledger that holds nothing. The demo's ledger is rebuilt empty
  // rather than pretended empty, so the engine's own affordability check is the thing that refuses.
  // `step` advances the state it is given in place (T-014's O-12), so the probe below runs on a state of its own: the
  // same state built the same way, twice, rather than one state read before and after the engine touched it.
  const broke = () => {
    const state = demoState();
    state.ledger = createLedger({ p1: 0, p2: 0 });
    return state;
  };
  const { window, screen, press, control } = mount({ state: broke() });
  const build = control('build-city');
  const { tile } = build.command;
  const tickBefore = screen.state.tick;
  const buildingsBefore = screen.state.buildings.countFor('p1');
  // What the engine itself says this command does to this state, asked of the engine and not of a press: the drawn
  // refusal has to be that reason, so the assertion cannot pass on a string the page made up.
  const engine = demoScreen({ state: broke(), viewport: DEMO.viewport, commands: [build.command] });
  assert.equal(engine.refused.length, 1, 'the engine did not refuse the build at all, so the press proves nothing');
  const reason = engine.refused[0].reason;
  press(build.rect);
  assert.equal(screen.state.buildings.countFor('p1'), buildingsBefore, 'a refused build landed anyway');
  assert.equal(screen.state.buildings.buildingAt(tile), null);
  assert.equal(screen.state.tick, tickBefore + 1, 'the step did not advance the turn');
  // T-017b's O-10: the refusal is drawn. Read from the SVG the page was given, through the dispatched press only.
  const drawn = panelLines(window.element.innerHTML, 'toast');
  assert.match(drawn.join(' | '), /REFUSED/i, `the drawing does not say the press was refused: ${drawn.join(' | ')}`);
  assert.ok(drawn.includes(reason), `the drawing does not carry the engine's own reason (${reason}): ${drawn.join(' | ')}`);
});

test('A4: at each size a press at a control\'s centre hits that control and no other', () => {
  for (const size of SIZES) {
    const { screen } = mount(size);
    // Named rather than counted, because the count is size-dependent: at 360x800 the turn box is clamped to the room
    // the controls leave, so its chevrons are dropped rather than drawn over a control (T-003's rule). Five controls
    // press at every size - expand, send, and the three builds the engine knows - since T-017b round 5 made DEFENSE POST
    // and MISSILE SILO inert (O-11, Main's 04:06 ruling); their labels are still drawn, which
    // tests/unit/controls-validate.test.mjs asserts.
    for (const id of ['action-expand', 'action-send', 'build-city', 'build-factory', 'build-port']) {
      assert.ok(screen.controls.some((entry) => entry.id === id), `${size.width}x${size.height} has no ${id} control`);
    }
    for (const control of screen.controls) {
      const centre = centreOf(control.rect);
      const containing = screen.controls.filter((entry) => centre.x >= entry.rect.x && centre.x <= entry.rect.x + entry.rect.w
        && centre.y >= entry.rect.y && centre.y <= entry.rect.y + entry.rect.h);
      assert.equal(containing.length, 1, `${control.id} at ${size.width}x${size.height}: ${containing.length} controls contain its centre`);
      assert.equal(hitTest(screen.controls, centre).id, control.id, `${control.id} at ${size.width}x${size.height} was not the hit`);
    }
  }
});

test('A6: the send control is in the list, its command is one the engine accepts, and it sits inside the strip', () => {
  for (const size of SIZES) {
    const { screen, control } = mount(size);
    const send = control('action-send');
    const strip = layoutHud({ viewport: size }).panels.strip;
    assert.ok(send.rect.y >= strip.y && send.rect.y + send.rect.h <= strip.y + strip.h,
      `the send control leaves the strip at ${size.width}x${size.height}: ${JSON.stringify(send.rect)} in ${JSON.stringify(strip)}`);
    assert.ok(send.rect.x >= strip.x && send.rect.x + send.rect.w <= strip.x + strip.w,
      `the send control leaves the strip horizontally at ${size.width}x${size.height}`);
    assert.equal(validateCommand(send.command).ok, true, `the engine refuses the send control's command: ${JSON.stringify(send.command)}`);
    const line = commandLine(send.command);
    assert.deepEqual(parseCommandLine(line), send.command, `the send line does not survive the round trip: ${line}`);
  }
});

test('A6: one press on an empty tile sends the whole of nothing - infantry 1 - and the engine takes it', () => {
  const { screen, press, control } = mount();
  const send = control('action-send');
  const { tile } = send.command;
  const before = screen.state.units.filter((unit) => unit.playerId === 'p1' && unit.q === tile.q && unit.r === tile.r);
  assert.equal(before.length, 0, 'the demo state already had a force on the selected tile, so this press proves nothing');
  assert.equal(commandLine(sendCommand({ playerId: 'p1', tile, units: screen.state.units })), `recruit p1 ${tile.q},${tile.r} infantry 1`);
  press(send.rect);
  assert.equal(countAt(screen.state.units, 'p1', tile, 'infantry'), 1, 'the press sent no infantry');
});

test('A6: one press on a tile holding a force sends that type and its whole count', () => {
  // The selected tile, read from the expand control of a screen drawn from this state.
  const base = demoState();
  const probe = demoScreen({ state: base, viewport: DEMO.viewport });
  const { tile } = probe.controls.find((entry) => entry.id === 'action-expand').command;
  // The force is placed by the engine's own recruit through the same screen, so nothing here invents a stack.
  const seeded = demoScreen({
    state: base,
    viewport: DEMO.viewport,
    commands: [{
      type: 'recruit', playerId: 'p1', tile, unit: 'infantry', count: 2,
    }],
  });
  assert.equal(seeded.refused.length, 0, `the engine refused the seed recruit: ${JSON.stringify(seeded.refused)}`);
  assert.equal(countAt(seeded.state.units, 'p1', tile, 'infantry'), 2, 'the seed recruit put no force on the tile');

  const { screen, press, control } = mount({ state: seeded.state });
  const send = control('action-send');
  assert.deepEqual(send.command, {
    type: 'recruit', playerId: 'p1', tile: { q: tile.q, r: tile.r }, unit: 'infantry', count: 2,
  }, 'the send control did not carry the type with the most units and its whole count');
  assert.equal(commandLine(send.command), `recruit p1 ${tile.q},${tile.r} infantry 2`);
  assert.deepEqual(parseCommandLine(commandLine(send.command)), send.command, 'the send line does not survive the round trip');
  press(send.rect);
  assert.equal(countAt(screen.state.units, 'p1', tile, 'infantry'), 4, 'the press did not send the whole count');
});

test('A6: a send the rules refuse changes nothing but the turn, and the refusal names why', () => {
  // A force on the tile and a nation that cannot pay for another: the send is refused for gold, not for population.
  // Two units on the tile, then a ledger that holds nothing: the send is refused for gold, not for population. Built
  // twice from scratch, because the engine's probe below advances the state it is given in place (T-014's O-12).
  const seed = () => {
    const probe = demoScreen({ state: demoState(), viewport: DEMO.viewport });
    const { tile } = probe.controls.find((entry) => entry.id === 'action-expand').command;
    const seeded = demoScreen({
      state: demoState(),
      viewport: DEMO.viewport,
      commands: [{
        type: 'recruit', playerId: 'p1', tile, unit: 'infantry', count: 2,
      }],
    });
    assert.equal(seeded.refused.length, 0, `the engine refused the seed recruit: ${JSON.stringify(seeded.refused)}`);
    seeded.state.ledger = createLedger({ p1: 0, p2: 0 });
    return { state: seeded.state, tile };
  };
  const first = seed();
  const { tile } = first;
  const { window, screen, press, control } = mount({ state: first.state });
  const send = control('action-send');
  assert.equal(send.command.count, 2, 'the send control did not carry the whole count of the tile');
  const engine = demoScreen({ state: seed().state, viewport: DEMO.viewport, commands: [send.command] });
  assert.equal(engine.refused.length, 1, 'the engine did not refuse the send at all, so the press proves nothing');
  const reason = engine.refused[0].reason;
  const tickBefore = screen.state.tick;
  press(send.rect);
  assert.equal(countAt(screen.state.units, 'p1', tile, 'infantry'), 2, 'a refused send raised units anyway');
  assert.equal(screen.state.ledger.balanceOf('p1'), 0, 'a refused send spent gold anyway');
  assert.equal(screen.state.tick, tickBefore + 1, 'the step did not advance the turn');
  const drawn = panelLines(window.element.innerHTML, 'toast');
  assert.match(drawn.join(' | '), /REFUSED/i, `the drawing does not say the send was refused: ${drawn.join(' | ')}`);
  assert.ok(drawn.includes(reason), `the drawing does not carry the engine's own reason (${reason}): ${drawn.join(' | ')}`);
});

test('O-10: the refusal a press draws is transient - the next accepted press puts the turn back in the toast', () => {
  // The band is the page's only news surface, so a refusal must not stick to it: once the next press is accepted, the
  // toast reads the turn and the nation count again, exactly as it did before the refusal.
  const empty = demoState();
  empty.ledger = createLedger({ p1: 0, p2: 0 });
  const { window, screen, press, control } = mount({ state: empty });
  press(control('build-city').rect);
  assert.match(panelLines(window.element.innerHTML, 'toast').join(' | '), /REFUSED/i, 'the refusal was not drawn');
  press(control('turn-next').rect);
  const after = panelLines(window.element.innerHTML, 'toast');
  assert.ok(!after.join(' ').includes('REFUSED'), `the refusal outlived the next accepted press: ${after.join(' | ')}`);
  assert.match(after.join(' '), new RegExp(`TURN ${screen.state.tick}`), `the toast does not read the turn again: ${after.join(' | ')}`);
});

test('A6 and D-002: the type sent is the one with the most units there, and a tie is broken by UNIT_TYPE_NAMES', () => {
  // Two types on one tile, so the rule "the type with the most units" is actually exercised: with one type present any
  // rule that picks a type passes. Recon outnumbers infantry here, so recon is what a press sends.
  const base = demoState();
  const probe = demoScreen({ state: base, viewport: DEMO.viewport });
  const { tile } = probe.controls.find((entry) => entry.id === 'action-expand').command;
  const seed = (commands) => demoScreen({ state: demoState(), viewport: DEMO.viewport, commands });
  const outnumbered = seed([
    {
      type: 'recruit', playerId: 'p1', tile, unit: 'infantry', count: 1,
    },
    {
      type: 'recruit', playerId: 'p1', tile, unit: 'recon', count: 2,
    },
  ]);
  assert.equal(outnumbered.refused.length, 0, `the engine refused the seed: ${JSON.stringify(outnumbered.refused)}`);
  const { control } = mount({ state: outnumbered.state });
  assert.equal(control('action-send').command.unit, 'recon', 'the send control did not pick the type with the most units');
  assert.equal(control('action-send').command.count, 2);

  // A tie goes to the earlier name in `UNIT_TYPE_NAMES`, which is the engine's own order - infantry before recon.
  const tied = seed([
    {
      type: 'recruit', playerId: 'p1', tile, unit: 'infantry', count: 2,
    },
    {
      type: 'recruit', playerId: 'p1', tile, unit: 'recon', count: 2,
    },
  ]);
  assert.equal(tied.refused.length, 0, `the engine refused the tie seed: ${JSON.stringify(tied.refused)}`);
  const tieMount = mount({ state: tied.state });
  assert.equal(tieMount.control('action-send').command.unit, UNIT_TYPE_NAMES[0],
    'a tie was not broken by UNIT_TYPE_NAMES order');
  assert.equal(tieMount.control('action-send').command.count, 2);
});

test("O-10: the drawn refusal is cut to the toast box, and the engine's reason is not", () => {
  // The band at 360x800: panel 180 wide, 6px padding, so the detail box is 168 at size 8. The engine's widest
  // page-reachable refusal is 219.75 by the width model, so it has to be cut - and the string the engine returned has
  // to be untouched, because every core assertion and every future reader of `refused[0].reason` sees that one.
  const worst = 'p1 cannot pay 3 more gold, 2 more food, 1 more wood';
  const { svg } = drawState({
    state: demoState(), selected: null, viewport: { width: 360, height: 800 }, result: null,
    notice: { title: 'REFUSED', detail: worst },
  });
  const lines = panelLines(svg, 'toast');
  assert.ok(lines.includes('REFUSED'), `the toast does not say REFUSED: ${lines.join(' | ')}`);
  const drawn = lines.find((line) => line !== 'REFUSED');
  assert.ok(drawn.endsWith('...'), `the drawn refusal carries no ellipsis: ${drawn}`);
  assert.ok(widthOf(drawn) <= 168, `the drawn refusal is ${widthOf(drawn)} wide, past the 168-pixel box: ${drawn}`);
  assert.equal(worst, 'p1 cannot pay 3 more gold, 2 more food, 1 more wood', 'the drawing changed the engine string');

  // And a refusal that fits is drawn whole, with no ellipsis anywhere near it.
  const short = 'p1 has 0, cannot pay 30 for city';
  const fits = drawState({
    state: demoState(), selected: null, viewport: { width: 360, height: 800 }, result: null,
    notice: { title: 'REFUSED', detail: short },
  });
  assert.ok(panelLines(fits.svg, 'toast').includes(short), 'a refusal that fits was not drawn whole');
});
