/**
 * A plan declares the files it will write, and they have to be paths its author could commit (A-124).
 *
 * Two incidents, one shape. T-027's acceptance file could not be counted, so its APPROVE was refused outright after the
 * reviewer had verified everything; T-028's plan named `tests/fixtures/decide-golden-t028.json` as its central artifact,
 * a path outside the Architect's write scope, so the submit's own scope check would have refused the round after the code
 * had been written and the golden captured. Neither was a mistake in the work: both were a path nobody checked until the
 * stage that could not fix it. The plan submit is the cheapest place to check a path, so this is where it is checked.
 *
 * The check is the loop's own `scopeViolations`, with the role's own include and exclude and the protected paths, so it
 * cannot disagree with the scope check the code round runs.
 */

import { scopeViolations } from './scope-attribution.mjs';

/** The heading a plan declares its file list under: `## Files`, `### Files this round writes`, and so on. */
const FILES_HEADING = /^(#{1,3})\s+Files\b/;

/**
 * The paths a plan declares, or null when it declares no such section at all.
 *
 * A path is a backticked token in the section that looks like one: it carries a `/` or ends in an extension. Prose in
 * the same section is ignored, so a sentence that mentions `loop/main` does not become a declared file.
 */
export function planFileList(text) {
  const lines = String(text ?? '').split('\n');
  const start = lines.findIndex((line) => FILES_HEADING.test(line));
  if (start < 0) return null;
  const level = lines[start].match(FILES_HEADING)[1].length;
  const out = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    const heading = lines[i].match(/^(#{1,6})\s/);
    if (heading && heading[1].length <= level) break;
    for (const match of lines[i].matchAll(/`([^`]+)`/g)) {
      const p = match[1].trim();
      if (p.includes('/') || /\.[A-Za-z0-9]+$/.test(p)) out.push(p);
    }
  }
  return out;
}

/**
 * Why a plan cannot be submitted for its author, or null when it can.
 *
 * `planFile` is the path the message names, so the refusal points at the file to edit rather than at the rule.
 */
export function planScopeRefusal({ role, planText, planFile, include, exclude, protectedPaths, acceptance }) {
  const list = planFileList(planText);
  if (list === null) {
    return `Refused: ${planFile} does not declare the files its round will write.\n`
      + '  Add a "## Files" section listing each path in backticks, one per line. The plan submit checks those paths '
      + 'against your write scope, because a plan that names a file you cannot commit is a round that cannot land - '
      + 'which is how T-028 planned its A1 golden outside the Architect write scope.';
  }
  if (!list.length) {
    return `Refused: ${planFile}'s "## Files" section names no path.\n`
      + '  List each file the round will write in backticks, one per line, so the plan submit can check them against '
      + 'your write scope.';
  }
  const bad = scopeViolations({
    role,
    files: list.map((file) => ({ file })),
    include,
    exclude,
    protectedPaths,
    acceptance,
  });
  if (!bad.length) return null;
  return `Refused: the plan names files ${role} could not commit:\n  ${bad.join('\n  ')}\n\n`
    + `Allowed: ${include.join(', ')}\nProtected: ${protectedPaths.join(', ')}\n`
    + '  A path the round cannot commit is a round that cannot land: name one inside the scope, and say in the plan '
    + 'which one and why. T-028 planned its A1 golden outside the Architect write scope and the reviewer found it at '
    + 'the plan round rather than the code round.';
}
