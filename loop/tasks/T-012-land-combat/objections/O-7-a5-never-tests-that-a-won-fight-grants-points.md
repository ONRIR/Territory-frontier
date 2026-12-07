# O-7 - A5 says a unit that wins fights gains a level, and no test grants a point for winning

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: A5's first clause is "A unit that wins fights gains a level at the document's thresholds". The
code awards the points, and the A5 test checks the level function, the boundaries, the cap on the function
and the level in the byte form, but nothing asserts that a fight moves a record's points. An implementation
that never awarded a point for winning would pass every test in the round: mutating the award to 0, to 50
or to 100 leaves the gate green. The criterion is met by the code and unproven by the tests, which is the
one thing the round exists to prevent.

Evidence: `src/core/combat.mjs:15` `export const POINTS_PER_WIN = 25;`, awarded at lines 127 and 133. With
that constant set to 0, then 50, then 100, `node --test tests/unit/army.test.mjs tests/unit/combat.test.mjs
tests/unit/simulation.test.mjs` gives **21 pass, 0 fail** every time. The full gate is 191 pass, 0 fail, so
nothing anywhere else catches it either. My own probe: six tanks that beat one infantry gain 25 points per
surviving record (`recordsGained: 1`), and a winner already at 100 points stays at 100 with
`recordsGained: 0`.

Proposed fix: add an A5 test in `tests/unit/combat.test.mjs` that builds a fight the attacker wins with a
record at 20 points and asserts the record is at 45 points and level 2 after it, that the losing side gained
nothing, and that a winner already at 100 stays at 100 with `recordsGained: 0`. Then set
`POINTS_PER_WIN` to 0 and confirm the new test fails, as the commit's own mutation evidence should.
