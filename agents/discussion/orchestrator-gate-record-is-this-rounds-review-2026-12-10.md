# Review - `fix/gate-record-is-this-rounds`, commit `aa3f9052d4`

Reviewed at `aa3f9052d4` (branch off `origin/loop/main` `55b5b85529`, one commit, `loop/orchestrator.mjs` only), on this
box, 2026-12-10. Requested by Main separately from T-021: does the patch break `verify`'s "no passing gate recorded"
check, and does the plan stage still pass.

**Verdict: sound, with two one-line gaps.** The verify path is not broken: the check is a pure read of a field the patch
only nulls on plan stages, and every normal path to DONE writes a record first. The two gaps are cosmetic-plus: the two
manual `gate` writers still write records with no round or role, and the clearing leaves no line in the task's history.

## What the patch does

Four hunks, all in `loop/orchestrator.mjs`:

1. `:903` (`cmdRevise`) and `:1092` (architect code submit) and `:1171` (reviewer code approve) stamp `round: task.round,
   role` on every gate record they write.
2. `:1043-1050` captures `previousGate` before anything is touched and builds one string, `noGateThisRound`.
3. `:1061` (architect plan submit) and `:1151` (reviewer plan approve) set `task.gate = null` and print `noGateThisRound`
   instead of leaving the field alone under `'n/a (plan stage)'`.

## The verify risk, checked three ways

- **The check is a pure read.** `verify` never runs a gate and never writes the field: `:1523` is
  `if (!task.gate || task.gate.status !== 'PASS') problems.push('no passing gate recorded')`. Nothing else in
  `loop/orchestrator.mjs`, `loop/lib/*.mjs` or the loop's own tests reads `task.gate`.
- **With a record present, verify still passes.** `node loop/orchestrator.mjs verify T-020c-the-ai-asks-the-engine` at the
  patched tree: `DONE - T-020c: gate pass=377 fail=0; review APPROVE; 14/14 criteria; merged 2955dc68d2`, exit 0.
- **With a null field, the same check reports it.** The real board carries T-022 at `IMPLEMENTING` with `gate: null`, and
  `verify T-022` prints `no passing gate recorded` among its reasons today, before the patch. So the message the patch can
  now produce is the message the check already produces on a null field, on real data.

**Which DONE tasks can end up with a null field.** Only those that never went through a gated code round, because the
reviewer's code approve runs the gate and writes the record at `:1171` (and the integration gate at `:1232`). That means a
task an operator closes with `resolve --decision DONE` after only plan rounds. For those, "no passing gate recorded" is
the right answer and the field is genuinely absent; today they inherit whatever an earlier round left behind, which is the
defect the patch exists to fix.

One pre-existing case, not caused by the patch: T-016 is `DONE` with a record of `INCOMPLETE` and an open objection, so
`verify T-016` already prints `no passing gate recorded` at the unpatched tree. It is the only DONE task in that state.

## Two gaps, one line each

- **The manual `gate` writers do not stamp round or role.** `:1473` (manual, integration branch) and `:1488` (manual, one
  role's worktree) still write `{ status, at, log, summary }`. A reader of the board cannot tell whose run a manual record
  is, which is the same ambiguity the patch removes elsewhere. Add `round: task.round, role: role || 'manual'`.
- **The clearing leaves no trace in history.** The only evidence that a record was dropped is the printed line. A
  `task.history.push({ at: nowIso(), event: 'gate-cleared', previous: previousGate })` beside each `task.gate = null;`
  puts it in the record the board keeps.

## What I could not run, and what will prove it

A full plan-stage submit in a sandbox, because the workspace refuses changes to a git remote and the copy therefore cannot
be pointed at a throwaway origin; and I will not run a submit that pushes to the real `loop/main` for a test. The first
real execution is T-021's next architect turn, which is a plan-stage submit: the board's field should go from
`PASS pass=377 fail=0, 2026-12-09T00:16:43` to `null`, and the submit should print
`no gate this round (previous: PASS pass=377 fail=0 at 2026-12-09T00:16:43.242Z)`. I will check that and report what the
board shows rather than assume it.
