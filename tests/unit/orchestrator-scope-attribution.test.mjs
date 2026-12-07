/**
 * A-042 (the operator, 2026-12-07 19:39): the submit's scope check is per commit and per agent.
 *
 * The check used to read the round's whole diff and refuse any excluded path anywhere in it. That refuses
 * the reviewer's own work the moment a reviewer commit reaches the round's branch by merge, which is every
 * round: `5f8b882` and `0e9104e` were refused to the architect for existing on the branch, not for being
 * the architect's. The operator's rule, in his words: a commit touching `tests/adversarial/**` "is refused
 * if the orchestrator recorded the architect as the agent that made it, and allowed if it recorded the
 * reviewer", and the check "must key on the orchestrator's own record of which agent ran the commit, never
 * on the git author field".
 *
 * This file proves both directions against a real repository, and proves the author field cannot move the
 * answer either way: the commit that must pass carries the architect's author string and the commit that
 * must be refused carries the reviewer's.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { netExcludedEdits, ownExcludedEdits, scopeViolations } from '../../loop/lib/scope-attribution.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ORCHESTRATOR = path.join(REPO, 'loop/orchestrator.mjs');

const ARCHITECT_EXCLUDE = ['tests/adversarial/**'];
const ACCEPTANCE = /^loop\/tasks\/[^/]+\/acceptance\.md$/;

/* ---------------------------------------------------------------- the rule, as pure decisions */

