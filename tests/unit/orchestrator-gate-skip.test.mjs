/**
 * A-011: the second gate is skipped when the merge produced the tree the reviewer already gated.
 *
 * A reviewer's submit runs the gate twice - once on its worktree, once on main after the merge - and two
 * runs of a suite that takes 80 seconds does not fit in a 120-second command, so a run was killed after its
 * merge and before its state write: the merge landed and the board never moved. The owner authorised the fix
 * at 14:37 on 2026-12-07 with two conditions: the log must print both tree hashes so the comparison is
 * visible rather than claimed, and any merge that brings something the reviewer did not gate must still run
 * the second gate.
 *
 * Both cases are driven here against a real repository. In the first the reviewer's branch is the candidate
 * plus its own review files on top of the same base main holds, so the merge reproduces the gated tree and
 * the second gate is skipped. In the second, main carries a commit the reviewer never saw, so the trees
 * differ and both gates run.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { maySkipSecondGate, gateSkipLog } from '../../loop/lib/gate-skip.mjs';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ORCHESTRATOR = path.join(REPO, 'loop/orchestrator.mjs');
const LIB = path.join(REPO, 'loop/lib');
const TASK = 'T-1';
const ARCHITECT = 'architect@territory-frontier.local';
const REVIEWER = 'reviewer@territory-frontier.local';
const ORCHESTRATOR_ID = 'orchestrator@territory-frontier.local';

const ACCEPTANCE = ['# Acceptance - T-1', '', '- [ ] The thing is true.', ''].join('\n');

const git = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 });
const write = (root, rel, text) => {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
};
const read = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const commit = (cwd, message, email) => {
  git(cwd, ['add', '-A']);
  git(cwd, ['-c', 'user.name=test', '-c', `user.email=${email}`, '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', message]);
  return git(cwd, ['rev-parse', 'HEAD']).trim();
};

const CONFIG = {
  version: 1,
  integrationBranch: 'main',
  run: 'RUN-TEST',
  maxRounds: 4,
  gate: { command: 'node', args: ['--test', 'tests/**/*.test.mjs'], timeoutSeconds: 120 },
  roles: {
    architect: {
      display: 'Architect',
      branch: 'agent/architect',
      worktree: '.worktrees/architect',
      states: ['PLAN', 'IMPLEMENTING', 'CHANGES_REQUESTED'],
      include: ['src/**', 'tests/unit/**'],
      exclude: ['tests/adversarial/**'],
    },
    reviewer: {
      display: 'Reviewer',
      branch: 'agent/reviewer',
      worktree: '.worktrees/reviewer',
      states: ['PLAN_REVIEW', 'REVIEW'],
      include: ['loop/tasks/*/acceptance.md', 'tests/adversarial/**', 'loop/tasks/*/reviews/**', 'loop/tasks/*/objections/**'],
      exclude: ['src/**', 'tests/unit/**'],
    },
  },
  protectedPaths: ['loop/config.json', 'loop/state/**', 'loop/runs/**', 'loop/tasks/*/task.md', 'loop/tasks/*/acceptance.md'],
  escalation: { requiresHumanFor: [] },
};

/**
 * A repository at a code-round approve. The board is committed before the candidate, so the candidate's
 * base is main's tip and a merge of the reviewer's branch reproduces the reviewer's tree exactly - unless
 * `mainMovesAfterTheReview` adds a commit to main that the reviewer never gated.
 */
