/**
 * A-099: a live task whose turn belongs to another role must not block this one.
 *
 * The board below is 2026-12-08 exactly, and it is why this rule exists: T-017b sorted ahead of T-025, T-017b in REVIEW
 * (the reviewer's turn) and T-025 in PLAN (the architect's turn). Under the old rule - lowest-sorted live task, no task
 * argument on `turn` - the architect was refused with "Task T-017b-the-page-listens-and-plays is REVIEW; the turn
 * belongs to reviewer" and T-025 could not open, while T-017b could not leave REVIEW until T-025 landed the acceptance
 * box it carries.
 *
 * Run: `node --test loop/orchestrator-turn.test.mjs`. It is under `loop/` because A-099's limit was loop/ only; the
 * repository gate globs `tests/**`, so this file is run by hand until someone decides it should move into the gate.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { isLive, pickTaskForRole } from './lib/turn-order.mjs';

/** The orchestrator's own state owners, copied here so the test states the rule it is checking. */
const OWNERS = {
  PLAN: 'architect',
  IMPLEMENTING: 'architect',
  CHANGES_REQUESTED: 'architect',
  PLAN_REVIEW: 'reviewer',
  REVIEW: 'reviewer',
  DONE: null,
  ESCALATED: null,
};
const ownerOf = (state) => OWNERS[state] ?? null;

/** Tonight's board: the deadlocked one, in the order the ids sort. */
const deadlocked = () => ({
  'T-017b-the-page-listens-and-plays': { state: 'REVIEW' },
  'T-025-the-resource-bar': { state: 'PLAN' },
});

test('the deadlock: the architect is given the PLAN task, not the REVIEW task sorted ahead of it', () => {
  const picked = pickTaskForRole({ tasks: deadlocked(), role: 'architect', ownerOf });
  assert.equal(picked.id, 'T-025-the-resource-bar', `the architect was given ${picked.id}, which is the old deadlock`);
  assert.equal(ownerOf(deadlocked()[picked.id].state), 'architect', 'the architect was given a task it does not own');
});

test('the reviewer keeps its own task, so the fix is not a free-for-all', () => {
  const picked = pickTaskForRole({ tasks: deadlocked(), role: 'reviewer', ownerOf });
  assert.equal(picked.id, 'T-017b-the-page-listens-and-plays');
});

test('an explicit task is honoured only when that role owns its state', () => {
  const tasks = deadlocked();
  assert.equal(pickTaskForRole({
    tasks, role: 'architect', ownerOf, taskId: 'T-025-the-resource-bar',
  }).id, 'T-025-the-resource-bar');
  const wrong = pickTaskForRole({
    tasks, role: 'architect', ownerOf, taskId: 'T-017b-the-page-listens-and-plays',
  });
  assert.ok(wrong.error, 'the architect was allowed to take a task in REVIEW');
  assert.match(wrong.error, /REVIEW; the turn belongs to reviewer/, `the refusal does not say who owns it: ${wrong.error}`);
  assert.ok(pickTaskForRole({
    tasks, role: 'reviewer', ownerOf, taskId: 'nope',
  }).error, 'an unknown task id was accepted');
});

test('DONE and ESCALATED tasks are out of play, and a role with nothing to do is told what is blocking', () => {
  assert.equal(isLive('DONE'), false);
  assert.equal(isLive('ESCALATED'), false);
  const tasks = { 'T-001': { state: 'DONE' }, 'T-002': { state: 'REVIEW' } };
  const picked = pickTaskForRole({ tasks, role: 'architect', ownerOf });
  assert.equal(picked.id, 'T-002', 'a role with no task of its own should be told what is live');
  assert.equal(picked.blockedBy, 'architect');
  assert.ok(pickTaskForRole({ tasks: { 'T-001': { state: 'DONE' } }, role: 'architect', ownerOf }).error,
    'a board with nothing live was accepted');
});
