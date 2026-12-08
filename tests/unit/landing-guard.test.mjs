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

import { boardDiffSummary, boardTransitionRefusal, gateCounts, landingRefusal, stateSyncRefusal } from '../../loop/lib/landing-guard.mjs';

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

/**
 * The fourth check, at turn start: a checkout that merely lags origin is normal and must not refuse
 * every turn, and a checkout holding state origin does not carry is the 11:29 shape and must.
 */
test('a lagging checkout is not refused, because the sync that follows adopts origin as the truth', () => {
  const here = BOARD('PLAN', null);
  const there = BOARD('PLAN_REVIEW', '7a4b46ae2d5059e1b0b295950edd496c425bb209');
  assert.equal(stateSyncRefusal({ localOnlyCommits: [], uncommittedState: '', localBoard: here, remoteBoard: there }), null);
  assert.equal(stateSyncRefusal({ localOnlyCommits: [], uncommittedState: '  \n', localBoard: null, remoteBoard: null }), null);
});

test('the 11:29 state is refused, and the message names both boards', () => {
  const here = BOARD('PLAN_REVIEW', '7a4b46ae2d5059e1b0b295950edd496c425bb209');
  const there = BOARD('PLAN', null);
  const refusal = stateSyncRefusal({
    localOnlyCommits: ['22a8a39c71a0b5d0a4b1a0c3c2b3d4e5f6071829', '2658a1fb7e0d1c2b3a4958677685940322110fed'],
    uncommittedState: '',
    localBoard: here,
    remoteBoard: there,
  });
  assert.match(refusal, /holds loop state that origin does not carry: 2 commits/);
  assert.match(refusal, /T-012-land-combat: here PLAN_REVIEW round 0 candidate 7a4b46ae2d, origin PLAN round 0/);
  assert.match(refusal, /Push this checkout first/);
});

test('uncommitted state in the checkout is refused the same way, with no commit to name', () => {
  const refusal = stateSyncRefusal({ localOnlyCommits: [], uncommittedState: ' M loop/state/board.json\n', localBoard: BOARD('PLAN_REVIEW', null), remoteBoard: BOARD('PLAN', null) });
  assert.match(refusal, /uncommitted changes/);
  assert.match(refusal, /T-012-land-combat: here PLAN_REVIEW/);
});

test('boardDiffSummary says so when the two boards agree, and when neither can be read', () => {
  assert.match(boardDiffSummary(BOARD('PLAN', null), BOARD('PLAN', null)), /agree task for task/);
  assert.match(boardDiffSummary(null, null), /here \(no readable board\), origin \(no readable board\)/);
});

test('the turn syncs from origin before it reads the board, and asks the guard before it merges', () => {
  const src = fs.readFileSync(new URL('../../loop/orchestrator.mjs', import.meta.url), 'utf8');
  // A-101: the anchor is the function's name, not its signature. A-099 widened it to `cmdTurn(role, taskId = null)`
  // and this check silently stopped reading anything; an assertion that it was found keeps a future rename honest.
  const turn = src.indexOf('function cmdTurn(');
  assert.ok(turn > 0, 'cmdTurn is not in the orchestrator, so this check would pass without reading anything');
  const syncCall = src.indexOf('syncFromOrigin();', turn);
  const read = src.indexOf('loadBoard();', turn);
  assert.ok(syncCall > turn && read > syncCall, 'cmdTurn reads the board before syncing from origin');

  // Order inside syncFromOrigin's own body, so a later 'merge' elsewhere in the file cannot satisfy it.
  // A-101's anchor rule, applied to the second function this file reads: a rename must fail the check rather than turn
  // it into a comparison of -1 with -1. Main folded this into T-025's code round at 04:46 instead of a separate A-10x.
  const sync = src.indexOf('function syncFromOrigin() {');
  assert.ok(sync > 0, 'syncFromOrigin is not in the orchestrator, so the order check below would read nothing');
  const body = src.slice(sync, src.indexOf('\nfunction ', sync + 10));
  const ask = body.indexOf('stateSyncRefusal({');
  const merge = body.indexOf("'merge'");
  assert.ok(ask > 0, 'syncFromOrigin never asks the guard');
  assert.ok(merge > ask, 'the sync asks the guard after it has already merged, so it cannot refuse');
  assert.ok(body.includes('origin/${INTEGRATION}..HEAD'), 'the check does not look at commits origin lacks');
  assert.ok(body.includes("origin/${INTEGRATION}:loop/state/board.json"), 'the check does not read origin\'s board');
});
