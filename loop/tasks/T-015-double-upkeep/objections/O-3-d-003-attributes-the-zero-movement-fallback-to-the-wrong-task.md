# O-3 - D-003 attributes the zero-movement fallback to the wrong task

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-003 says "the zero-movement fallback (`movement === 0 ? null : movement`) is the reviewer's O-15 and
belongs to T-016". T-016 is registered as `T-016-a4-checks-every-box`, which is O-14 - the arrangement test's
coverage gap - not O-15. O-15 has no task. A decision record that hands work to a task that does not own it is
the kind of drift that loses the work entirely, which is why the loop keeps objection status in the record.

Evidence: `loop/state/board.json` lists `T-016-a4-checks-every-box` in PLAN; the two objections are
`loop/tasks/T-014-playable-screen/objections/O-14-a4-does-not-check-every-box-the-criterion-names.md` and
`O-15-the-movement-zero-fallback-can-print-a-delta-the-balance-did-not-make.md`.

Proposed fix: say O-15 is unregistered and out of this task's scope, or name the task that will carry it once
the operator registers one. Keep the rest of D-003: the alarm firing and its replacement are right.