function fixture({ mainMovesAfterTheReview = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orchestrator-gate-skip-'));
  git(root, ['init', '-q', '-b', 'main']);
  git(root, ['config', 'user.name', 'orchestrator']);
  git(root, ['config', 'user.email', ORCHESTRATOR_ID]);
  git(root, ['config', 'commit.gpgsign', 'false']);

  fs.mkdirSync(path.join(root, 'loop/lib'), { recursive: true });
  fs.copyFileSync(ORCHESTRATOR, path.join(root, 'loop/orchestrator.mjs'));
  for (const file of fs.readdirSync(LIB)) fs.copyFileSync(path.join(LIB, file), path.join(root, 'loop/lib', file));

  // The real repository ignores its role worktrees; without this the fixture's own .worktrees/ shows up
  // as untracked and every gate on the integration branch would look dirty.
  write(root, '.gitignore', '.worktrees/\nnode_modules/\n');
  write(root, 'loop/config.json', `${JSON.stringify(CONFIG, null, 2)}\n`);
  write(root, 'loop/state/locks.json', `${JSON.stringify({ holder: null, task: null, acquiredAt: null, expiresAt: null }, null, 2)}\n`);
  write(root, `loop/tasks/${TASK}/task.md`, '# T-1\n\nA task the loop can approve.\n');
  write(root, `loop/tasks/${TASK}/acceptance.md`, ACCEPTANCE);
  write(root, `loop/tasks/${TASK}/plan.md`, '# Plan\n\nThe plan.\n');
  write(root, 'tests/unit/candidate.test.mjs', "import test from 'node:test';\nimport assert from 'node:assert/strict';\n\ntest('the candidate', () => { assert.equal(1, 1); });\n");
  commit(root, 'the repository and its board', ORCHESTRATOR_ID);

  // The candidate branch: the source the round is about, off main's tip.
  git(root, ['checkout', '-q', '-b', 'candidate']);
  write(root, 'src/thing.mjs', 'export const thing = 1;\n');
  const candidate = commit(root, 'the candidate code', ARCHITECT);
  git(root, ['checkout', '-q', 'main']);

  write(root, 'loop/state/board.json', `${JSON.stringify({
    version: 1,
    run: 'RUN-TEST',
    tasks: {
      [TASK]: {
        id: TASK,
        state: 'REVIEW',
        round: 1,
        returnTo: null,
        candidate,
        reviewBase: candidate,
        gate: { status: 'PASS', at: '2026-12-07T00:00:00.000Z', log: `loop/tasks/${TASK}/gate/gate-r1-architect.log`, summary: 'pass=1 fail=0' },
        history: [],
      },
    },
  }, null, 2)}\n`);
  commit(root, 'the board at REVIEW', ORCHESTRATOR_ID);

  const wt = path.join(root, '.worktrees/reviewer');
  git(root, ['worktree', 'add', '-q', '-b', 'agent/reviewer', '.worktrees/reviewer', candidate]);

  write(wt, `loop/tasks/${TASK}/reviews/R-1.md`, '# R-1\n\nVerdict: APPROVE\n\nThe evidence: I ran `node --test tests/**/*.test.mjs` in my worktree, 2 tests, 2 pass, and\nthe boxes are ticked against what I verified rather than against the candidate\'s own claims.\n');
  write(wt, `loop/tasks/${TASK}/acceptance.md`, ACCEPTANCE.replace('- [ ]', '- [x]'));
  write(wt, 'tests/adversarial/extra.test.mjs', "import test from 'node:test';\nimport assert from 'node:assert/strict';\n\ntest('a boundary the reviewer pins', () => { assert.equal(1 + 1, 2); });\n");
  commit(wt, 'the review', REVIEWER);

  if (mainMovesAfterTheReview) {
    write(root, 'src/later.mjs', 'export const later = 1;\n');
    commit(root, 'a commit the reviewer never gated', ORCHESTRATOR_ID);
  }

  return { root, wt };
}

const submitReviewer = (root) => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.NODE_OPTIONS;
  return spawnSync(process.execPath, [path.join(root, 'loop/orchestrator.mjs'), 'submit', 'reviewer', '--message', 'Approved on the evidence in the review.'], { cwd: root, encoding: 'utf8', env });
};

