# O-4 - The label test's title promises the name, and nothing asserts it

Status: OPEN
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
