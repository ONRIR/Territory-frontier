/**
 * T-021 stage 1 - the dials live in one module and nowhere else (D-006, D-010, D-012).
 *
 * The rule this file holds is the owner's first point: the numbers he asked to be able to change are
 * constants in one place. So it reads every file under `src/` and fails if any of the dial names is
 * declared anywhere but `src/core/dials.mjs` - the difference between a convention and a property -
 * and then checks the arithmetic his points imply, so that a dial moved without its consequence being
 * thought about is a red gate rather than a quiet change.
 *
 * The density in these assertions is his 72x54 (D-010), written here as the numbers he named. It is
 * not read from `MAP_WIDTH`: stage 1 lands with the dials at 24x18 and the switch to his density is
 * stage 4's commit (D-012), and a test that followed the dial would re-baseline itself with it.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as dials from '../../src/core/dials.mjs';
import { MATCH_SETUP } from '../../src/core/match.mjs';

/** The sixteen names (T-031 adds the front's five), listed here so that a name added to the module without a line here is visible. */
const DIAL_NAMES = [
  'MAP_WIDTH',
  'MAP_HEIGHT',
  'TICKS_PER_SECOND',
  'TICKS_PER_STEP',
  'MARCH_TICKS_PER_HEX',
  'TILE_SECONDS_PER_MAN',
  'GARRISON_CAP_PER_TILE',
  'GARRISON_CAP_STACK_PER_TILE',
  'GARRISON_CAP_MODE',
  'GARRISON_CAP_TOTAL_PER_TILE',
  'AI_DECISION_SECONDS',
  'FRONT_HEXES_PER_GAME_SECOND',
  'FRONT_HEX_COST',
  'FRONT_LOSS_SHARE',
  'NEIGHBOUR_WEIGHT',
  'FRONT_TERRAIN_COST',
];

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SRC = join(ROOT, 'src');

/** Every `.mjs` file under `src/`, as absolute paths. */
function sourceFiles(dir = SRC, found = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (entry.endsWith('.mjs')) found.push(path);
  }
  return found;
}

test('the module exports the sixteen dials and every one of them is a constant', () => {
  assert.deepEqual(Object.keys(dials).sort(), [...DIAL_NAMES].sort());
  for (const name of DIAL_NAMES) {
    const value = dials[name];
    // FRONT_TERRAIN_COST is one frozen table of numbers (T-031), the only dial that is not a single value.
    const table = name === 'FRONT_TERRAIN_COST' && Object.isFrozen(value) && Object.values(value).every((v) => typeof v === 'number');
    assert.ok(
      typeof value === 'number' || typeof value === 'string' || table,
      `${name} is a constant, got ${typeof value}`,
    );
  }
});

test('no dial is declared anywhere under src/ but dials.mjs', () => {
  const offenders = [];
  for (const path of sourceFiles()) {
    const name = relative(ROOT, path);
    if (name === join('src', 'core', 'dials.mjs')) continue;
    const text = readFileSync(path, 'utf8');
    for (const dial of DIAL_NAMES) {
      const declared = new RegExp(`\\b(?:const|let|var)\\s+${dial}\\b`);
      if (declared.test(text)) offenders.push(`${name} declares ${dial}`);
    }
  }
  assert.deepEqual(offenders, [], `a dial belongs in src/core/dials.mjs and nowhere else: ${offenders.join('; ')}`);
});

test('the harness reads the density from the dials rather than naming it', () => {
  assert.equal(MATCH_SETUP.width, dials.MAP_WIDTH);
  assert.equal(MATCH_SETUP.height, dials.MAP_HEIGHT);
});

test("his pace dial crosses his density in about two minutes (his first point, D-007)", () => {
  // 72 hexes at 17 ticks a hex, ten ticks a second: 122.4 s.
  const crossingSeconds = (72 * dials.MARCH_TICKS_PER_HEX) / dials.TICKS_PER_SECOND;
  assert.ok(
    crossingSeconds > 110 && crossingSeconds < 130,
    `a 72-wide crossing is ${crossingSeconds} s, and his target is about two minutes`,
  );
});

test('the growth rate raises half a man a second at the measured 150 tiles (2.3)', () => {
  assert.equal(150 / dials.TILE_SECONDS_PER_MAN, 0.5);
});

test('the cap is his one man a tile, and the area alternative is behind its own dial (D-008)', () => {
  assert.equal(dials.GARRISON_CAP_PER_TILE, 1);
  assert.equal(dials.GARRISON_CAP_MODE, 'per-tile');
  assert.ok(
    ['per-tile', 'area'].includes(dials.GARRISON_CAP_MODE),
    'the mode is one of the two the plan compares',
  );
  assert.ok(
    dials.GARRISON_CAP_STACK_PER_TILE > dials.GARRISON_CAP_PER_TILE,
    'the area mode allows a stack the per-tile mode refuses, or the two modes are one rule under two names',
  );
});

test('the decision cadence is a whole number of seconds no faster than the measured worst decision', () => {
  assert.ok(Number.isInteger(dials.AI_DECISION_SECONDS), 'the cadence is a whole number of seconds');
  assert.ok(
    dials.AI_DECISION_SECONDS >= 3,
    `one decision is measured at 3.4 to 5.5 s once the AI's own orders have grown the nation, so a nation cannot decide every ${dials.AI_DECISION_SECONDS} s`,
  );
});

test('the clock the other dials are measured in is ten ticks a second and 300 to a step', () => {
  assert.equal(dials.TICKS_PER_SECOND, 10);
  assert.equal(dials.TICKS_PER_STEP / dials.TICKS_PER_SECOND, 30);
});
