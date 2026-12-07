/**
 * What a review lands on the integration branch when the round does not merge the role branch.
 *
 * A review is not only prose: the Reviewer ticks the acceptance boxes it verified and adds its own
 * adversarial tests. Landing only reviews/ and objections/ left those two behind, so the integration
 * branch read T-012 at 0/5 with four criteria verified and none of the reviewer's tests, and a branch
 * recovered by rebuilding it from the integration branch dropped them for good.
 *
 * The reviewer's tests are runnable, so they cannot go onto the integration branch while the code they
 * test is not there: that gate would fail on a tree that has no `src/core/army.mjs` at all. When the
 * candidate is already on the integration branch they land in `tests/adversarial` and the gate runs
 * them; when it is not, they are kept in the task's own record under `reviewer-tests/` so a rebuilt
 * reviewer branch cannot lose them, and the round that lands the code brings them in properly.
 */

import path from 'node:path';

import { acceptanceChanges, describeAcceptanceChanges, parseCriteria } from './acceptance-guard.mjs';

/** Where the reviewer's own tests are kept when the code they test is not on the integration branch. */
export const REVIEWER_TESTS_ARCHIVE = 'reviewer-tests';

/** The paths a review contributes to the integration branch. */
export function reviewLandingPaths(taskId) {
  return {
    dirs: [`loop/tasks/${taskId}/reviews`, `loop/tasks/${taskId}/objections`],
    tests: 'tests/adversarial',
    archive: `loop/tasks/${taskId}/${REVIEWER_TESTS_ARCHIVE}`,
    acceptance: `loop/tasks/${taskId}/acceptance.md`,
  };
}

/**
 * A tick is not a change to the words. The file lands when the criteria are untouched and the
 * prose around them is untouched; anything else is refused rather than landed silently.
 */
export function acceptanceLandingRefusal(before, after) {
  // The first landing may be the one that brings the file at all: with no criteria here there is
  // nothing whose words could have been rewritten.
  if (!parseCriteria(before).length) return null;
  const changes = acceptanceChanges(before, after);
  if (!changes.criteria.length && !changes.otherText) return null;
  return describeAcceptanceChanges(changes);
}

/**
 * The files this review added or changed under `tests/adversarial`, relative to it: the ones whose
 * content differs from the integration branch's own copy. A test that was already here is not the
 * review's to archive.
 */
function reviewerTestFiles({ head, tests, git, here = 'HEAD' }) {
  const listed = git(['ls-tree', '-r', '--name-only', head, '--', tests]);
  if (listed.failed) return { files: [], refusal: `could not list ${tests} at ${head.slice(0, 10)}: ${listed.out}` };
  const prefix = `${tests}/`;
  const files = [];
  for (const line of listed.split('\n').map((l) => l.trim()).filter((l) => l.startsWith(prefix))) {
    const rel = line.slice(prefix.length);
    const reviewed = git(['show', `${head}:${tests}/${rel}`]);
    const already = git(['show', `${here}:${tests}/${rel}`]);
    if (reviewed.failed) return { files: [], refusal: `could not read ${tests}/${rel} at ${head.slice(0, 10)}: ${reviewed.out}` };
    if (!already.failed && already === reviewed) continue;
    files.push(rel);
  }
  return { files, refusal: null };
}

/**
 * Copy a review's artifacts from `head` onto the integration branch working tree, without merging
 * the branch. `git` follows the orchestrator's helper contract: a string on success, `{ failed, out }`
 * when the call is allowed to fail. `candidateLanded` says whether the integration branch already
 * carries the code the reviewer's tests exercise. Returns the paths landed, or a refusal that lands
 * nothing further.
 */
export function landReviewArtifacts({ taskId, head, git, readText, writeText, candidateLanded = false }) {
  const { dirs, tests, archive, acceptance } = reviewLandingPaths(taskId);
  const landed = [];
  for (const p of dirs) {
    if (git(['cat-file', '-e', `${head}:${p}`]).failed) continue;
    const r = git(['checkout', head, '--', p]);
    if (r.failed) return { landed, refusal: `could not copy ${p} from ${head.slice(0, 10)}: ${r.out}` };
    landed.push(p);
  }

  if (candidateLanded) {
    const r = git(['checkout', head, '--', tests]);
    if (r.failed) return { landed, refusal: `could not copy ${tests} from ${head.slice(0, 10)}: ${r.out}` };
    landed.push(tests);
  } else {
    const { files, refusal } = reviewerTestFiles({ head, tests, git });
    if (refusal) return { landed, refusal };
    for (const rel of files) {
      const body = git(['show', `${head}:${tests}/${rel}`]);
      if (body.failed) return { landed, refusal: `could not read ${tests}/${rel} at ${head.slice(0, 10)}: ${body.out}` };
      writeText(path.posix.join(archive, rel), body);
    }
    if (files.length) {
      writeText(path.posix.join(archive, 'README.md'), [
        `# The reviewer's tests for this round, kept until the code lands`,
        '',
        `The round was not approved, so the code these tests exercise is not on this branch and they`,
        `cannot run here. They are kept so that a reviewer branch rebuilt from this branch cannot lose`,
        `them. The round that lands the code brings them into \`${tests}/\`, where the gate runs them.`,
        '',
      ].join('\n'));
      landed.push(archive);
    }
  }

  const reviewerAcceptance = git(['show', `${head}:${acceptance}`]);
  if (!reviewerAcceptance.failed) {
    const before = readText(acceptance) ?? '';
    const refusal = acceptanceLandingRefusal(before, reviewerAcceptance);
    if (refusal) return { landed, refusal: `the review changed the words of ${acceptance}: ${refusal}` };
    writeText(acceptance, reviewerAcceptance);
    landed.push(acceptance);
  }
  return { landed, refusal: null };
}

/**
 * The first two lines of a gate log: the command with its working directory, and the tree that
 * directory was at. The count alone does not say which tree produced it, so two runs of the same
 * gate on different trees read as a disagreement over the number.
 */
export function gateLogHeader({ command, args = [], cwd, sha, branch }) {
  const head = `$ ${command} ${args.join(' ')}    (cwd: ${cwd})`;
  const tree = `tree: ${sha || '(unknown commit)'} on ${branch || '(unknown branch)'}`;
  return `${head}\n${tree}\n\n`;
}