test('the whitelist decides: loop state and gate logs skip, anything else runs the gate again', () => {
  const gated = 'a'.repeat(40);
  const merged = 'b'.repeat(40);
  const decide = (differingPaths, trees = [gated, merged]) => maySkipSecondGate({ gatedTree: trees[0], mergedTree: trees[1], differingPaths });

  // Identical trees skip, with nothing to list.
  const same = decide(null, [gated, gated]);
  assert.equal(same.skip, true);
  assert.deepEqual(same.paths, []);

  // Every differing path under loop/state/ or a gate log: skip.
  const stateOnly = decide(['loop/state/board.json', 'loop/state/locks.json', 'loop/tasks/T-1/gate/gate-r1-main.log']);
  assert.equal(stateOnly.skip, true, stateOnly.reason);
  assert.equal(stateOnly.paths.length, 3, 'the full list is carried into the log');

  // One file under src/: both gates run, no exceptions.
  const oneSource = decide(['loop/state/board.json', 'src/core/ai.mjs']);
  assert.equal(oneSource.skip, false);
  assert.match(oneSource.reason, /outside the whitelist/);
  assert.match(oneSource.reason, /src\/core\/ai\.mjs/);

  // A test file, a record, a config: none of them are the whitelist.
  for (const file of ['tests/unit/thing.test.mjs', 'loop/tasks/T-1/decisions/D-001-x.md', 'loop/config.json', 'README.md']) {
    assert.equal(decide(['loop/state/board.json', file]).skip, false, `${file} must run both gates`);
  }

  // A difference that cannot be computed is never a skip, and neither is a hash that is not an object id.
  assert.equal(decide(null).skip, false);
  assert.equal(decide([]).skip, false);
  assert.equal(maySkipSecondGate({ gatedTree: gated, mergedTree: merged }).skip, false);
  assert.equal(maySkipSecondGate({ gatedTree: 'nope', mergedTree: 'nope', differingPaths: [] }).skip, false);

  const log = gateSkipLog({
    gatedTree: gated,
    mergedTree: merged,
    differingPaths: stateOnly.paths,
    gatedSummary: 'pass=2 fail=0',
    gatedLog: 'loop/tasks/T-1/gate/gate-r1-reviewer.log',
    integration: 'main',
    candidate: merged,
  });
  assert.match(log, /^skipped: /m, 'the log says why');
  assert.match(log, new RegExp(`gated tree:\\s+${gated}`), 'the gated tree hash is printed');
  assert.match(log, new RegExp(`merged tree:\\s+${merged}`), 'the merged tree hash is printed');
  for (const file of stateOnly.paths) assert.ok(log.includes(file), `the log lists ${file}`);
});

test('a merge that differs only by loop state skips the second gate, end to end', () => {
  const { root } = fixture();
  const result = submitReviewer(root);

  assert.equal(result.status, 0, `submit failed:\n${result.stdout}\n${result.stderr}`);
  const board = JSON.parse(read(root, 'loop/state/board.json'));
  assert.equal(board.tasks[TASK].state, 'DONE');
  assert.match(board.tasks[TASK].gate.log, /main-skipped\.log$/, 'the second gate was skipped, not run');
  assert.match(result.stdout, /same tree as the reviewer gated, not run twice/);
  const log = read(root, board.tasks[TASK].gate.log);
  assert.match(log, /differing paths:/, 'the log lists what differed');
  assert.match(log, /loop\/state\/board\.json/, 'the state file that differed is named');
  assert.match(board.tasks[TASK].gate.summary, /pass=2 fail=0/, 'the recorded result is the gate that did run');
});

test('a tree the reviewer did not gate is gated again', () => {
  const { root } = fixture({ mainMovesAfterTheReview: true });
  const result = submitReviewer(root);

  assert.equal(result.status, 0, `submit failed:\n${result.stdout}\n${result.stderr}`);
  const board = JSON.parse(read(root, 'loop/state/board.json'));
  assert.equal(board.tasks[TASK].state, 'DONE');
  assert.doesNotMatch(board.tasks[TASK].gate.log, /main-skipped\.log$/, 'the second gate ran');
  assert.match(board.tasks[TASK].gate.log, /gate-r1-main\.log$/, 'the gate on the integration branch is the record');
  const log = read(root, board.tasks[TASK].gate.log);
  assert.match(log.split('\n')[1], /^tree: [0-9a-f]{40} on main$/, 'the gate ran on the merged tree');
});

