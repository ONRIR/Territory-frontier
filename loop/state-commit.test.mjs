/**
 * A-123: the state commit goes to the integration branch by name, whatever this checkout has checked out.
 *
 * The incident: three submits were refused on 2026-12-09 because a checkout that was not standing on `loop/main`
 * committed loop state to the branch it was standing on, so the two boards disagreed and neither side could see why.
 * These tests run against a throwaway repository, not the loop's own, so they can move branches around freely.
 *
 * Run: `node --test loop/state-commit.test.mjs`. `turn` runs it with the turn-order tests before it takes the lock.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { commitStateTo, currentBranch } from './lib/state-commit.mjs';

const git = (root, ...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

/** A repository with `loop/state/board.json` committed on `loop/main`, plus an `other` branch to stand on. */
function repo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'state-commit-'));
  git(root, 'init', '-q');
  git(root, 'config', 'user.name', 'test');
  git(root, 'config', 'user.email', 'test@example.invalid');
  git(root, 'config', 'commit.gpgsign', 'false');
  fs.mkdirSync(path.join(root, 'loop/state'), { recursive: true });
  fs.writeFileSync(path.join(root, 'loop/state/board.json'), '{"turn":0}\n');
  fs.writeFileSync(path.join(root, 'loop/state/old.json'), '{"gone":true}\n');
  fs.writeFileSync(path.join(root, 'README.md'), 'not state\n');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'base');
  git(root, 'branch', '-M', 'loop/main');
  git(root, 'branch', 'other');
  return root;
}

const write = (root, rel, body) => fs.writeFileSync(path.join(root, rel), body);
const show = (root, ref, rel) => git(root, 'show', `${ref}:${rel}`);

test('A-123: the commit lands on the named branch while the checkout stands on another', () => {
  const root = repo();
  git(root, 'checkout', '-q', 'other');
  write(root, 'loop/state/board.json', '{"turn":1}\n');

  const r = commitStateTo({ root, branch: 'loop/main', message: 'state: the turn moved' });

  assert.equal(r.committed, true);
  assert.equal(r.elsewhere, 'other');
  assert.equal(git(root, 'log', '-1', '--format=%s', 'loop/main'), 'state: the turn moved');
  assert.equal(show(root, 'loop/main', 'loop/state/board.json'), '{"turn":1}');
  // The branch it was standing on did not move, and still has the old state.
  assert.equal(git(root, 'log', '-1', '--format=%s', 'other'), 'base');
  assert.equal(show(root, 'other', 'loop/state/board.json'), '{"turn":0}');
  assert.equal(currentBranch(root), 'other');
});

test('A-123: standing on the branch leaves the checkout clean, not staged or dirty', () => {
  const root = repo();
  write(root, 'loop/state/board.json', '{"turn":2}\n');

  const r = commitStateTo({ root, branch: 'loop/main', message: 'state: clean' });

  assert.equal(r.committed, true);
  assert.equal(r.elsewhere, null);
  assert.equal(git(root, 'status', '--porcelain'), '');
  assert.equal(show(root, 'HEAD', 'loop/state/board.json'), '{"turn":2}');
});

test('A-123: nothing changed is not a commit, and the tip does not move', () => {
  const root = repo();
  const before = git(root, 'rev-parse', 'loop/main');

  const r = commitStateTo({ root, branch: 'loop/main', message: 'state: nothing' });

  assert.equal(r.committed, false);
  assert.equal(git(root, 'rev-parse', 'loop/main'), before);
});

test('A-123: each state commit is the parent of the next', () => {
  const root = repo();
  write(root, 'loop/state/board.json', '{"turn":3}\n');
  const first = commitStateTo({ root, branch: 'loop/main', message: 'state: first' }).commit;
  write(root, 'loop/state/board.json', '{"turn":4}\n');
  const second = commitStateTo({ root, branch: 'loop/main', message: 'state: second' }).commit;

  assert.equal(git(root, 'rev-parse', `${second}^`), first);
  assert.equal(git(root, 'log', '--format=%s', '-2', 'loop/main').split('\n').join('|'), 'state: second|state: first');
});

test('A-123: a state file removed from the working tree is removed from the branch', () => {
  const root = repo();
  fs.unlinkSync(path.join(root, 'loop/state/old.json'));

  commitStateTo({ root, branch: 'loop/main', message: 'state: old.json is gone' });

  assert.equal(git(root, 'ls-tree', '--name-only', 'loop/main', 'loop/state/').split('\n').includes('loop/state/old.json'), false);
  assert.equal(git(root, 'ls-tree', '--name-only', 'loop/main', 'loop/state/'), 'loop/state/board.json');
});

test('A-123: the commit carries only the paths it was given', () => {
  const root = repo();
  write(root, 'loop/state/board.json', '{"turn":5}\n');
  write(root, 'README.md', 'changed, but not state\n');

  commitStateTo({ root, branch: 'loop/main', paths: ['loop'], message: 'state: loop only' });

  assert.equal(show(root, 'loop/main', 'README.md'), 'not state');
});

test('A-123: a state commit with no message is refused', () => {
  const root = repo();
  assert.throws(() => commitStateTo({ root, branch: 'loop/main', message: '' }), /needs a message/);
});
