/**
 * Main's rule of 2026-12-07 20:16: an objection may not be left OPEN on a task that is DONE.
 *
 * It exists because seven objections sat OPEN and minor on tasks already DONE (T-013 O-8/O-9/O-10, T-014
 * O-14/O-15, T-015 O-7, T-016 O-4), and the role that owns closing them only acts in PLAN_REVIEW or REVIEW,
 * so at DONE they were unclosable for good. Two of the seven were real work; five were only bookkeeping.
 *
 * The rule: at the approval that would close a round, every objection is RESOLVED with its proof or CARRIED
 * with a literal line "Carried by: T-0NN" naming a task on the board. The orchestrator refuses an approval
 * while any objection is OPEN, minor or not, and refuses a CARRIED one whose named task is not on the board,
 * so a carry cannot point at nothing the way T-013's D-009 once pointed at a RUN-003 that does not exist.
 * `verify` reports CARRIED as work belonging to the named task, and fails a DONE task with an OPEN objection
 * instead of passing quietly.
 *
 * The repository in each test is a real one and the orchestrator is the file that ships, for the reason
 * orchestrator-approve.test.mjs gives: a pure function would test the rule and not the wiring that refuses.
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
const CARRY_TARGET = 'T-2';
const ARCHITECT = 'architect@territory-frontier.local';
const REVIEWER = 'reviewer@territory-frontier.local';
const ORCHESTRATOR_ID = 'orchestrator@territory-frontier.local';

const ACCEPTANCE = ['# Acceptance - T-1', '', '- [ ] The first thing is true.', ''].join('\n');
const ACCEPTANCE_TICKED = ACCEPTANCE.replace(/- \[ \]/g, '- [x]');

const REVIEW = [
  '# R-1 - T-1, round 1: APPROVE',
  '',
  'Verdict: APPROVE',
  '',
  'Evidence: I ran the gate in my worktree and read the candidate diff, and I set every objection on this',
  'task to a status the orchestrator can check: a proof where there is one, a named task where there is not.',
  '',
].join('\n');

const CANDIDATE_TEST = [
  "import test from 'node:test';",
  "import assert from 'node:assert/strict';",
  '',
  "test('the candidate runs', () => { assert.equal(1 + 1, 2); });",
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

/** An objection file in the form the loop parses, with the status the test needs. */
function objection({ name, status, severity = 'minor', carriedBy = null, response = false }) {
  const lines = [
    `# ${name} - a finding`,
    '',
    `Status: ${status}`,
    'Raised by: reviewer',
    'Round: 1',
    'Target: code',
    `Severity: ${severity}`,
    '',
    'Reason: the number is read from the wrong place.',
    '',
    'Evidence: `src/thing.mjs:1` reads it once, after the step.',
    '',
    'Proposed fix: read it before the step and assert on both.',
    '',
  ];
  if (carriedBy) lines.push(`Carried by: ${carriedBy}`, '');
  if (response) lines.push('## Architect response', '', 'Fixed in the candidate.', '');
  return lines.join('\n');
}

/**
 * A repository at the moment before a code-round approve, with the objections the test needs already in the
 * reviewer's worktree, and optionally a second task on the board to carry one to.
 */
function fixture({ objections = [], carryTargetOnBoard = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'objections-register-'));
  git(root, ['init', '-q', '-b', 'main']);
  git(root, ['config', 'user.name', 'orchestrator']);
  git(root, ['config', 'user.email', ORCHESTRATOR_ID]);
  git(root, ['config', 'commit.gpgsign', 'false']);

  fs.mkdirSync(path.join(root, 'loop/lib'), { recursive: true });
  fs.copyFileSync(ORCHESTRATOR, path.join(root, 'loop/orchestrator.mjs'));
  for (const file of fs.readdirSync(LIB)) fs.copyFileSync(path.join(LIB, file), path.join(root, 'loop/lib', file));

  // The real repository ignores the role worktrees, and the gate refuses a dirty tree, so a fixture without
  // this cannot reach the gate at all: it sees `.worktrees/reviewer/` as untracked in the root.
  write(root, '.gitignore', '.worktrees/\n');
  write(root, 'loop/config.json', `${JSON.stringify(CONFIG, null, 2)}\n`);
  write(root, 'loop/state/locks.json', `${JSON.stringify({ holder: null, task: null, acquiredAt: null, expiresAt: null }, null, 2)}\n`);
  write(root, `loop/tasks/${TASK}/task.md`, '# T-1\n\nA task the loop can approve.\n');
  write(root, `loop/tasks/${TASK}/acceptance.md`, ACCEPTANCE);
  write(root, `loop/tasks/${TASK}/plan.md`, '# Plan\n\nThe plan.\n');
  commit(root, 'the repository the loop runs in', ORCHESTRATOR_ID);

  git(root, ['checkout', '-q', '-b', 'candidate']);
  write(root, 'src/thing.mjs', 'export const thing = 1;\n');
  write(root, 'tests/unit/thing.test.mjs', CANDIDATE_TEST);
  const candidate = commit(root, 'the candidate code', ARCHITECT);
  git(root, ['checkout', '-q', 'main']);

  const tasks = {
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
  };
  if (carryTargetOnBoard) {
    tasks[CARRY_TARGET] = {
      id: CARRY_TARGET, state: 'PLAN', round: 0, returnTo: null, candidate: null, gate: null, history: [],
    };
    write(root, `loop/tasks/${CARRY_TARGET}/task.md`, '# T-2\n\nThe task that carries the work.\n');
  }
  write(root, 'loop/state/board.json', `${JSON.stringify({ version: 1, run: 'RUN-TEST', tasks }, null, 2)}\n`);
  commit(root, 'the board at REVIEW', ORCHESTRATOR_ID);

  const wt = path.join(root, '.worktrees/reviewer');
  git(root, ['worktree', 'add', '-q', '-b', 'agent/reviewer', '.worktrees/reviewer', candidate]);
  write(wt, `loop/tasks/${TASK}/reviews/R-1.md`, REVIEW);
  write(wt, `loop/tasks/${TASK}/acceptance.md`, ACCEPTANCE_TICKED);
  for (const o of objections) write(wt, `loop/tasks/${TASK}/objections/${o.name}-a-finding.md`, objection(o));
  write(wt, 'tests/adversarial/extra.test.mjs', "import test from 'node:test';\nimport assert from 'node:assert/strict';\ntest('a boundary the reviewer pins', () => { assert.equal(1 + 1, 2); });\n");
  commit(wt, 'the review and its objections', REVIEWER);

  return { root, wt, candidate };
}

