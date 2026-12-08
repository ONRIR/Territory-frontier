/**
 * A-099: a live task whose turn belongs to another role must not block this one.
 *
 * The board below is 2026-12-08 exactly, and it is why this rule exists: T-017b sorted ahead of T-025, T-017b in REVIEW
 * (the reviewer's turn) and T-025 in PLAN (the architect's turn). Under the old rule - lowest-sorted live task, no task
 * argument on `turn` - the architect was refused with "Task T-017b-the-page-listens-and-plays is REVIEW; the turn
 * belongs to reviewer" and T-025 could not open, while T-017b could not leave REVIEW until T-025 landed the acceptance
 * box it carries.
 *
 * A-100 adds the second half: the turn a role has already taken is the task its `submit` is about, whatever sorts
 * first, and when no turn is open the pick falls back to the lowest-sorted task it owns and says so out loud.
 *
 * Run: `node --test loop/orchestrator-turn.test.mjs`, and `turn` runs it before it takes the lock (A-100), because the
 * repository gate globs `tests/**` and this file is inside the loop/ limit instead.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { hasOpenTurn, isLive, pickTaskForRole } from './lib/turn-order.mjs';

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

/** A board where the architect owns two PLAN tasks and the queue head is not the one its turn is on. */
const queue = () => ({
  'T-018-churn-and-stalemate': { state: 'PLAN', history: [{ event: 'task-registered' }] },
  'T-025-the-resource-bar': { state: 'PLAN', history: [{ event: 'task-registered' }, { event: 'turn-started', role: 'architect' }] },
});

test('A-100: the task a role has a turn open on is the one it gets, not the head of the queue', () => {
  const picked = pickTaskForRole({ tasks: queue(), role: 'architect', ownerOf });
  assert.equal(picked.id, 'T-025-the-resource-bar', `the architect was sent to ${picked.id}, not the task it had taken`);
  assert.equal(picked.openTurn, true, 'the pick does not say the turn was already open');
});

test('A-100: with no turn open anywhere it falls back to the lowest-sorted owned task and says so', () => {
  const tasks = queue();
  tasks['T-025-the-resource-bar'].history = [{ event: 'task-registered' }];
  const picked = pickTaskForRole({ tasks, role: 'architect', ownerOf });
  assert.equal(picked.id, 'T-018-churn-and-stalemate');
  assert.equal(picked.fallback, true, 'a fallback that does not say it fell back is the quiet pick A-100 forbids');
});

test('A-100: a turn that was ended is not open, and the other role\'s open turn is not this role\'s', () => {
  const ended = { state: 'PLAN', history: [{ event: 'turn-started', role: 'architect' }, { event: 'turn-ended', role: 'architect' }] };
  assert.equal(hasOpenTurn(ended, 'architect'), false);
  assert.equal(hasOpenTurn(queue()['T-025-the-resource-bar'], 'architect'), true);
  assert.equal(hasOpenTurn(queue()['T-025-the-resource-bar'], 'reviewer'), false);
  const both = queue();
  both['T-017b-the-page-listens-and-plays'] = { state: 'REVIEW', history: [{ event: 'turn-started', role: 'reviewer' }] };
  assert.equal(pickTaskForRole({ tasks: both, role: 'architect', ownerOf }).id, 'T-025-the-resource-bar');
  assert.equal(pickTaskForRole({ tasks: both, role: 'reviewer', ownerOf }).id, 'T-017b-the-page-listens-and-plays');
});

test('A-100: an open turn does not let a role name a task it does not own', () => {
  const both = queue();
  both['T-017b-the-page-listens-and-plays'] = { state: 'REVIEW', history: [{ event: 'turn-started', role: 'reviewer' }] };
  const wrong = pickTaskForRole({ tasks: both, role: 'architect', ownerOf, taskId: 'T-017b-the-page-listens-and-plays' });
  assert.ok(wrong.error, 'the architect was allowed to submit the reviewer\'s open turn');
});
