/**
 * Who may close an objection (L-2).
 *
 * An objection is the Reviewer's finding, and its `Status:` line is the Reviewer's to change. The
 * Architect answering one writes under `## Architect response` in the same file; flipping the
 * status itself would let a role clear the very block that stops it approving its own work, which
 * is what happened in T-003's plan rounds: the Architect set seven objections to RESOLVED and the
 * Reviewer had nothing left to hold.
 *
 * So `submit` refuses an Architect diff that changes a `Status:` line inside
 * `loop/tasks/<id>/objections/`. The Reviewer keeps the write, because closing an objection is the
 * Reviewer's act - a guard that stopped both roles would leave nothing able to close one, and the
 * loop would deadlock on its own first finding.
 *
 * The check is deliberately narrow: it looks for a changed line that begins with `Status:`, so
 * appending an answer under `## Architect response` still passes, and so does every other edit to
 * an objection file.
 */

/** An objection file, anywhere under a task's `objections/` directory. */
export const OBJECTION_FILE = /^loop\/tasks\/[^/]+\/objections\/[^/]+\.md$/;

/** The message the refusal carries, in one line. */
export const STATUS_REFUSAL = 'the Reviewer closes objections, not the author';

/** Only the role that does the work is barred from closing its own findings. */
export function refusesStatusEdits(role) {
  return role === 'architect';
}

/**
 * Whether a unified diff changes a line that begins with `Status:`.
 * Removed and added lines are both checked: deleting the line is as much an edit as rewriting it.
 */
export function changesStatusLine(diffText) {
  if (typeof diffText !== 'string') return false;
  return diffText.split('\n').some((line) => /^[-+]Status:/.test(line));
}

/** The objection files whose `Status:` line was changed. `entries` is `[{ file, diff }]`. */
export function statusEdits(entries) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => entry && OBJECTION_FILE.test(String(entry.file)) && changesStatusLine(entry.diff))
    .map((entry) => entry.file);
}
