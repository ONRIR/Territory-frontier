/**
 * A-011, A-012: may the gate on the integration branch be skipped because the reviewer already gated it?
 *
 * The reviewer's submit runs the suite twice - once on its worktree, once on main after the merge - and two
 * runs of an 80-second suite do not fit in the 120-second command an agent gets, so a run was killed after
 * its merge and before its state write: the merge landed and the board never moved.
 *
 * A-011 skipped only an exactly equal tree, and in practice that almost never holds, because the orchestrator
 * writes a board commit after the reviewer syncs. A-012 (owner, 2026-12-07 14:40) makes it a whitelist with no
 * judgement in it: the gate is skipped only when every path that differs between the gated tree and the merged
 * tree is under `loop/state/` or is a gate log. One file anywhere else - `src/`, `tests/`, a record, a config -
 * and both gates run, with no exceptions for files that look harmless. A difference that cannot be computed is
 * never a skip.
 *
 * The decision is a pure function so both directions are testable without a repository.
 */

/** The only two path classes a merge may add without re-running the gate. */
export const GATE_SKIP_WHITELIST = Object.freeze([
  /^loop\/state\//,
  /^loop\/tasks\/[^/]+\/gate\//,
]);

const isObjectId = (value) => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);

/**
 * @param {{gatedTree?: string, mergedTree?: string, differingPaths?: string[]|null}} input
 *   `differingPaths` is the list `git diff --name-only <gatedTree> <mergedTree>` printed, or null when that
 *   command could not be run.
 * @returns {{skip: boolean, paths: string[], reason: string}}
 */
export function maySkipSecondGate({ gatedTree, mergedTree, differingPaths } = {}) {
  if (!isObjectId(gatedTree) || !isObjectId(mergedTree)) {
    return { skip: false, paths: [], reason: 'the two tree hashes are not both object ids, so nothing is compared' };
  }
  if (gatedTree === mergedTree) {
    return { skip: true, paths: [], reason: 'the merged tree is the tree the reviewer gated' };
  }
  if (!Array.isArray(differingPaths)) {
    return { skip: false, paths: [], reason: 'the difference between the trees could not be computed' };
  }
  if (differingPaths.length === 0) {
    return { skip: false, paths: [], reason: 'the trees differ but no path was reported, so the difference is unknown' };
  }
  const outside = differingPaths.filter((file) => !GATE_SKIP_WHITELIST.some((pattern) => pattern.test(file)));
  if (outside.length > 0) {
    return {
      skip: false,
      paths: differingPaths,
      reason: `${outside.length} path(s) outside the whitelist: ${outside.slice(0, 5).join(', ')}`,
    };
  }
  return { skip: true, paths: differingPaths, reason: 'every differing path is loop state or a gate log' };
}

/** The log a skipped gate writes, so a reader sees both hashes and the full path list rather than a claim. */
export function gateSkipLog({ gatedTree, mergedTree, differingPaths, gatedSummary, gatedLog, integration, candidate }) {
  const paths = Array.isArray(differingPaths) && differingPaths.length ? differingPaths : ['(none - the trees are identical)'];
  return [
    'skipped: the merged tree differs from the gated tree only in paths the gate cannot be affected by',
    `gated tree:  ${gatedTree}  (reviewer worktree HEAD, gated as ${gatedSummary} in ${gatedLog})`,
    `merged tree: ${mergedTree}  (${integration} after the merge of ${String(candidate).slice(0, 10)})`,
    'differing paths:',
    ...paths.map((file) => `  ${file}`),
    'every one of them is under loop/state/ or is a gate log; anything else would have run the gate again',
    '',
  ].join('\n');
}
