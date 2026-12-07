/**
 * The approve path, run end to end, because the tests around it were not enough.
 *
 * T-012's round 2 was approved by the Reviewer and the orchestrator could not record it: `submit
 * reviewer` threw `ReferenceError: candidateGateSummary is not defined` on every code-round APPROVE,
 * after the gate and before the merge, so no state changed and nothing landed. The landing-guard tests
 * passed throughout - they exercise the pure function, not the wiring that calls it - so this test
 * builds a repository the loop can actually run in and drives `submit reviewer` through a code-round
 * APPROVE to DONE.
 *
 * The repository is a real one: a board at REVIEW, a candidate commit on a branch, a reviewer worktree
 * based on that candidate, a review that approves and an acceptance file whose boxes it ticks. The
 * orchestrator is the file from this repository, copied in with its libraries, so the thing under test
 * is the thing that ships.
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
const REVIEWER = 'reviewer@territory-frontier.local';
const ORCHESTRATOR_ID = 'orchestrator@territory-frontier.local';

const ACCEPTANCE = [
  '# Acceptance - T-1',
  '',
  '- [ ] The first thing is true.',
  '- [ ] The second thing is true.',
  '',
].join('\n');

const ACCEPTANCE_TICKED = ACCEPTANCE.replace(/- \[ \]/g, '- [x]');

const REVIEW = [
  '# R-1 - T-1, round 1: APPROVE',
  '',
  'Verdict: APPROVE',
  '',
  'Evidence: I ran the gate in my worktree, two tests, two pass, and read the candidate diff. The',
  'candidate is an ancestor of my head, which the orchestrator checks before it lets me approve, and the',
  'acceptance boxes are ticked against what I verified rather than against the candidate\'s own claims.',
  '',
].join('\n');

const CANDIDATE_TEST = [
  "import test from 'node:test';",
  "import assert from 'node:assert/strict';",
  "import { thing } from '../../src/thing.mjs';",
  '',
  "test('the thing is one', () => { assert.equal(thing, 1); });",
  '',
].join('\n');

const REVIEWER_TEST = [
  "import test from 'node:test';",
  "import assert from 'node:assert/strict';",
  '',
  "test('a boundary the reviewer pins', () => { assert.equal(1 + 1, 2); });",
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
 * A repository at the moment before a code-round approve: `main` carries the loop and a board at
 * REVIEW, a candidate commit sits on its own branch, and the reviewer's worktree is based on it with a
 * review, its own test and the boxes ticked.
 */
