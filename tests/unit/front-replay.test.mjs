/**
 * T-031 - A1 and D-001: the front is derived from (seed, log, tick). A replay from the seed and the text of the log reproduces
 * it at every tick - the target, the ratio, the budget carried, the tiles taken and the queue's contents in pop order.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { createState, step } from '../../src/core/simulation.mjs';
import { serializeLog, parseLog } from '../../src/core/commandlog.mjs';
import { tileIndexOf } from '../../src/core/front.mjs';
import { key, neighbors } from '../../src/core/hex.mjs';
import { serializeState } from '../../src/core/serialize.mjs';

const SETUP = { width: 24, height: 18, seed: 7, players: ['p1'], budget: 5000 };

function view(state) {
  const front = state.front.p1;
  const { list } = tileIndexOf(state.map);
  return {
    tick: state.tick,
    owned: state.ownership.ownedTiles('p1').map((tile) => key(tile.q, tile.r)).sort(),
    target: front ? front.target : 'no front',
    ratio: front ? front.ratio : null,
    credit: front ? front.credit : null,
    captured: front ? front.captured : null,
    queue: front ? front.heap.drainCopy().map((index) => key(list[index].q, list[index].r)) : [],
  };
}

function borderLand(state) {
  const own = state.ownership.ownedTiles('p1');
  return own.flatMap((tile) => neighbors(tile.q, tile.r)).filter((n) => {
    const land = state.map.tiles.get(key(n.q, n.r));
    return land && land.terrain !== 'water' && state.ownership.ownerOf(n) === null;
  });
}

test('A1: a replay from the seed and the log text reproduces the front at every tick, the queue included', () => {
  const live = createState(SETUP);
  const log = [];
  const views = [];
  for (let tick = 1; tick <= 40; tick += 1) {
    const commands = [];
    if (tick === 1) {
      const aim = borderLand(live)[0];
      commands.push({ type: 'attack', playerId: 'p1', target: aim, ratio: 50 });
    }
    if (tick === 5) {
      // The gold road beside the front (D-006): the tile it buys is the replay's to reproduce too.
      const buy = borderLand(live)[0];
      commands.push({ type: 'expand', playerId: 'p1', tile: buy });
    }
    if (tick === 9) {
      const far = [...borderLand(live)].pop();
      commands.push({ type: 'attack', playerId: 'p1', target: far, ratio: 100 });
    }
    log.push({ tick, commands });
    step({ state: live, commands });
    views.push(view(live));
  }
  assert.ok(views[39].owned.length > views[0].owned.length, 'the front took ground');
  assert.ok(views.some((v, i) => i > 0 && v.queue.length > 0), 'and the queue held entries to compare');

  const text = serializeLog(log);
  assert.ok(text.includes('attack p1'), 'the order is in the log text');
  const replayed = createState(SETUP);
  const entries = parseLog(text);
  entries.forEach((entry, index) => {
    step({ state: replayed, commands: entry.commands });
    assert.deepEqual(view(replayed), views[index], `tick ${entry.tick}: the replay's front differs from the live one`);
  });
});

test('D-001: the byte form is the one it was - the front is in it nowhere', () => {
  const state = createState(SETUP);
  const before = serializeState(state);
  step({ state, commands: [{ type: 'attack', playerId: 'p1', target: borderLand(state)[0], ratio: 100 }] });
  const text = serializeState(state);
  assert.ok(!/front|queue|attack|credit/i.test(text), 'nothing of the working set is written');
  assert.equal(typeof before, typeof text);
});
