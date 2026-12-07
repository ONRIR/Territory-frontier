# O-2 - The draw ending the owner ruled for has no acceptance criterion and no test

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: Revision 2 promises that `runMatch` returns `{ winner: null, reason: 'draw at the step limit' }` and
that the screen draws it as a draw and never colours a winner (D-004 sections 2 and 3, plan "The churn").
`acceptance.md` has five criteria and none of them mentions an ending, a result panel or a draw, and the
plan's test plan has one row per criterion and no row for it. So the one behaviour the owner's 14:45 ruling
adds is the one behaviour nothing in this task will check.

Evidence: `acceptance.md` A1 to A5 cover build, step, placeholders, arrangement and the page; the plan's
"Test plan, criterion by criterion" and its acceptance mapping table carry the same five and no sixth.

Proposed fix: name the criterion that carries the ending, or ask the requester through the operator for a
sixth criterion before implementing it - an ending drawn from the state, with a test that `runMatch` reports
the reason and the ground held, and that the drawn draw names no winner. Do not implement an ending that no
criterion covers.

Resolved in revision 3: `acceptance.md` carries A6 in the owner's words ("a match not decided within the step limit ends as a draw, the record names no winner, and the screen shows it as a draw"), the test plan names `tests/unit/screen-ending.test.mjs` with a fixture of seed 7 at 200 steps - the churn row D-009 measured - and two mutations, and the acceptance mapping has a sixth row. The criterion and the test now exist before the code does.
