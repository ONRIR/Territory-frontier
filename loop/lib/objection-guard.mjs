/**
 * What the Reviewer owns in an objection (L-2).
 *
 * An objection is the Reviewer's finding, and the fields that decide whether it still blocks -
 * `Status:` and `Severity:` - are the Reviewer's to set. `submit` refuses an APPROVE while an
 * objection is `OPEN` and not `minor`, so a role that can write those two fields can clear the
 * block that stops it approving its own work. That is what happened in T-003: the Architect set
 * seven objections to `RESOLVED` itself.
 *
 * So the guard is not a search for a line that starts with `Status:`. It parses the reviewer-owned
 * fields out of the objection's **header** - the part before the first `##` section - and compares
 * the values at the diff base with the values at HEAD. Any change to any of them is refused for
 * the role under review. Parsing rather than matching means:
 *
 * - a value can be reformatted (extra spaces, different case) without tripping it, because the
 *   comparison is on the parsed value;
 * - a change cannot be hidden behind reformatting, for the same reason;
 * - a field the Reviewer owns next is one entry in `REVIEWER_FIELDS`, not a new regex.
 *
 * The Reviewer keeps the write, because closing a finding is its act - a guard that stopped both
 * roles would leave nothing able to close one, and the loop would deadlock on its own first
 * finding. An answer appended under `## Architect response` is outside the header, so it passes.
 */

/** An objection file, anywhere under a task's `objections/` directory. */
export const OBJECTION_FILE = /^loop\/tasks\/[^/]+\/objections\/[^/]+\.md$/;

/** The fields the Reviewer sets on an objection. Lower-case, as the parser keys them. */
export const REVIEWER_FIELDS = Object.freeze(['status', 'severity']);

/** The message the refusal carries, in one line. */
export const REVIEWER_REFUSAL = 'the Reviewer closes objections and sets their severity, not the author';

/** Only the role that does the work is barred from writing the Reviewer's fields. */
export function refusesReviewerFieldEdits(role) {
  return role === 'architect';
}

/** The header: everything before the first `##` section, where the Reviewer's fields live. */
function headerOf(text) {
  const lines = String(text ?? '').split('\n');
  const header = [];
  for (const line of lines) {
    if (/^##\s/.test(line)) break;
    header.push(line);
  }
  return header;
}

/**
 * The reviewer-owned fields of an objection, keyed by field name and normalised so that
 * `Status:   OPEN ` and `status: open` are the same value.
 */
export function parseReviewerFields(text) {
  const fields = {};
  for (const line of headerOf(text)) {
    const match = /^\s*([A-Za-z][A-Za-z -]*?)\s*:\s*(.+?)\s*$/.exec(line);
    if (!match) continue;
    const key = match[1].toLowerCase().replace(/\s+/g, '-');
    if (!REVIEWER_FIELDS.includes(key)) continue;
    fields[key] = match[2].toLowerCase().replace(/\s+/g, ' ');
  }
  return fields;
}

/** The reviewer-owned fields whose value differs between two versions of one objection. */
export function changedReviewerFields(before, after) {
  const a = parseReviewerFields(before);
  const b = parseReviewerFields(after);
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  return keys.filter((key) => a[key] !== b[key]);
}

/**
 * The objection files whose reviewer-owned fields the diff changed.
 * `entries` is `[{ file, before, after }]`, where `before` is the file at the diff base and
 * `after` the file at HEAD; a file that did not exist at the base is the empty string.
 */
export function objectionFieldChanges(entries) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => entry && OBJECTION_FILE.test(String(entry.file)))
    .map((entry) => ({ file: entry.file, fields: changedReviewerFields(entry.before, entry.after) }))
    .filter((entry) => entry.fields.length > 0);
}
