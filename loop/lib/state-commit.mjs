/**
 * The state commit, written to a branch by name (A-123).
 *
 * The loop commits its own state - the board, the lock, the approvals, the task files a round writes - onto the
 * integration branch. It used to do that with `git add -A loop` and a plain `git commit` in the checkout, which commits
 * to whatever branch that checkout happens to have checked out. A checkout standing somewhere else therefore put loop
 * state on that branch: the two boards disagreed, and three submits were refused on 2026-12-09 before anyone saw why.
 *
 * This writes the commit to the branch by name instead. The tree is the branch's own tree with `paths` taken from the
 * working tree, the parent is the branch's tip, and the ref moves with a compare-and-swap that fails if the branch
 * moved underneath us. It does not depend on which branch is checked out, and when the checkout is somewhere else it
 * says so instead of pretending it was where it should have been.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function git(root, args, opts = {}) {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    env: opts.env ? { ...process.env, ...opts.env } : process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

/** The branch this checkout has checked out, or null when HEAD is detached. */
export function currentBranch(root) {
  try {
    return git(root, ['symbolic-ref', '--quiet', '--short', 'HEAD']) || null;
  } catch {
    return null;
  }
}

/**
 * Commit `paths` from the working tree onto `branch`, whatever is checked out.
 *
 * Returns { committed, commit, branch, tree, elsewhere }. `elsewhere` is the branch the checkout is on when that is
 * not `branch`, so a caller can say it out loud; null when the checkout was on `branch` or detached.
 */
export function commitStateTo({ root, branch, paths = ['loop'], message, author = 'orchestrator' }) {
  if (!message) throw new Error('a state commit needs a message: it is the only record of why the state moved');
  const parent = git(root, ['rev-parse', '--verify', `refs/heads/${branch}^{commit}`]);
  const gitDir = path.resolve(root, git(root, ['rev-parse', '--absolute-git-dir']));
  const indexFile = path.join(gitDir, `loop-state-index.${process.pid}.${Date.now()}.tmp`);
  const env = { GIT_INDEX_FILE: indexFile };
  try {
    // The index starts as the branch's own tree, so the commit carries nothing the branch does not already have.
    git(root, ['read-tree', parent], { env });
    git(root, ['add', '-A', '--', ...paths], { env });
    const tree = git(root, ['write-tree'], { env });
    const parentTree = git(root, ['rev-parse', `${parent}^{tree}`]);
    const elsewhere = currentBranch(root) === branch ? null : currentBranch(root);
    if (tree === parentTree) return { committed: false, commit: parent, branch, tree, elsewhere };
    const commit = git(root, [
      '-c', `user.name=${author}`, '-c', `user.email=${author}@territory-frontier.local`,
      'commit-tree', tree, '-p', parent, '-m', message,
    ]);
    git(root, ['update-ref', `refs/heads/${branch}`, commit, parent]);
    // A checkout standing on the branch it just moved holds an index built from the old tree; put it back in step with
    // the commit without touching the working tree. Anywhere else, the checkout is not touched at all.
    if (elsewhere === null && currentBranch(root) === branch) git(root, ['reset', '--quiet', '--mixed', commit]);
    return { committed: true, commit, branch, tree, elsewhere };
  } finally {
    try {
      fs.unlinkSync(indexFile);
    } catch {
      /* it was never created: nothing to clean up */
    }
  }
}
