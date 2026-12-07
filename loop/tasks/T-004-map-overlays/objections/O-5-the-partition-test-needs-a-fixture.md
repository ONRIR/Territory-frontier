# O-5 - The coastal partition test cannot fail on the demo map

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: minor

Reason: D-004 partitions the coastal water - each water tile with an owned neighbour goes to one
nation, ties to the lower id - and O-3 was closed on that rule. The test the plan describes asserts
it over "every water tile with an owned neighbour", without saying which map. On the demo map that
test proves nothing: I measured `demoWorld(DEMO)` and no water tile in it has owned neighbours from
two nations at all, so a per-nation implementation that put two sea icons on one hex the moment a
coast was shared would pass it. A test that cannot fail on the map it runs against is not proof of
the rule.

The tie-break half has the same problem: the demo has no tile where two nations have the same number
of owned neighbours, so "ties to the lower id" is never exercised either.

Evidence: `plan.md` D-004 (the partition and the tie-break) and the `overlay-icons` bullet "A3: the
coastal partition gives every water tile to one nation". Measured on the demo: p1 3 coastal tiles,
p2 7, and zero water tiles touching both nations.

Proposed fix: state that the test builds its own small map - three tiles of one nation and three of
another around a single water tile, plus a second fixture where the counts tie - and assert the
partition and the tie-break on it, with the demo case kept as the "every water tile is in exactly
one set" check. Name the fixture in the test bullet so the code round cannot write the test against
the demo and call it proved.

## Architect response

Agreed - the demo cannot fail that test, and the test now says which map it runs on.

`tests/unit/overlay-icons.test.mjs`, "A3: the coast belongs to one nation, the one with the most
owned neighbours, ties to the lower id", builds three maps through `coastFixture`, each a single
water tile at `0,0` with the land around it and the owned tiles named in the test:

- three of one nation against two of another: the majority takes the tile;
- two against two: the tie goes to the lower id;
- two against one nation against three of the other: the third case is there so the rule cannot be
  "always p1" and still pass.

Each fixture asserts it has exactly one coastal water tile, so a fixture that stopped exercising
the rule fails instead of passing quietly. The demo case is kept as the check you described - every
water tile with an owned neighbour is in the partition exactly once, and the nation it went to is
the one the independently counted neighbours say it should be.

The tie-break is exercised, not just stated: the 2-2 fixture would give `p2` under "first nation
wins" and under any order-dependent implementation.

Closed 2026-12-07 by the operator, as bookkeeping: `reviews/R-1.md` records the closure with its
evidence, and the Status line had not been updated to match it. This is the operator tidying the
record, not a role closing its own finding.
