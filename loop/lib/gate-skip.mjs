/**
 * A-011: may the gate on the integration branch be skipped because the reviewer already gated this tree?
 *
 * The reviewer's submit runs the suite twice - once on its worktree, once on main after the merge - and two
 * runs of an 80-second suite does not fit in the 120-second command an agent gets, so a run was killed after
 * its merge and before its state write. The owner authorised skipping the second run when the merge produced
 * exactly the tree the reviewer gated: same hash, same content, nothing new to test. Anything else - one file
 * the reviewer did not gate - and the second gate runs, with no exceptions for files that look harmless.
 *
 * The decision is a pure function so both directions are testable without a repository: `skipped` is true
 * only when both hashes are the same 40-character object id.
 */
export function shouldSkipSecondGate(gatedTree, mergedTree) {
  const isObjectId = (value) => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
  if (!isObjectId(gatedTree) || !isObjectId(mergedTree)) return false;
  return gatedTree === mergedTree;
}

/** The line a skipped gate writes into its log, so a reader sees the comparison rather than a claim. */
export function gateSkipLog({ gatedTree, mergedTree, gatedSummary, gatedLog, integration, candidate }) {
  return [
    'skipped: the merged tree is the tree the reviewer gated, so the gate was not run twice',
    `gated tree:  ${gatedTree}  (reviewer worktree HEAD, gated as ${gatedSummary} in ${gatedLog})`,
    `merged tree: ${mergedTree}  (${integration} after the merge of ${String(candidate).slice(0, 10)})`,
    'the two hashes are equal, so the content the gate would run on is the content it already ran on',
    '',
  ].join('\n');
}