const run = (root, args) => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.NODE_OPTIONS;
  return spawnSync(process.execPath, [path.join(root, 'loop/orchestrator.mjs'), ...args], { cwd: root, encoding: 'utf8', env });
};

const submit = (root) => run(root, ['submit', 'reviewer', '--message', 'Approved on the evidence in the review.']);
const verify = (root) => run(root, ['verify', TASK]);

test('a minor OPEN objection blocks the approve, which is the hole the seven fell through', () => {
  const { root } = fixture({ objections: [{ name: 'O-1', status: 'OPEN', severity: 'minor' }] });
  const result = submit(root);

  assert.notEqual(result.status, 0, 'the submit was refused');
  assert.match(`${result.stdout}${result.stderr}`, /OPEN, minor or not/);
  assert.equal(JSON.parse(read(root, 'loop/state/board.json')).tasks[TASK].state, 'REVIEW', 'nothing moved');
});

test('a RESOLVED objection lets the same approve land, so the rule refuses only what is unclosed', () => {
  const { root } = fixture({ objections: [{ name: 'O-1', status: 'RESOLVED', severity: 'minor', response: true }] });
  const result = submit(root);

  assert.equal(result.status, 0, `submit failed:\n${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /reviewer: REVIEW -> DONE/);
});

test('a CARRIED objection naming a task that is not on the board is refused', () => {
  const { root } = fixture({
    objections: [{ name: 'O-1', status: 'CARRIED', severity: 'minor', carriedBy: 'T-999', response: true }],
  });
  const result = submit(root);

  assert.notEqual(result.status, 0, 'the submit was refused');
  assert.match(`${result.stdout}${result.stderr}`, /must name a task that is on the board/);
  assert.equal(JSON.parse(read(root, 'loop/state/board.json')).tasks[TASK].state, 'REVIEW', 'nothing moved');
});

test('a CARRIED objection naming a board task lands, and verify reports it as that task\'s work', () => {
  const { root } = fixture({
    carryTargetOnBoard: true,
    objections: [{ name: 'O-1', status: 'CARRIED', severity: 'minor', carriedBy: CARRY_TARGET, response: true }],
  });
  const result = submit(root);
  assert.equal(result.status, 0, `submit failed:\n${result.stdout}\n${result.stderr}`);

  const done = verify(root);
  assert.equal(done.status, 0, `verify failed:\n${done.stdout}\n${done.stderr}`);
  assert.match(done.stdout, new RegExp(`carried: .*O-1.* -> ${CARRY_TARGET}`), 'the carry is reported as the named task\'s work');
});

test('verify fails a DONE task that carries an OPEN objection instead of passing quietly', () => {
  const { root } = fixture({ objections: [{ name: 'O-1', status: 'RESOLVED', severity: 'minor', response: true }] });
  assert.equal(submit(root).status, 0, 'the task reached DONE');

  // An objection raised after the approval, or one the approval left alone, on a task that is now DONE.
  write(root, `loop/tasks/${TASK}/objections/O-9-a-late-finding.md`, objection({ name: 'O-9', status: 'OPEN', severity: 'minor' }));
  const done = verify(root);

  assert.equal(done.status, 1, 'verify refused it');
  assert.match(done.stdout, /open objections on a DONE task/);
  assert.match(done.stdout, /O-9-a-late-finding\.md/);
});
