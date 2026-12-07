/**
 * T-012's landing hole, pinned: a review lands its own tests and its acceptance ticks, not only its
 * prose. Before this, the integration branch read 0/5 with four criteria verified, and a branch
 * rebuilt from it had lost the reviewer's tests without saying so.
 *
 * The copy runs against a real repository here, because the thing that was wrong was which paths
 * moved between two commits, not the shape of a return value.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import {
  acceptanceLandingRefusal,
  gateLogHeader,
  landReviewArtifacts,
  reviewLandingPaths,
} from '../../loop/lib/review-landing.mjs';

const gitIn = (cwd) => (args) => {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 });
  } catch (err) {
    return { failed: true, out: `${err.stdout || ''}${err.stderr || ''}` };
  }
};

const write = (root, rel, text) => {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
};

const read = (root, rel) => (fs.existsSync(path.join(root, rel)) ? fs.readFileSync(path.join(root, rel), 'utf8') : null);

const ACCEPTANCE = [
  '# Acceptance - T-1',
  '',
  '- [ ] The first thing is true.',
  '- [ ] The second thing is true.',
  '- [ ] The third thing is true.',
  '',
  'Checked by hand, not by the gate.',
  '',
].join('\n');

/** A repository on `main` with a task, an acceptance file and one existing adversarial test. */
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'review-landing-'));
  const git = gitIn(root);
  git(['init', '-q', '-b', 'main']);
  write(root, 'loop/tasks/T-1/acceptance.md', ACCEPTANCE);
  write(root, 'loop/tasks/T-1/task.md', '# T-1\n');
  write(root, 'tests/adversarial/existing.test.mjs', 'export const existing = true;\n');
  git(['add', '-A']);
  git(['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'base']);
  return { root, git };
}

/** The reviewer's commit: its own adversarial test, two ticks, and the review prose. */
function reviewerCommit(root, git, { acceptance = null } = {}) {
  git(['checkout', '-q', '-b', 'agent/reviewer']);
  write(root, 'tests/adversarial/army-combat-boundaries.test.mjs', "import test from 'node:test';\ntest('a boundary', () => {});\n");
  write(root, 'loop/tasks/T-1/reviews/R-1.md', '# R-1\n\nVerdict: REJECT\n');
  write(root, 'loop/tasks/T-1/objections/O-1-something.md', 'Status: OPEN\n\n## Reason\n\nbecause\n\n## Proposed fix\n\nthis\n');
  const ticked = acceptance
    ?? ACCEPTANCE.replace('- [ ] The first thing is true.', '- [x] The first thing is true.')
      .replace('- [ ] The second thing is true.', '- [x] The second thing is true.');
  write(root, 'loop/tasks/T-1/acceptance.md', ticked);
  git(['add', '-A']);
  git(['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'review']);
  const head = git(['rev-parse', 'HEAD']).trim();
  git(['checkout', '-q', 'main']);
  return head;
}

const land = (root, head, candidateLanded = false) => landReviewArtifacts({
  taskId: 'T-1',
  head,
  git: gitIn(root),
  readText: (rel) => read(root, rel),
  writeText: (rel, text) => write(root, rel, text),
  candidateLanded,
});

const TICKED = ACCEPTANCE
  .replace('- [ ] The first thing is true.', '- [x] The first thing is true.')
  .replace('- [ ] The second thing is true.', '- [x] The second thing is true.');

test('a review contributes its prose, its objections, its acceptance file and its tests', () => {
  assert.deepEqual(reviewLandingPaths('T-1'), {
    dirs: ['loop/tasks/T-1/reviews', 'loop/tasks/T-1/objections'],
    tests: 'tests/adversarial',
    archive: 'loop/tasks/T-1/reviewer-tests',
    acceptance: 'loop/tasks/T-1/acceptance.md',
  });
});

test('a landing whose code is on the branch carries the reviewer tests and the ticks, and leaves the criteria words alone', () => {
  const { root, git } = fixture();
  const head = reviewerCommit(root, git);

  const { landed, refusal } = land(root, head, true);

  assert.equal(refusal, null);
  assert.ok(landed.includes('tests/adversarial'), `landed: ${landed.join(', ')}`);
  assert.ok(landed.includes('loop/tasks/T-1/acceptance.md'));
  assert.ok(landed.includes('loop/tasks/T-1/reviews'));
  assert.ok(landed.includes('loop/tasks/T-1/objections'));

  // The reviewer's test is on main, byte for byte, next to the one that was already there.
  const onBranch = git(['show', `${head}:tests/adversarial/army-combat-boundaries.test.mjs`]);
  assert.equal(read(root, 'tests/adversarial/army-combat-boundaries.test.mjs'), onBranch);
  assert.ok(read(root, 'tests/adversarial/existing.test.mjs'));

  // Two criteria ticked, the words untouched, the prose outside them untouched.
  assert.equal(read(root, 'loop/tasks/T-1/acceptance.md'), TICKED);
});

test('a rejected round keeps the reviewer tests in the task record instead of putting unrunnable tests on the branch', () => {
  const { root, git } = fixture();
  const head = reviewerCommit(root, git);

  const { landed, refusal } = land(root, head, false);

  assert.equal(refusal, null);
  // The code these tests exercise is not here, so they must not join the gate's glob.
  assert.equal(landed.includes('tests/adversarial'), false);
  assert.equal(fs.existsSync(path.join(root, 'tests/adversarial/army-combat-boundaries.test.mjs')), false);
  // They are kept, byte for byte, in the task's own record, with a note saying why they are there.
  assert.ok(landed.includes('loop/tasks/T-1/reviewer-tests'), `landed: ${landed.join(', ')}`);
  const onBranch = git(['show', `${head}:tests/adversarial/army-combat-boundaries.test.mjs`]);
  assert.equal(read(root, 'loop/tasks/T-1/reviewer-tests/army-combat-boundaries.test.mjs'), onBranch);
  // The test that was already on the branch is not the review's to archive.
  assert.equal(fs.existsSync(path.join(root, 'loop/tasks/T-1/reviewer-tests/existing.test.mjs')), false);
  assert.match(read(root, 'loop/tasks/T-1/reviewer-tests/README.md'), /until the code lands/);
  // The review and the ticks still land: they are the record of what the reviewer verified.
  assert.equal(read(root, 'loop/tasks/T-1/acceptance.md'), TICKED);
  assert.equal(read(root, 'loop/tasks/T-1/reviews/R-1.md'), '# R-1\n\nVerdict: REJECT\n');
});

test('a review that rewords a criterion is refused instead of landed', () => {
  const { root, git } = fixture();
  const reworded = ACCEPTANCE.replace('- [ ] The third thing is true.', '- [ ] The third thing is true enough.');
  const head = reviewerCommit(root, git, { acceptance: reworded });

  const { refusal } = land(root, head);

  assert.match(String(refusal), /criterion 3 reworded/);
  assert.equal(read(root, 'loop/tasks/T-1/acceptance.md'), ACCEPTANCE);
});

test('a tick is not a difference, and anything else in the file is', () => {
  const ticked = ACCEPTANCE.replace('- [ ] The second thing is true.', '- [x] The second thing is true.');
  assert.equal(acceptanceLandingRefusal(ACCEPTANCE, ticked), null);
  // The first landing may be the one that brings the file at all.
  assert.equal(acceptanceLandingRefusal('', ACCEPTANCE), null);
  assert.match(String(acceptanceLandingRefusal(ACCEPTANCE, `${ACCEPTANCE}\nA fourth thing.\n`)), /text outside the criteria changed/);
  assert.match(
    String(acceptanceLandingRefusal(ACCEPTANCE, ACCEPTANCE.replace('The first thing', 'The only thing'))),
    /criterion 1 reworded/,
  );
});

test('the gate log names the tree it ran on, before the output', () => {
  const header = gateLogHeader({
    command: 'node',
    args: ['--test', '"tests/**/*.test.mjs"'],
    cwd: '/work/.worktrees/architect',
    sha: 'ffabf5e0d0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0',
    branch: 'agent/architect',
  });
  const lines = header.split('\n');
  assert.equal(lines[0], '$ node --test "tests/**/*.test.mjs"    (cwd: /work/.worktrees/architect)');
  assert.equal(lines[1], 'tree: ffabf5e0d0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0 on agent/architect');
  assert.equal(lines[2], '');
  // A tree the orchestrator could not read is named as unknown rather than left blank.
  assert.match(gateLogHeader({ command: 'node', args: [], cwd: '/w' }).split('\n')[1], /\(unknown commit\) on \(unknown branch\)/);
});
