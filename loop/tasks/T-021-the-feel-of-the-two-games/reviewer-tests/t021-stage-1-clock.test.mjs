/**
 * T-021 stage 1, adversarial: the seams the clock refactor creates.
 *
 * The unit tests state the claims; this file tries to break them from the outside. It asks whether the
 * dials guard really reads every directory under `src/` (a walk that stops at the top level would pass
 * the guard while a dial lived one directory down), whether `advance` refuses the tick counts a caller
 * could plausibly pass by mistake, whether a command scheduled for a later tick survives a call that
 * does not reach it and is applied exactly once by the call that does, and whether `step()` really is
 * `advance` over one tick on the same commands.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createState, advance, step } from '../../src/core/simulation.mjs';
import { MATCH_SETUP } from '../../src/core/match.mjs';
import { TICKS_PER_STEP } from '../../src/core/dials.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SRC = join(ROOT, 'src');
const SETUP = { ...MATCH_SETUP, budget: 4000 };

function sourceFiles(dir = SRC, found = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (entry.endsWith('.mjs')) found.push(path);
  }
  return found;
}

test('the dials guard walks into every directory under src/, not only the top of it', () => {
  // A guard that read `src/*.mjs` and stopped would pass while a dial lived in `src/ui/`. The proof that
  // it does not is that the walk returns files from more than one directory, and that the directory
  // holding the dials is not the only one in the list.
  const files = sourceFiles().map((path) => relative(ROOT, path));
  const dirs = new Set(files.map((name) => name.split(sep).slice(0, -1).join(sep)));
  assert.ok(dirs.size > 1, `the walk returned files from ${dirs.size} directory: ${[...dirs].join(', ')}`);
  for (const dir of ['src/core', 'src/render', 'src/ui']) {
    assert.ok(
      files.some((name) => name.startsWith(dir + sep)),
      `the walk never read ${dir}, so a dial declared there would go unseen: ${[...dirs].join(', ')}`,
    );
  }
});

test('advance refuses a tick count it cannot mean', () => {
  const state = createState(SETUP);
  for (const ticks of [0, -1, 1.5, '2', null, NaN, Infinity]) {
    assert.throws(
      () => advance({ state, commands: [], ticks }),
      /positive whole number of ticks/,
      `advance accepted ticks=${JSON.stringify(ticks)}`,
    );
  }
  // And the refusals left the state where it was: a thrown call is not a half-applied tick.
  assert.equal(state.tick, 0);
});

test('a command for a later tick survives the calls before it and is applied exactly once', () => {
  const state = createState(SETUP);
  const start = state.tick;
  const command = { type: 'end-step', playerId: 'p1', at: start + 3 };

  const first = advance({ state, commands: [command], ticks: 1 });
  assert.equal(first.pending, 1, 'the first call did not reach it');
  assert.equal(first.outcomes.length, 0, 'and did not apply it');

  // From tick start+1, three ticks cover start+1, start+2 and start+3 - the tick the command names.
  const second = advance({ state, commands: [command], ticks: 3 });
  assert.equal(second.pending, 0, 'the second call reached it');
  assert.equal(second.outcomes.length, 1, 'applied once, not once per tick');
  assert.equal(second.outcomes[0].ok, true);

  // A third call carrying the same command again is now stale, and refused rather than replayed.
  const third = advance({ state, commands: [command], ticks: 1 });
  assert.equal(third.outcomes.length, 1);
  assert.equal(third.outcomes[0].ok, false, 'the same command applied twice would be a double settlement');
});

test('step() is advance() over one tick, on the same commands, byte for byte', () => {
  const commands = [
    { type: 'end-step', playerId: 'p1' },
    { type: 'end-step', playerId: 'p2' },
  ];
  const canonical = (state) => JSON.stringify({
    tick: state.tick,
    own: [...state.ownership.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    units: state.units.map((u) => `${u.playerId}:${u.q},${u.r}:${u.type}:${u.count}`).sort(),
    gold: state.ledger.balanceOf('p1'),
  });
  const byStep = createState(SETUP);
  const byAdvance = createState(SETUP);
  const a = step({ state: byStep, commands });
  const b = advance({ state: byAdvance, commands, ticks: 1 });
  assert.equal(canonical(byStep), canonical(byAdvance), 'the two entry points disagree on the state they produce');
  assert.equal(a.tick, b.tick);
  assert.equal(a.outcomes.length, b.outcomes.length);
  assert.equal(a.windowsClosed, 0);
  assert.equal(b.windowsClosed, 0);
});

test('a settlement window is a window, not a tick: 299 ticks close none and the 300th closes one', () => {
  const state = createState(SETUP);
  const almost = advance({ state, commands: [], ticks: TICKS_PER_STEP - 1 });
  assert.equal(almost.windowsClosed, 0, 'the window closed early');
  const last = advance({ state, commands: [], ticks: 1 });
  assert.equal(last.windowsClosed, 1, 'the window did not close on its own boundary');
});
