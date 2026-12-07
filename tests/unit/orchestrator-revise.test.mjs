/**
 * The `revise` verb: replacing a candidate that is still in review, before the reviewer's turn.
 *
 * T-013 lost a whole round to the gap this closes. A plan correction was ready on the architect's branch,
 * the task was in PLAN_REVIEW, and there was no verb that could move the candidate - so the reviewer kept
 * reading the stale revision, rejected it, and the correction could only land after the rejection. The
 * owner asked for the verb on 2026-12-07 at 13:50, with two things it must get right: it is refused once
 * the reviewer has taken its round turn, and the superseded revision is recorded.
 *
 * Both are driven here against a real repository, the way the approve path is: the orchestrator under test
 * is this repository's file, copied in with its libraries.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ORCHESTRATOR = path.join(REPO, 'loop/orchestrator.mjs');
const LIB = path.join(REPO, 'loop/lib');
const TASK = 'T-1';
const ARCHITECT = 'architect@territory-frontier.local';
const ORCHESTRATOR_ID = 'orchestrator@territory-frontier.local';

const ACCEPTANCE = ['# Acceptance - T-1', '', '- [ ] The first thing is true.', ''].join('\n');

const CANDIDATE_TEST = [
  "import test from 'node:test';",
  "import assert from 'node:assert/strict';",
  '',
  "test('the candidate does what it says', () => { assert.equal(1 + 1, 2); });",
  '',
].join('\n');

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
      include: ['src/**', 'tests/unit/**', 'loop/tasks/*/plan.md', 'loop/tasks/*/decisions/**', 'loop/tasks/*/objections/**'],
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
 * A repository whose board sits in PLAN_REVIEW round 1 on a candidate, with the architect's worktree
 * holding one correction on top of it - the exact shape O-2 had no verb for.
 */
function fixture({ reviewerStarted = false, mainMergedIntoTheBranch = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orchestrator-revise-'));
  git(root, ['init', '-q', '-b', 'main']);
  git(root, ['config', 'user.name', 'orchestrator']);
  git(root, ['config', 'user.email', ORCHESTRATOR_ID]);
  git(root, ['config', 'commit.gpgsign', 'false']);

  fs.mkdirSync(path.join(root, 'loop/lib'), { recursive: true });
  fs.copyFileSync(ORCHESTRATOR, path.join(root, 'loop/orchestrator.mjs'));
  for (const file of fs.readdirSync(LIB)) fs.copyFileSync(path.join(LIB, file), path.join(root, 'loop/lib', file));

  write(root, 'loop/config.json', `${JSON.stringify(CONFIG, null, 2)}\n`);
  write(root, 'loop/state/locks.json', `${JSON.stringify({ holder: null, task: null, acquiredAt: null, expiresAt: null }, null, 2)}\n`);
  write(root, `loop/tasks/${TASK}/task.md`, '# T-1\n\nA task the loop can revise.\n');
  write(root, `loop/tasks/${TASK}/acceptance.md`, ACCEPTANCE);
  write(root, `loop/tasks/${TASK}/plan.md`, '# Plan, revision 1\n\nThe first plan.\n');
  write(root, 'tests/unit/candidate.test.mjs', CANDIDATE_TEST);
  const candidate = commit(root, 'the plan, revision 1', ARCHITECT);

  const history = [];
  if (reviewerStarted) {
    history.push({ at: '2026-12-07T00:05:00.000Z', event: 'turn-started', role: 'reviewer', state: 'PLAN_REVIEW', round: 1 });
  }
  write(root, 'loop/state/board.json', `${JSON.stringify({
    version: 1,
    run: 'RUN-TEST',
    tasks: {
      [TASK]: {
        id: TASK,
        state: 'PLAN_REVIEW',
        round: 1,
        returnTo: null,
        candidate,
        reviewBase: null,
        gate: { status: 'PASS', at: '2026-12-07T00:00:00.000Z', log: `loop/tasks/${TASK}/gate/gate-r1-architect.log`, summary: 'pass=1 fail=0' },
        history,
      },
    },
  }, null, 2)}\n`);
  commit(root, 'the board in PLAN_REVIEW', ORCHESTRATOR_ID);

  const wt = path.join(root, '.worktrees/architect');
  git(root, ['worktree', 'add', '-q', '-b', 'agent/architect', '.worktrees/architect', candidate]);
  if (mainMergedIntoTheBranch) {
    // `turn architect` merges the integration branch into the role's worktree, so the branch carries the
    // orchestrator's own state commits. A revision must compare against main, not against the candidate, or
    // those state files look like the architect's changes and the scope check refuses a plan correction.
    git(wt, ['-c', 'user.email=' + ARCHITECT, '-c', 'user.name=test', 'merge', '--no-edit', '-q', 'main']);
  }
  write(wt, `loop/tasks/${TASK}/plan.md`, '# Plan, revision 2\n\nThe plan with the correction in it.\n');
  const correction = commit(wt, 'the plan correction', ARCHITECT);

  return { root, wt, candidate, correction };
}

/**
 * The orchestrator as its own process, with the test runner's context stripped: a `node --test` that
 * inherits NODE_TEST_CONTEXT exits 0 and runs nothing, which would make the gate green by absence.
 */
const revise = (root, { role = 'architect', message = 'The correction the reviewer has not seen yet.' } = {}) => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.NODE_OPTIONS;
  const args = [path.join(root, 'loop/orchestrator.mjs'), 'revise', role];
  if (message !== null) args.push('--message', message);
  return spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', env });
};