test('an architect commit under tests/adversarial is refused with the message the check gives today', () => {
  const files = [{ status: 'M', file: 'tests/adversarial/architect.test.mjs' }];
  const bad = scopeViolations({
    role: 'architect',
    files,
    include: ['src/**', 'tests/unit/**'],
    exclude: ARCHITECT_EXCLUDE,
    protectedPaths: ['docs/design/**'],
    acceptance: ACCEPTANCE,
  });
  assert.deepEqual(bad, ['tests/adversarial/architect.test.mjs   (excluded for architect)']);
  // The wrapper that turns those lines into the refusal is unchanged: the same words the role saw before
  // A-042, so a refusal still reads the way it always did.
  const source = fs.readFileSync(ORCHESTRATOR, 'utf8');
  assert.match(source, /die\(`Refused: \$\{role\} may not change these files:/);
});

test('the same path is allowed when it came in from the other side by merge', () => {
  const files = [{ status: 'A', file: 'tests/adversarial/reviewer.test.mjs' }];
  const bad = scopeViolations({
    role: 'architect',
    files,
    include: ['src/**'],
    exclude: ARCHITECT_EXCLUDE,
    protectedPaths: [],
    acceptance: ACCEPTANCE,
    foreignOnly: new Set(['tests/adversarial/reviewer.test.mjs']),
  });
  assert.deepEqual(bad, []);
});

test('a path both sides touched is still the architect\'s own, so it is still refused', () => {
  const commits = [
    { sha: 'aaaa111', files: ['tests/adversarial/shared.test.mjs'], foreign: true },
    { sha: 'bbbb222', files: ['tests/adversarial/shared.test.mjs'], foreign: false },
  ];
  const own = ownExcludedEdits({ commits, exclude: ARCHITECT_EXCLUDE });
  assert.deepEqual(own, [{ sha: 'bbbb222', files: ['tests/adversarial/shared.test.mjs'] }]);
});

test('the rule never reads an author field: only the orchestrator\'s record decides', () => {
  const author = 'reviewer@territory-frontier.local';
  const merged = ownExcludedEdits({
    commits: [{ sha: 'cccc333', files: ['tests/adversarial/x.test.mjs'], foreign: true, author }],
    exclude: ARCHITECT_EXCLUDE,
  });
  const own = ownExcludedEdits({
    commits: [{ sha: 'dddd444', files: ['tests/adversarial/x.test.mjs'], foreign: false, author }],
    exclude: ARCHITECT_EXCLUDE,
  });
  assert.deepEqual(merged, []);
  assert.deepEqual(own, [{ sha: 'dddd444', files: ['tests/adversarial/x.test.mjs'] }]);
});

/* ------------------------------------------------- both directions against a real repository */

/** A scratch repository with a main, a reviewer branch and an architect branch. */
function scratchRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-scope-'));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'orchestrator');
  git('config', 'user.email', 'orchestrator@territory-frontier.local');
  git('config', 'commit.gpgsign', 'false');
  fs.writeFileSync(path.join(dir, 'src.mjs'), 'export const a = 1;\n');
  git('add', '.');
  git('commit', '-q', '-m', 'base');
  return { dir, git };
}

/** The reviewer's commit under tests/adversarial, authored as the architect on purpose. */
function reviewerCommit(git, dir) {
  git('checkout', '-q', '-b', 'agent/reviewer');
  fs.mkdirSync(path.join(dir, 'tests/adversarial'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'tests/adversarial/reviewer.test.mjs'), '// the reviewer test\n');
  git('add', '.');
  git('commit', '-q', '--author=Architect & Lead Developer <architect@territory-frontier.local>',
    '-m', 'review: the reviewer own test');
  return git('rev-parse', 'HEAD');
}

/** Mirror of the orchestrator's attribution: a commit is foreign when the other side's branch holds it. */
function attribute(dir, commits) {
  const reachable = (sha, ref) => {
    try {
      execFileSync('git', ['merge-base', '--is-ancestor', sha, ref], { cwd: dir, encoding: 'utf8' });
      return true;
    } catch { return false; }
  };
  return commits.map((c) => ({ ...c, foreign: reachable(c.sha, 'main') || reachable(c.sha, 'agent/reviewer') }));
}

const filesOf = (dir, sha) => execFileSync('git', ['diff-tree', '--no-commit-id', '--name-only', '-r', sha],
  { cwd: dir, encoding: 'utf8' }).split('\n').filter(Boolean);

test('direction 1: the reviewer commit under tests/adversarial/** submits through the architect branch', () => {
  const { dir, git } = scratchRepo();
  const reviewerSha = reviewerCommit(git, dir);
  git('checkout', '-q', '-b', 'agent/architect', 'main');
  git('merge', '-q', '--no-edit', 'agent/reviewer');
  const range = git('rev-list', 'main..HEAD').split('\n').filter(Boolean);
  const commits = attribute(dir, range.map((sha) => ({ sha, files: filesOf(dir, sha) })));
  assert.ok(commits.some((c) => c.sha === reviewerSha && c.foreign), 'the merged reviewer commit is foreign');
  const own = ownExcludedEdits({ commits, exclude: ARCHITECT_EXCLUDE });
  assert.deepEqual(own, [], 'no commit of the architect own touches an excluded path');
  const bad = scopeViolations({
    role: 'architect',
    files: filesOf(dir, reviewerSha).map((file) => ({ status: 'A', file })),
    include: ['src/**'],
    exclude: ARCHITECT_EXCLUDE,
    protectedPaths: [],
    acceptance: ACCEPTANCE,
    foreignOnly: new Set(['tests/adversarial/reviewer.test.mjs']),
  });
  assert.deepEqual(bad, [], 'the reviewer test is allowed on the architect branch');
});

test('direction 2: a commit under that path recorded as the architect own is refused, even naming the reviewer', () => {
  const { dir, git } = scratchRepo();
  reviewerCommit(git, dir);
  git('checkout', '-q', '-b', 'agent/architect', 'main');
  git('merge', '-q', '--no-edit', 'agent/reviewer');
  fs.writeFileSync(path.join(dir, 'tests/adversarial/architect.test.mjs'), '// not the architect to write\n');
  git('add', '.');
  git('commit', '-q', '--author=Reviewer & QA Engineer <reviewer@territory-frontier.local>',
    '-m', 'architect: an excluded file, signed as the reviewer');
  const ownSha = git('rev-parse', 'HEAD');
  assert.equal(git('log', '-1', '--format=%ae'), 'reviewer@territory-frontier.local', 'the author field is spoofed');

  const range = git('rev-list', 'main..HEAD').split('\n').filter(Boolean);
  const commits = attribute(dir, range.map((sha) => ({ sha, files: filesOf(dir, sha) })));
  const own = ownExcludedEdits({ commits, exclude: ARCHITECT_EXCLUDE });
  assert.deepEqual(own, [{ sha: ownSha, files: ['tests/adversarial/architect.test.mjs'] }]);

  const ownTouched = new Set(own.flatMap((e) => e.files));
  const foreignOnly = new Set(commits.filter((c) => c.foreign).flatMap((c) => c.files)
    .filter((file) => !ownTouched.has(file)));
  const bad = scopeViolations({
    role: 'architect',
    files: [{ status: 'A', file: 'tests/adversarial/architect.test.mjs' }],
    include: ['src/**'],
    exclude: ARCHITECT_EXCLUDE,
    protectedPaths: [],
    acceptance: ACCEPTANCE,
    foreignOnly,
  });
  assert.deepEqual(bad, ['tests/adversarial/architect.test.mjs   (excluded for architect)'],
    'the spoofed author string does not save it: the orchestrator record says the architect made the commit');
});

/* ------------------------------------- the net rule: what survives at the tip, not what the log says */

/** Read a file at a revision, or null when it is not there. */
const reader = (dir) => (rev, file) => {
  try {
    return execFileSync('git', ['show', `${rev}:${file}`], { cwd: dir, encoding: 'utf8' });
  } catch { return null; }
};

/** A repo whose base already carries the reviewer's test file, so the architect has something to edit. */
function repoWithReviewerFile(lines) {
  const { dir, git } = scratchRepo();
  fs.mkdirSync(path.join(dir, 'tests/adversarial'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'tests/adversarial/t.test.mjs'), lines.join('\n') + '\n');
  git('add', '.');
  git('commit', '-q', '--author=Reviewer & QA Engineer <reviewer@territory-frontier.local>', '-m', 'review: the file');
  const base = git('rev-parse', 'HEAD');
  git('checkout', '-q', '-b', 'agent/architect');
  return { dir, git, base };
}

const writeLines = (dir, lines) => fs.writeFileSync(path.join(dir, 'tests/adversarial/t.test.mjs'), lines.join('\n') + '\n');

test('net rule: a commit that adds and a later one that takes the same lines out again passes', () => {
  const { dir, git, base } = repoWithReviewerFile(['const a = 1;', 'const b = 2;']);
  writeLines(dir, ['const a = 1;', 'const b = 2;', '// architect: three lines', '// more', '// and more']);
  git('add', '.');
  git('commit', '-q', '-m', 'architect: an edit to the reviewer file');
  writeLines(dir, ['const a = 1;', 'const b = 2;']);
  git('add', '.');
  git('commit', '-q', '-m', 'architect: the file goes back to the reviewer');
  const commits = git('rev-list', '--reverse', `${base}..HEAD`).split('\n').filter(Boolean)
    .map((sha) => ({ sha, files: filesOf(dir, sha), foreign: false }));
  const surviving = netExcludedEdits({
    role: 'architect',
    files: [{ file: 'tests/adversarial/t.test.mjs' }],
    commits,
    base,
    exclude: ARCHITECT_EXCLUDE,
    read: reader(dir),
  });
  assert.deepEqual(surviving, [], 'the net is empty, so nothing of the architect\'s survives in the file');
});

test('net rule: a partial revert is still refused, because one line of the architect\'s survives', () => {
  const { dir, git, base } = repoWithReviewerFile(['const a = 1;', 'const b = 2;']);
  writeLines(dir, ['const a = 1;', 'const b = 2;', '// architect: three lines', '// more', '// and more']);
  git('add', '.');
  git('commit', '-q', '-m', 'architect: an edit to the reviewer file');
  writeLines(dir, ['const a = 1;', 'const b = 2;', '// more']);
  git('add', '.');
  git('commit', '-q', '-m', 'architect: most of it goes back');
  const commits = git('rev-list', '--reverse', `${base}..HEAD`).split('\n').filter(Boolean)
    .map((sha) => ({ sha, files: filesOf(dir, sha), foreign: false }));
  const surviving = netExcludedEdits({
    role: 'architect',
    files: [{ file: 'tests/adversarial/t.test.mjs' }],
    commits,
    base,
    exclude: ARCHITECT_EXCLUDE,
    read: reader(dir),
  });
  assert.equal(surviving.length, 1, 'the surviving line is refused');
  assert.equal(surviving[0].file, 'tests/adversarial/t.test.mjs');
  const bad = scopeViolations({
    role: 'architect',
    files: [{ status: 'M', file: 'tests/adversarial/t.test.mjs' }],
    include: ['src/**'],
    exclude: ARCHITECT_EXCLUDE,
    protectedPaths: [],
    acceptance: ACCEPTANCE,
    cleared: new Set(),
  });
  assert.deepEqual(bad, ['tests/adversarial/t.test.mjs   (excluded for architect)']);
});
