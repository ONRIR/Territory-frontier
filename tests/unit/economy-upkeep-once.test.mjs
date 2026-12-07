/**
 * T-015's A1, A2 and A3: one step charges upkeep once.
 *
 * The invariant is stated against the step's own reported income, not against a recomputed formula (D-002):
 * a test that recomputed `gross - upkeep` would be a second implementation of the rule and would pass while the
 * engine and the test shared the same mistake, which is exactly how the double charge survived T-009's gate -
 * the economy tests asserted the report and nothing compared it with the ledger.
 *
 * The mutation that must fail this file, and does: restore `ledger.debit(playerId, full.upkeep.gold)` in
 * `stepEconomy`. It fails all three tests - A1 and A2 with "the ledger moved 24 while the step reported 47", A3
 * with "the ledger moved -287 while the step reported -64". (An earlier version of this comment also named "a
 * clamp that floors the balance at zero"; that one does not bite, because the A3 state can always pay its
 * negative net, so the refusal path is never reached. O-6.)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { demoState } from '../../src/ui/screen.mjs';
import { step } from '../../src/core/simulation.mjs';
import { nationUpkeep, nationYield } from '../../src/core/economy.mjs';

const PLAYER = 'p1';

const settlement = (outcomes) => outcomes.find((outcome) => outcome.type === 'end-step' && outcome.playerId === PLAYER);

test('A1: one end-step moves the ledger by exactly the net the step reports', () => {
  const state = demoState();
  const before = state.ledger.balanceOf(PLAYER);
  const { state: after, outcomes } = step({ state, commands: [{ type: 'end-step', playerId: PLAYER }] });
  const outcome = settlement(outcomes);
  assert.ok(outcome && outcome.ok, 'the step reported no settlement');
  assert.notEqual(outcome.income.gold, 0, 'the step moved no gold, so this test proves nothing');
  assert.equal(after.ledger.balanceOf(PLAYER) - before, outcome.income.gold,
    `the ledger moved ${after.ledger.balanceOf(PLAYER) - before} while the step reported ${outcome.income.gold}`);
});

test('A2: the invariant holds at every step of a multi-step run', () => {
  const state = demoState();
  const movements = [];
  for (let index = 0; index < 12; index += 1) {
    const before = state.ledger.balanceOf(PLAYER);
    const { state: after, outcomes } = step({ state, commands: [{ type: 'end-step', playerId: PLAYER }] });
    const outcome = settlement(outcomes);
    assert.ok(outcome && outcome.ok, `step ${index + 1} reported no settlement`);
    assert.equal(after.ledger.balanceOf(PLAYER) - before, outcome.income.gold,
      `step ${index + 1}: the ledger moved ${after.ledger.balanceOf(PLAYER) - before} while the step reported ${outcome.income.gold}`);
    movements.push(outcome.income.gold);
  }
  assert.equal(movements.length, 12, 'the run did not take twelve steps');
  assert.ok(movements.every((amount) => Number.isInteger(amount)), 'a step reported a non-integer income');
});

test('A3: a step whose upkeep exceeds its income moves the ledger by the negative net it reports', () => {
  const state = demoState();
  // Build until the nation's upkeep exceeds its yield, through the engine's own build command. The state is
  // asserted to be the one this test meant before anything is measured, so a state that drifted cannot make the
  // test pass by measuring a step that never had a negative net.
  // The lowest tax level the economy offers, so the nation's yield is as small as the rules allow while its
  // upkeep stays what its buildings cost. Both are the engine's own settings, not a hand-built state.
  assert.ok(state.taxLevels && PLAYER in state.taxLevels, 'the demo state has no tax level for the player');
  state.taxLevels[PLAYER] = 'low';
  const owned = state.ownership.ownedTiles(PLAYER).map((tile) => ({ q: tile.q, r: tile.r }));
  let built = 0;
  for (const tile of owned) {
    const upkeep = nationUpkeep({ map: state.map, ownership: state.ownership, playerId: PLAYER, buildings: state.buildings, units: state.units ?? [] });
    const yield_ = nationYield({ map: state.map, ownership: state.ownership, playerId: PLAYER, taxLevel: state.taxLevels?.[PLAYER] ?? 'medium', buildings: state.buildings });
    if (upkeep.ok && yield_.ok && upkeep.upkeep.gold > yield_.yield.gold) break;
    const result = step({ state, commands: [{ type: 'build', playerId: PLAYER, tile, building: 'city', level: 1 }] });
    if (result.outcomes.some((outcome) => outcome.ok)) built += 1;
  }

  // A garrison the nation cannot earn its way out of: the army's upkeep is the same bill the buildings pay
  // (`nationUpkeep` adds `armyUpkeep`, which sums `count * UNIT_TYPES[type].upkeep`), so a record of tanks is the
  // cheapest honest way to put upkeep above yield on a board whose buildings pay for themselves.
  state.units.push({ playerId: PLAYER, type: 'tanks', count: 60 });

  const upkeep = nationUpkeep({ map: state.map, ownership: state.ownership, playerId: PLAYER, buildings: state.buildings, units: state.units ?? [] });
  const yield_ = nationYield({ map: state.map, ownership: state.ownership, playerId: PLAYER, taxLevel: state.taxLevels?.[PLAYER] ?? 'medium', buildings: state.buildings });
  assert.ok(built > 0, 'the test built nothing, so it cannot have reached the state it needs');
  assert.ok(upkeep.ok && yield_.ok, 'the economy refused to report upkeep or yield');
  assert.ok(upkeep.upkeep.gold > yield_.yield.gold,
    `the state was not the one this test needs: upkeep ${upkeep.upkeep.gold} is not above yield ${yield_.yield.gold} after ${built} builds`);
  const balance = state.ledger.balanceOf(PLAYER);
  assert.ok(balance >= upkeep.upkeep.gold, `the nation cannot pay its upkeep (${balance} < ${upkeep.upkeep.gold}), so the step would take the refused branch instead`);

  const before = state.ledger.balanceOf(PLAYER);
  const { state: after, outcomes } = step({ state, commands: [{ type: 'end-step', playerId: PLAYER }] });
  const outcome = settlement(outcomes);
  assert.ok(outcome && outcome.ok, 'the step reported no settlement');
  assert.ok(outcome.income.gold < 0, `the step reported a net of ${outcome.income.gold}, which is not negative`);
  assert.equal(after.ledger.balanceOf(PLAYER) - before, outcome.income.gold,
    `the ledger moved ${after.ledger.balanceOf(PLAYER) - before} while the step reported ${outcome.income.gold}`);
  assert.ok(after.ledger.balanceOf(PLAYER) >= 0, 'the ledger went negative');
});
