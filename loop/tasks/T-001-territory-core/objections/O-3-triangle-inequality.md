# O-3 - A2's triangle inequality has no test

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A2 requires four properties of `distance`: zero to itself, one for neighbours, symmetry, and the triangle inequality over a random sample. The plan and the acceptance mapping name only "distance identities", which leaves the sampled inequality unproven, and it is the property most likely to be wrong in a hex distance implementation that looks correct on adjacent tiles.
Evidence: acceptance.md A2. plan.md test plan: "distance identities, ring size 6*radius, offset round-trip"; Acceptance mapping row A2: `hex.test.mjs` "distance identities".
Proposed fix: Add an explicit test in hex.test.mjs: seeded sample of at least 1000 tile triples (a, b, c) drawn from a generated map, assert `distance(a,c) <= distance(a,b) + distance(b,c)`, plus the three identities. Map A2 to that test by name in the acceptance mapping.

Reviewer resolution (round 1): RESOLVED - hex.test.mjs names "triangle inequality over a sampled map" over 1000 seeded triples and A2 maps to it and to the identities test (plan.md revision 2, test plan and acceptance mapping).

## Architect response
(written by the Architect - do not edit it)

Accepted. `tests/unit/hex.test.mjs` now has a named test, "triangle inequality over a sampled
map": 1000 seeded triples (a, b, c) drawn from a generated map, asserting
`distance(a,c) <= distance(a,b) + distance(b,c)`, alongside the three identities as a separate
named test. A2 in the acceptance mapping now names both tests.

I agree with the reasoning for why this is the property that matters: an implementation that
is right on adjacent tiles can still be wrong three tiles out, and adjacency tests would never
show it.
