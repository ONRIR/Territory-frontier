/**
 * What the requester owns in an acceptance file (O-2).
 *
 * `acceptance.md` is the requester's file: its criteria are what the work is judged against, so a
 * role that can reword them can write itself an easier task - which is what happened on T-006,
 * where criterion A2 was rewritten in place at `f14adbb`. The Reviewer has to be able to tick a
 * box, so the file cannot be refused outright; the tick is the one change either role may make.
 *
 * So the guard compares the file with its boxes normalised, not the file as written: every
 * `- [ ]` / `- [x]` line has its box flattened to empty in both versions, and what is left has to
 * be identical. A box that flips therefore changes nothing and passes. A criterion that is
 * reworded, added, removed or moved, a heading that changes, a clarification note that is edited,
 * a line that is merely reflowed - all of it is refused, for both roles. The criteria are also
 * parsed separately so the refusal can say which one moved rather than only that something did.
 *
 * A wording change is an `orchestrator:` commit, which lands on the integration branch and so sits
 * inside the diff base: it never appears in a role's diff at all, which is why the mechanism cannot
 * refuse it and does not need to.
 */

/** An acceptance file, anywhere under a task's directory. */
export const ACCEPTANCE_FILE = /^loop\/tasks\/[^/]+\/acceptance\.md$/;

/** The message the refusal carries, in one line. */
export const ACCEPTANCE_REFUSAL = "the criteria are the requester's words; a role ticks a box, it does not change what the box asks for";

/** Both roles: the Architect must not write its own criteria, and the Reviewer must not soften them. */
export function refusesCriterionEdits(role) {
  return role === 'architect' || role === 'reviewer';
}

const normalise = (text) => String(text ?? '').replace(/[ \t]+$/gm, '').replace(/\s+/g, ' ').trim();
const BOX = /^(\s*[-*]\s*)\[( |x|X)\]/gm;
const BOX_LINE = /^\s*[-*]\s*\[ \]\s*/;

/**
 * The criteria of an acceptance file, in order, as their text with the checkbox removed. A
 * criterion that wraps is one criterion: its continuation lines are indented and follow it until a
 * blank line, a heading or the next item.
 */
export function parseCriteria(text) {
  const lines = String(text ?? '').split('\n');
  const criteria = [];
  for (let i = 0; i < lines.length; i += 1) {
    const match = /^\s*[-*]\s*\[( |x|X)\]\s*(.+)$/.exec(lines[i]);
    if (!match) continue;
    const body = [match[2]];
    for (let j = i + 1; j < lines.length; j += 1) {
      const line = lines[j];
      if (!/^\s+\S/.test(line) || /^\s*[-*]\s*\[/.test(line) || /^\s*#/.test(line)) break;
      body.push(line);
      i = j;
    }
    criteria.push(normalise(body.join(' ')));
  }
  return criteria;
}

/** The file with every checkbox flattened to empty, so that a tick is not a difference. */
export function normaliseBoxes(text) {
  return String(text ?? '').replace(BOX, '$1[ ]');
}

/** Everything in the file that is not a criterion line: headings, prose, notes, continuations. */
function textOutsideCriteria(text) {
  return normaliseBoxes(text)
    .split('\n')
    .filter((line) => !BOX_LINE.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** The criteria whose text differs between two versions: `reworded`, `added` or `removed`. */
export function criterionChanges(before, after) {
  const a = parseCriteria(before);
  const b = parseCriteria(after);
  const changes = [];
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if (a[i] === b[i]) continue;
    if (a[i] === undefined) changes.push({ index: i, kind: 'added', after: b[i] });
    else if (b[i] === undefined) changes.push({ index: i, kind: 'removed', before: a[i] });
    else changes.push({ index: i, kind: 'reworded', before: a[i], after: b[i] });
  }
  return changes;
}

/** What a diff did to one acceptance file: which criteria moved, and whether anything else did. */
export function acceptanceChanges(before, after) {
  return {
    criteria: criterionChanges(before, after),
    otherText: textOutsideCriteria(before) !== textOutsideCriteria(after),
  };
}

/** The same, in one line for a refusal message. */
export function describeAcceptanceChanges({ criteria = [], otherText = false } = {}) {
  const parts = criteria.map((change) => `criterion ${change.index + 1} ${change.kind}`);
  if (otherText) parts.push('text outside the criteria changed');
  return parts.join(', ');
}

/**
 * The acceptance files the diff changed, other than by ticking a box. `entries` is
 * `[{ file, before, after }]`, where `before` is the file at the diff base and `after` the file at
 * HEAD; a file that did not exist at the base is the empty string.
 */
export function acceptanceFileChanges(entries) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => entry && ACCEPTANCE_FILE.test(String(entry.file)))
    .map((entry) => ({ file: entry.file, ...acceptanceChanges(entry.before, entry.after) }))
    .filter((entry) => entry.criteria.length > 0 || entry.otherText)
    .map((entry) => ({ ...entry, summary: describeAcceptanceChanges(entry) }));
}
