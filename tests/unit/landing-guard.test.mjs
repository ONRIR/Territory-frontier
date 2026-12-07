/**
 * T-011's landing failure, pinned: a merge that does not contain the candidate is refused, and a gate
 * that ran fewer tests than the candidate's is refused. The second check is the one that would have
 * caught 145 against 157 on its own.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import { boardTransitionRefusal, gateCounts, landingRefusal } from '../../loop/lib/landing-guard.mjs';

const CANDIDATE = 'f97447a0e8ed8d265168e079436ac23d81593976';

test('gateCounts reads the summary the gate writes, and nothing where there is nothing', () => {
  assert.deepEqual(gateCounts('pass=157 fail=0'), { pass: 157, fail: 0 });
  assert.deepEqual(gateCounts('PASS pass=145 fail=2'), { pass: 145, fail: 2 });
  assert.deepEqual(gateCounts(''), { pass: null, fail: null });
  assert.deepEqual(gateCounts(undefined), { pass: null, fail: null });
});

test('a landing that contains the candidate and did not shrink the gate is allowed', () => {
  assert.equal(landingRefusal({ candidate: CANDIDATE, candidateIsAncestor: true, candidateGate: 'pass=157 fail=0', landedGate: 'pass=157 fail=0' }), null);
  // A reviewer's own test landing with the review only adds tests.
  assert.equal(landingRefusal({ candidate: CANDIDATE, candidateIsAncestor: true, candidateGate: 'pass=157 fail=0', landedGate: 'pass=160 fail=0' }), null);
});

test('the T-011 landing is refused: 145 tests on the integration branch against the candidate\'s 157', () => {
  const refusal = landingRefusal({ candidate: CANDIDATE, candidateIsAncestor: true, candidateGate: 'pass=157 fail=0', landedGate: 'pass=145 fail=0' });
  assert.match(refusal, /ran 145 tests and the candidate's ran 157/);
});

test('a merge that does not contain the candidate is refused before the counts matter', () => {
  const refusal = landingRefusal({ candidate: CANDIDATE, candidateIsAncestor: false, candidateGate: 'pass=157 fail=0', landedGate: 'pass=157 fail=0' });
  assert.match(refusal, /does not contain the candidate f97447a0e8/);
  assert.match(landingRefusal({ candidate: null }), /no candidate/);
});

/**
 * T-012's plan turn, pinned: the state was written into the main checkout while the worktree's commit
 * was the only one pushed, so the tree the other side reads still said PLAN. The guard reads the board
 * out of the tree being pushed - here, out of a real commit - and refuses when that tree is behind.
 */

const BOARD = (state, candidate) => JSON.stringify({
  version: 1,
  run: 'RUN-002',
  tasks: { 'T-012-land-combat': { id: 'T-012-land-combat', state, round: 0, candidate } },
}, null, 2);

function tempRepoWithTwoBoards() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'landing-guard-'));
  const g = (...args) => execFileSync('git', ['-c', 'user.name=guard', '-c', 'user.email=guard@example.invalid', ...args], { cwd: dir, encoding: 'utf8' });
  g('init', '-q');
  fs.mkdirSync(path.join(dir, 'loop/state'), { recursive: true });
  // The tree that was pushed: the worktree's own commit, with the board as it stood before the submit.
  fs.writeFileSync(path.join(dir, 'loop/state/board.json'), BOARD('PLAN', null));
  g('add', '-A');
  g('commit', '-q', '-m', 'the worktree commit that got pushed');
  // The state the submit wrote, in the checkout the orchestrator was standing in.
  fs.writeFileSync(path.join(dir, 'loop/state/board.json'), BOARD('PLAN_REVIEW', '7a4b46ae2d5059e1b0b295950edd496c425bb209'));
  g('add', '-A');
  g('commit', '-q', '-m', 'loop(T-012-land-combat): plan submitted (round 0)');
  return { dir, g };
}

test('the board is read out of the pushed tree, and T-012\'s plan turn is refused from it', () => {
  const { dir, g } = tempRepoWithTwoBoards();
  const pushedTree = g('show', 'HEAD~1:loop/state/board.json');
  const stateTree = g('show', 'HEAD:loop/state/board.json');

  const refusal = boardTransitionRefusal({ board: pushedTree, taskId: 'T-012-land-combat', expectedState: 'PLAN_REVIEW' });
  assert.match(refusal, /says T-012-land-combat is PLAN, not PLAN_REVIEW/);
  assert.match(refusal, /written somewhere that is not being pushed/);

  // The same check passes on the tree that does carry the transition, so it refuses the shape and
  // not the turn.
  assert.equal(boardTransitionRefusal({ board: stateTree, taskId: 'T-012-land-combat', expectedState: 'PLAN_REVIEW' }), null);

  fs.rmSync(dir, { recursive: true, force: true });
});

test('a tree with no board, a board that is not JSON, and a board without the task are all refused', () => {
  assert.match(boardTransitionRefusal({ board: null, taskId: 'T-012-land-combat', expectedState: 'PLAN_REVIEW' }), /carries no loop\/state\/board\.json/);
  assert.match(boardTransitionRefusal({ board: '   ', taskId: 'T-012-land-combat', expectedState: 'PLAN_REVIEW' }), /carries no loop\/state\/board\.json/);
  assert.match(boardTransitionRefusal({ board: '{ not json', taskId: 'T-012-land-combat', expectedState: 'PLAN_REVIEW' }), /is not JSON/);
  assert.match(boardTransitionRefusal({ board: JSON.stringify({ tasks: {} }), taskId: 'T-012-land-combat', expectedState: 'PLAN_REVIEW' }), /has no T-012-land-combat entry/);
});

/**
 * The wiring, read out of the source: the orchestrator's submit has to ask the guard about the tree
 * it is pushing, and has to ask before it pushes. A guard nobody calls is a comment.
 */
test('the submit asks the guard about the pushed tree, before it pushes', () => {
  const src = fs.readFileSync(new URL('../../loop/orchestrator.mjs', import.meta.url), 'utf8');
  const call = src.indexOf('boardTransitionRefusal({');
  assert.ok(call > 0, 'the orchestrator never calls boardTransitionRefusal');
  assert.ok(src.includes('${INTEGRATION}:loop/state/board.json'), 'the board is not read out of the integration ref');
  assert.ok(src.includes('expectedState: task.state'), 'the guard is not asked about the state the turn claims');
  const push = src.indexOf('pushUp([INTEGRATION, branch])', call);
  assert.ok(push > call, 'the guard is asked after the push, so it cannot refuse one');
});
