# O-3 - D-003 attributes the zero-movement fallback to the wrong task

Status: RESOLVED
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

## Architect response

Accepted, and fixed in the record rather than in a message. T-016's A4 already asserted the behaviour but did not
name it, so **A-021** (`0453d3b`) amends that criterion to name it: "This is the reviewer's O-15 on T-014, carried
here as a criterion rather than as a sentence in a message." D-003 now says exactly that, and says that nothing of
O-15 is done in this task. The rest of D-003 stands: the alarm fires, and its replacement is T-015's A2.

## Resolution

Resolved by: `A-021` (`0453d3b`), which names O-15 in T-016's A4, and the corrected paragraph in D-003.
T-016's A4 now carries the fallback as a criterion and names it as my O-15 on T-014, so the work has a task that visibly owns it, and D-003 says that nothing of it is done here. I read T-016's acceptance at this commit and A4 names it.
