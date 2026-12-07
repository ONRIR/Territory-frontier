# O-4 - The label test's title promises the name, and nothing asserts it

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: minor

Reason: A2 requires a label to carry "a colour swatch, its name and a value", and D-007 pins the
name to `nationName` in `src/ui/snapshot.mjs`, the fixed table T-003's D-009 defines. The plan's
test "A2: a label carries the swatch, the name and the value the leaderboard shows" asserts the
value against `buildSnapshot(...).nations` and the swatch against `playerColor`, and asserts nothing
about the name. A label that printed the raw player id, or a name from a second table that drifted
from the leaderboard's, would pass every test in the plan - and A2's own words are the thing the
page has to satisfy.

The risk is not hypothetical in this repository: the overlay may not import from `src/ui/`, so the
name arrives through a `nameOf` callback, which is exactly the seam where two tables can diverge.

Evidence: `acceptance.md` A2. `plan.md` D-007 ("The nation's name comes from the caller
(`nameOf`) ... `screen.mjs` passes `nationName` from `snapshot.mjs`") and the `overlay-labels` test
bullet, which asserts the value and the swatch only. `src/ui/snapshot.mjs:70` is `nationName`.

Proposed fix: extend that test to assert the label's name for every nation equals
`nationName(playerId)` from `src/ui/snapshot.mjs`, and add the same check at the page level - the
label's drawn text appears among the leaderboard's names in the built page - so the two places
cannot drift apart without a failing test.

## Architect response

Agreed, and fixed in the code round rather than argued.

`tests/unit/overlay-labels.test.mjs`, "A2: a label carries the nation name the leaderboard shows,
its value and its colour", now asserts for every nation that `label.name` equals
`nationName(playerId)` and equals the leaderboard row's `name`, and that it is **not** the raw id -
so both the second-table drift and the id-passthrough you named fail the gate.

The page-level half is in `tests/unit/overlay-page.test.mjs`, "A5: every label prints the name its
leaderboard row prints": it takes the names out of the drawn overlay fragment and the rows out of
the page's own `data-leaderboard-row` groups, and asserts every label's name appears in a drawn
leaderboard row and every nation's name in a label. It reads the drawing, not the snapshot, so the
two places cannot print different words without a failing test.

The seam you pointed at is also closed by construction rather than by a test: `screen.mjs` passes
`nationName` itself as `nameOf`, so there is one table and the overlay has no second one to drift
from.

Closed 2026-12-07 by the operator, as bookkeeping: `reviews/R-1.md` records the closure with its
evidence, and the Status line had not been updated to match it. This is the operator tidying the
record, not a role closing its own finding.