test('a revision before the reviewer\'s turn replaces the candidate and records the one it superseded', () => {
  const { root, candidate, correction } = fixture();
  const result = revise(root);

  assert.equal(result.status, 0, `revise failed:\n${result.stdout}\n${result.stderr}`);

  const board = JSON.parse(read(root, 'loop/state/board.json'));
  const task = board.tasks[TASK];
  assert.equal(task.state, 'PLAN_REVIEW', 'a revision does not change the state');
  assert.equal(task.round, 1, 'a revision does not change the round');
  assert.equal(task.candidate, correction, 'the candidate is the correction');

  const recorded = task.history.filter((entry) => entry.event === 'revision-superseded');
  assert.equal(recorded.length, 1, 'the superseded revision is recorded once');
  assert.equal(recorded[0].candidate, candidate, 'the superseded candidate is named');
  assert.equal(recorded[0].replacement, correction);
  assert.match(recorded[0].message, /correction the reviewer has not seen/, 'the message is kept with the record');
});

test('a revision is refused once the reviewer has taken its round turn, and nothing moves', () => {
  const { root, candidate } = fixture({ reviewerStarted: true });
  const result = revise(root);

  assert.notEqual(result.status, 0, 'the revision was refused');
  assert.match(`${result.stdout}${result.stderr}`, /already taken its round 1 turn/);

  const board = JSON.parse(read(root, 'loop/state/board.json'));
  assert.equal(board.tasks[TASK].candidate, candidate, 'the candidate did not move');
  assert.equal(board.tasks[TASK].history.filter((entry) => entry.event === 'revision-superseded').length, 0);
});

test('a revision with no message is refused, because the record needs to say what it corrects', () => {
  const { root, candidate } = fixture();
  const result = revise(root, { message: null });

  assert.notEqual(result.status, 0);
  assert.match(`${result.stdout}${result.stderr}`, /--message is required/);
  assert.equal(JSON.parse(read(root, 'loop/state/board.json')).tasks[TASK].candidate, candidate);
});

test('a branch that carries the orchestrator\'s own state commits can still be revised', () => {
  const { root, candidate, correction } = fixture({ mainMergedIntoTheBranch: true });
  const result = revise(root);

  assert.equal(result.status, 0, `revise failed:\n${result.stdout}\n${result.stderr}`);
  const task = JSON.parse(read(root, 'loop/state/board.json')).tasks[TASK];
  assert.equal(task.candidate, correction, 'the candidate is the correction');
  assert.equal(task.history.filter((entry) => entry.event === 'revision-superseded')[0].candidate, candidate);
});
