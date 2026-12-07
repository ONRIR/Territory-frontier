/**
 * loop/lib/scope-attribution.mjs - who may change which paths, decided per commit and per agent.
 *
 * A-042 (the operator, 2026-12-07 19:39). The submit read the round's whole diff and refused any
 * excluded path anywhere in it. That refuses the reviewer's own work the moment a reviewer commit
 * reaches the round's branch by merge, which is every round: 5f8b882 and 0e9104e were refused to the
 * architect for existing, not for being the architect's. The question is not whether a path appears
 * on the branch. It is who made the commit that touched it.
 *
 * The answer never comes from the git author field. A role can write any author string it likes, so
 * an author check would refuse honest work under a rewritten name and pass a dishonest commit that
 * names the other role. What the check reads instead is the orchestrator's own record: the branch tip
 * it handed a role when that role took its turn, and which of the round's commits are reachable from
 * the other role's branch or from the integration branch. A commit this branch received by merge is
 * not this role's edit, whatever its author field says; a commit that exists only on this branch is
 * this role's, whatever its author field says.
 */

/** Match one path pattern: `src` + `/**`, a wildcard segment, or an exact path. */
export function globMatch(pattern, file) {
  const rx = pattern.split('/').map((seg) => {
    if (seg === '**') return '\u0000';
    if (seg === '*') return '[^/]*';
    return seg.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*');
  }).join('/').replace(/\u0000/g, '(?:.*)').replace(/\/\(\?:\.\*\)$/g, '(?:/.*)?');
  return new RegExp(`^${rx}$`).test(file);
}

export const matchesAny = (patterns, file) => (patterns || []).some((p) => globMatch(p, file));

/**
 * The commits of a round that are the submitting role's own edits to paths it may not change.
 *
 * @param {{commits: {sha: string, files: string[], foreign: boolean}[], exclude: string[]}} input
 *   `foreign` is set by the caller from the orchestrator's own record: true when the commit arrived on
 *   this branch from the other role's branch or from the integration branch, so it is not this
 *   role's edit. The git author field is never consulted here or by the caller.
 * @returns {{sha: string, files: string[]}[]} one entry per offending commit, naming the excluded paths it touched
 */
export function ownExcludedEdits({ commits, exclude }) {
  const out = [];
  for (const commit of commits || []) {
    if (commit.foreign) continue;
    const files = (commit.files || []).filter((file) => matchesAny(exclude, file));
    if (files.length) out.push({ sha: commit.sha, files });
  }
  return out;
}

/**
 * The refusal lines for one role's diff, given which excluded paths arrived from the other side.
 *
 * @param {{role: string, files: {status: string, file: string}[], include: string[], exclude: string[],
 *   protectedPaths: string[], acceptance: RegExp, foreignOnly?: Set<string>}} input
 *   `foreignOnly` holds the excluded paths no commit of this role's own touched: they came in by merge
 *   from the reviewer or from the integration branch, so they are not this role's change.
 * @returns {string[]} one line per offending file, empty when the role stayed inside its scope
 */
export function scopeViolations({ role, files, include, exclude, protectedPaths, acceptance, cleared, foreignOnly }) {
  const foreign = cleared || foreignOnly || new Set();
  const bad = [];
  for (const { file } of files || []) {
    // O-2: acceptance.md is protected, but the Reviewer has to be able to tick a box in it, so it
    // is not refused here. Its criterion text is compared in cmdSubmit instead, and a box going
    // from empty to ticked is the only change either role may make. Every other protected path is
    // refused outright.
    if (acceptance.test(file)) continue;
    if (matchesAny(protectedPaths, file)) bad.push(`${file}   (protected path - nobody but the orchestrator writes it)`);
    else if (matchesAny(exclude, file)) {
      if (!foreign.has(file)) bad.push(`${file}   (excluded for ${role})`);
    } else if (!matchesAny(include, file)) bad.push(`${file}   (outside the ${role} write scope)`);
  }
  return bad;
}

/**
 * A-046 (the operator, 2026-12-07 19:54): the architect's net contribution to an excluded path, asked of the tree
 * instead of the log.
 *
 * The per-commit rule refused a fact about history: a commit that added lines and the next commit that took the
 * same lines out again left nothing of the architect's in the file, and the check refused it anyway. The question
 * that matters is whether any byte of the role's work survives at the tip that submits. For every excluded path,
 * the content at HEAD must equal the content from the last commit that touched that path outside this role's
 * authorship: the reviewer's, or the integration branch's. Empty net, the path passes; one surviving byte, it is
 * refused.
 *
 * @param {{role: string, files: {file: string}[], commits: {sha: string, files: string[], foreign: boolean}[],
 *   base: string, exclude: string[], read: (rev: string, file: string) => string|null}} input
 *   `commits` oldest first; `read` returns a file's content at a revision, or null when it does not exist there.
 * @returns {{file: string, from: string}[]} one entry per excluded path the role's own work still shows in
 */
export function netExcludedEdits({ role, files, commits, base, exclude, read }) {
  const out = [];
  for (const { file } of files || []) {
    if (!matchesAny(exclude, file)) continue;
    const foreign = (commits || []).filter((c) => c.foreign && (c.files || []).includes(file));
    const from = foreign.length ? foreign[foreign.length - 1].sha : base;
    if (read(from, file) !== read('HEAD', file)) out.push({ file, from, role });
  }
  return out;
}