/**
 * A-011's same-tree direction, pinned on the board rather than on the pure function.
 *
 * The two tests above prove the decision and the differing-tree case. This one takes the plain fixture - no
 * argument, the ordinary approve where the merge reproduces the gated tree - and asserts what the board and
 * the gate directory actually hold: the round's gate log is the skip log, the log opens with `skipped:`, both
 * tree hashes are printed in it, and the second gate never wrote a log of its own. Delete the wiring that
 * takes the skip branch and this fails on the log path alone.
 */
test('the same-tree approve records the skip log, with both hashes and no second gate log', () => {
  const { root } = fixture();
  const result = submitReviewer(root);

  assert.equal(result.status, 0, `submit failed:\n${result.stdout}\n${result.stderr}`);
  const board = JSON.parse(read(root, 'loop/state/board.json'));
  assert.equal(board.tasks[TASK].state, 'DONE');

  const gateLogRel = board.tasks[TASK].gate.log;
  assert.match(gateLogRel, /gate-r1-main-skipped\.log$/, 'the board records the skip log, not a gate log');

  const log = read(root, gateLogRel);
  const lines = log.split('\n');
  assert.match(lines[0], /^skipped:/, 'the first line of the log says it was skipped');
  const gatedTree = /gated tree:\s+([0-9a-f]{40})/.exec(log);
  const mergedTree = /merged tree:\s+([0-9a-f]{40})/.exec(log);
  assert.ok(gatedTree, 'the log prints the gated tree hash');
  assert.ok(mergedTree, 'the log prints the merged tree hash');
  assert.ok(log.includes(gatedTree[1]) && log.includes(mergedTree[1]), 'both hashes appear verbatim');
  assert.notEqual(gatedTree[1], mergedTree[1], 'this fixture differs by loop state, which is why the whitelist decides');
  assert.match(log, /differing paths:/, 'the log lists what differed');
  assert.match(log, /loop\/state\/board\.json/, 'the differing path is the board the merge rewrote');

  const secondGateLog = path.join(root, `loop/tasks/${TASK}/gate/gate-r1-main.log`);
  assert.equal(fs.existsSync(secondGateLog), false, 'the second gate wrote no log for this round');
});

/**
 * The gate will not run on a tree it cannot name.
 *
 * `runGate` runs a glob over the files on disk, so an untracked file is gated and then not landed by the
 * merge - the suite passes on content the branch does not carry. A submit refuses a dirty role worktree
 * already; this is the backstop for every other gate the orchestrator runs, driven here through the manual
 * gate on the integration branch, which is the one a reader uses to re-check a tree.
 */
test('a dirty tree is refused before the gate runs', () => {
  const { root } = fixture();
  write(root, 'src/stray.mjs', 'export const stray = 1;\n');

  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.NODE_OPTIONS;
  const result = spawnSync(process.execPath, [path.join(root, 'loop/orchestrator.mjs'), 'gate'], { cwd: root, encoding: 'utf8', env });

  assert.notEqual(result.status, 0, 'the gate is refused');
  const said = `${result.stdout}\n${result.stderr}`;
  assert.match(said, /dirty worktree/, 'the refusal says why');
  assert.match(said, /src\/stray\.mjs/, 'the refusal names the file that is not committed');

  const board = JSON.parse(read(root, 'loop/state/board.json'));
  assert.equal(board.tasks[TASK].state, 'REVIEW', 'the board did not move');
  const gateDir = path.join(root, `loop/tasks/${TASK}/gate`);
  const written = fs.existsSync(gateDir) ? fs.readdirSync(gateDir) : [];
  assert.deepEqual(written, [], 'no gate log was written');
});