function fixture({ reviewerBasedOnCandidate = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orchestrator-approve-'));
  git(root, ['init', '-q', '-b', 'main']);
  git(root, ['config', 'user.name', 'orchestrator']);
  git(root, ['config', 'user.email', ORCHESTRATOR_ID]);
  git(root, ['config', 'commit.gpgsign', 'false']);

  fs.mkdirSync(path.join(root, 'loop/lib'), { recursive: true });
  fs.copyFileSync(ORCHESTRATOR, path.join(root, 'loop/orchestrator.mjs'));
  for (const file of fs.readdirSync(LIB)) fs.copyFileSync(path.join(LIB, file), path.join(root, 'loop/lib', file));

  write(root, 'loop/config.json', `${JSON.stringify(CONFIG, null, 2)}\n`);
  write(root, 'loop/state/locks.json', `${JSON.stringify({ holder: null, task: null, acquiredAt: null, expiresAt: null }, null, 2)}\n`);
  write(root, `loop/tasks/${TASK}/task.md`, '# T-1\n\nA task the loop can approve.\n');
  write(root, `loop/tasks/${TASK}/acceptance.md`, ACCEPTANCE);
  write(root, `loop/tasks/${TASK}/plan.md`, '# Plan\n\nThe plan.\n');
  commit(root, 'the repository the loop runs in', ORCHESTRATOR_ID);

  // The candidate: the code and its test, on a branch of its own, not on main yet.
  git(root, ['checkout', '-q', '-b', 'candidate']);
  write(root, 'src/thing.mjs', 'export const thing = 1;\n');
  write(root, 'tests/unit/thing.test.mjs', CANDIDATE_TEST);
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
  // Based on main rather than the candidate, the reviewer's branch still holds the review and its own
  // test, and the approve has to refuse because the tree it would land has no candidate in it.
  git(root, ['worktree', 'add', '-q', '-b', 'agent/reviewer', '.worktrees/reviewer', reviewerBasedOnCandidate ? candidate : 'main']);
  write(wt, `loop/tasks/${TASK}/reviews/R-1.md`, REVIEW);
  write(wt, `loop/tasks/${TASK}/acceptance.md`, ACCEPTANCE_TICKED);
  write(wt, 'tests/adversarial/extra.test.mjs', REVIEWER_TEST);
  commit(wt, 'the review', REVIEWER);

  return { root, wt, candidate };
}

/**
 * Run the orchestrator as its own process, with the test runner's own context stripped from the
 * environment: a `node --test` that inherits NODE_TEST_CONTEXT behaves as a child of a runner rather
 * than as a runner, exits 0 and prints nothing, so the gate it ran would be green by absence and this
 * test would be measuring nothing.
 */
const submit = (root, role) => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.NODE_OPTIONS;
  return spawnSync(process.execPath, [path.join(root, 'loop/orchestrator.mjs'), 'submit', role, '--message', 'Approved on the evidence in the review.'], { cwd: root, encoding: 'utf8', env });
};

test('a code-round APPROVE reaches DONE and lands the reviewer\'s work', () => {
  const { root } = fixture();
  const result = submit(root, 'reviewer');

  assert.equal(result.status, 0, `submit failed:\n${result.stdout}\n${result.stderr}`);
  assert.equal(/ReferenceError/.test(`${result.stdout}${result.stderr}`), false, 'the approve path did not throw');
  assert.match(result.stdout, /reviewer: REVIEW -> DONE/);

  const board = JSON.parse(read(root, 'loop/state/board.json'));
  assert.equal(board.tasks[TASK].state, 'DONE');
  assert.ok(board.tasks[TASK].mergedSha, 'the merge is recorded');

  // The merge carried both sides: the candidate's source and test, and the reviewer's test.
  assert.equal(read(root, 'src/thing.mjs'), 'export const thing = 1;\n');
  assert.equal(read(root, 'tests/unit/thing.test.mjs'), CANDIDATE_TEST);
  assert.equal(read(root, 'tests/adversarial/extra.test.mjs'), REVIEWER_TEST);
  // The gate's count is on the board. The log is either the gate that ran on the integration branch or, when
  // the merge reproduced a tree that differed only in loop state, the skip record naming both hashes (A-012).
  const log = read(root, board.tasks[TASK].gate.log);
  assert.match(board.tasks[TASK].gate.summary, /pass=2 fail=0/, `the gate log says:\n${log}`);
  if (/main-skipped\.log$/.test(board.tasks[TASK].gate.log)) {
    assert.match(log, /^skipped:/m);
    assert.match(log, /gated tree:\s+[0-9a-f]{40}/);
    assert.match(log, /merged tree:\s+[0-9a-f]{40}/);
  } else {
    assert.match(log.split('\n')[1], /^tree: [0-9a-f]{40} on main$/);
  }
});

test('an APPROVE from a worktree without the candidate is refused, not landed', () => {
  const { root } = fixture({ reviewerBasedOnCandidate: false });
  const result = submit(root, 'reviewer');

  assert.notEqual(result.status, 0, 'the submit was refused');
  assert.match(`${result.stdout}${result.stderr}`, /does not contain the candidate/);
  const board = JSON.parse(read(root, 'loop/state/board.json'));
  assert.equal(board.tasks[TASK].state, 'REVIEW', 'nothing moved');
});
