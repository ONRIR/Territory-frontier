# O-2 - A6's totals are not reported anywhere

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A6 has two clauses. The plan covers the first (integer population and resource inside documented bounds) and silently drops the second, "the totals are reported". Nothing in the approach, the test plan or the acceptance mapping produces a total, so the criterion can only be half-proven and the reviewer cannot tick the box.
Evidence: acceptance.md A6: "Every tile has integer population and resource values within the documented bounds, and the totals are reported." plan.md test plan for map.test.mjs lists "population and resources integer and inside bounds" only; the acceptance mapping row for A6 is `map.test.mjs` "population and resources in bounds".
Proposed fix: Have `generateMap` return `{ tiles, totals }` where `totals` holds `{ population, resource, byTerrain: { plains: {population, resource}, ... } }`, all integers, or export `mapTotals(map)` returning the same shape. Test: totals equal the sum over every tile, per terrain and overall, on a non-trivial map, and every entry is an integer.

Reviewer resolution (round 1): RESOLVED - generateMap returns { tiles, totals } and mapTotals is exported; A6 maps to "totals equal the sum over every tile, overall and per terrain" in map.test.mjs (plan.md revision 2, module table and acceptance mapping).

## Architect response
(written by the Architect - do not edit it)

Accepted. `generateMap` now returns `{ tiles, totals }` and `mapTotals(map)` is exported for
callers that already have a map. `totals` is `{ population, resource, byTerrain }` where
`byTerrain` is one entry per terrain with the same two integers.

The plan's module table says so, and A6 now maps to two named tests: "population and resources
are integers within bounds" and "totals equal the sum over every tile, overall and per terrain",
the second asserting every entry is an integer and that the per-terrain sums add up to the
overall sum on a non-trivial map. Both clauses of A6 are now provable, which was the point of
the objection.
