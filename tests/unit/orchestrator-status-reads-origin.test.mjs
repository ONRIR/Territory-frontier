/**
 * The board a reader sees must be the board origin holds.
 *
 * On 2026-12-08 the architect read `status` in a worktree that predated T-018's landing and saw the task in REVIEW
 * when origin/main had said DONE since 08:09; it held its turn on a state that had already finished. Every landing
 * makes every other checkout stale by construction, so the fix is not "remember to pull": `status` and `next` now
 * make the same `syncFromOrigin()` call the turn path makes, and `status` prints which board it read.
 *
 * This fixture is that case and nothing else: a clone whose local board says REVIEW, an origin whose board says DONE.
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
const ID = 'orchestrator@territory-frontier.local';

const git = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 });
const write = (root, rel, text) => {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
};
const commit = (cwd, message) => {
  git(cwd, ['add', '-A']);
  git(cwd, ['-c', 'user.name=test', '-c', `user.email=${ID}`, '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', message]);
  return git(cwd, ['rev-parse', 'HEAD']).trim();
};

const CONFIG = {
  version: 1,
  integrationBranch: 'main',
  run: 'RUN-TEST',
  maxRounds: 4,
  gate: { command: 'node', args: ['-e', ''], timeoutSeconds: 30 },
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

const board = (state) => `${JSON.stringify({
  version: 1,
  run: 'RUN-TEST',
  tasks: {
    [TASK]: {
      id: TASK,
      state,
      round: 1,
      returnTo: null,
      candidate: null,
      reviewBase: null,
      gate: { status: 'PASS', at: '2026-12-08T00:00:00.000Z', log: null, summary: 'pass=1 fail=0' },
      history: [],
    },
  },
}, null, 2)}\n`;

/** A bare origin, a checkout that pushes the landing, and a clone left behind on the older board. */
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orchestrator-status-'));
  const origin = path.join(root, 'origin.git');
  git(root, ['init', '-q', '--bare', '-b', 'main', origin]);

  const work = path.join(root, 'work');
  git(root, ['init', '-q', '-b', 'main', work]);
  git(work, ['config', 'user.name', 'orchestrator']);
  git(work, ['config', 'user.email', ID]);
  git(work, ['config', 'commit.gpgsign', 'false']);
  fs.mkdirSync(path.join(work, 'loop/lib'), { recursive: true });
  fs.copyFileSync(ORCHESTRATOR, path.join(work, 'loop/orchestrator.mjs'));
  for (const file of fs.readdirSync(LIB)) fs.copyFileSync(path.join(LIB, file), path.join(work, 'loop/lib', file));
  write(work, '.gitignore', '.worktrees/\nnode_modules/\n');
  write(work, 'loop/config.json', `${JSON.stringify(CONFIG, null, 2)}\n`);
  write(work, 'loop/state/locks.json', `${JSON.stringify({ holder: null, task: null, acquiredAt: null, expiresAt: null }, null, 2)}\n`);
  write(work, `loop/tasks/${TASK}/task.md`, '# T-1\n\nA task.\n');
  write(work, `loop/tasks/${TASK}/acceptance.md`, '# Acceptance - T-1\n\n- [ ] The thing is true.\n');
  write(work, 'loop/state/board.json', board('REVIEW'));
  commit(work, 'the board at REVIEW');
  git(work, ['remote', 'add', 'origin', origin]);
  git(work, ['push', '-q', '-u', 'origin', 'main']);

  // The clone the reader is standing in: its own board says REVIEW, because it was cloned before the landing.
  const stale = path.join(root, 'stale');
  git(root, ['clone', '-q', origin, stale]);
  git(stale, ['config', 'user.name', 'orchestrator']);
  git(stale, ['config', 'user.email', ID]);
  git(stale, ['config', 'commit.gpgsign', 'false']);

  // The landing: origin's board now says DONE, and the stale clone has not been told.
  write(work, 'loop/state/board.json', board('DONE'));
  commit(work, 'the landing: REVIEW -> DONE');
  git(work, ['push', '-q', 'origin', 'main']);

  return { stale, localBoard: fs.readFileSync(path.join(stale, 'loop/state/board.json'), 'utf8') };
}

const run = (cwd, args) => spawnSync(process.execPath, [path.join(cwd, 'loop/orchestrator.mjs'), ...args], { cwd, encoding: 'utf8', timeout: 60000 });

test('status reports the board origin holds, not the one this checkout was cloned with', () => {
  const { stale, localBoard } = fixture();
  assert.match(localBoard, /"REVIEW"/, 'the fixture did not leave the clone on the older board');

  const result = run(stale, ['status']);
  assert.equal(result.status, 0, `status failed: ${result.stderr}`);
  assert.match(result.stdout, new RegExp(`${TASK}-?[^\\n]*DONE|${TASK}[^\\n]*DONE`),
    `status still reports the stale board:\n${result.stdout}`);
  assert.doesNotMatch(result.stdout, /T-1\s+REVIEW/, `status still says REVIEW:\n${result.stdout}`);
  assert.match(result.stdout, /board read from: origin\/main @ [0-9a-f]{10}/,
    `status does not say which board it read:\n${result.stdout}`);
});

test('next names no turn from the stale board either', () => {
  const { stale } = fixture();
  const result = run(stale, ['next']);
  const said = `${result.stdout}${result.stderr}`;
  // With origin's board read, the only task is DONE, so `next` refuses with its own message rather than handing a
  // finished task to the reviewer. Either shape is a pass as long as it is not a reviewer turn off the stale board.
  assert.doesNotMatch(said, /role=reviewer/, `next still hands a DONE task to the reviewer:\n${said}`);
  if (result.status === 0) {
    assert.match(said, /role=architect|role=none/, `next named something unexpected:\n${said}`);
  } else {
    assert.match(said, /Every task is DONE or ESCALATED/, `next failed for an unrelated reason:\n${said}`);
  }
});
