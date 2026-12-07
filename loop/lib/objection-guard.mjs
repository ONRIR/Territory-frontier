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
 * finding. An answer appended under `## Architect response` is outside the header, so it passes -
 * but a reviewer-owned field written *there* does not. T-012's plan round 2 appended six
 * `## Resolution` sections each carrying `Status: RESOLVED` into the Reviewer's files. Nothing was
 * falsely approved, because the comparison reads the header only, but a later reader or parser
 * taking the last `Status:` line would see six objections closed before anyone checked them. So the
 * header is the only place those fields may appear at all, and one in the body is refused outright.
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

/**
 * Reviewer-owned fields written outside the header, as `key: value` strings.
 *
 * An answer belongs under `## Architect response`; a status does not. The header is where the
 * Reviewer's fields live, and a second copy of one in the body is the same claim in a place the
 * comparison above does not read - so it is refused rather than compared.
 */
export function strayReviewerFields(text) {
  const lines = String(text ?? '').split('\n');
  let i = 0;
  for (; i < lines.length; i += 1) if (/^##\s/.test(lines[i])) break;
  const stray = [];
  for (const line of lines.slice(i)) {
    const match = /^\s*([A-Za-z][A-Za-z -]*?)\s*:\s*(.+?)\s*$/.exec(line);
    if (!match) continue;
    const key = match[1].toLowerCase().replace(/\s+/g, '-');
    if (REVIEWER_FIELDS.includes(key)) stray.push(`${key}: ${match[2]}`);
  }
  return stray;
}

/**
 * The objection files whose body gained a reviewer-owned field this turn. Separate from
 * `objectionFieldChanges` because it is a different question - not "did a value change" but "is a
 * value written where the Reviewer's fields do not live" - and the two are refused with different
 * sentences.
 */
export function objectionStrayFields(entries) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => entry && OBJECTION_FILE.test(String(entry.file)))
    .map((entry) => {
      const before = strayReviewerFields(entry.before);
      const after = strayReviewerFields(entry.after);
      return { file: entry.file, stray: after.filter((line) => !before.includes(line)) };
    })
    .filter((entry) => entry.stray.length > 0);
}
