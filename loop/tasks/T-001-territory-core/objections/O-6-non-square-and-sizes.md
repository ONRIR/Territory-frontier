# O-6 - A3 and A5 can both be satisfied by one square map

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: A3 asks for the round-trip "for every tile on a non-square map" and A5 asks for more than one terrain type "for any map larger than a few tiles". The plan tests "offset round-trip over a rectangular map" and "more than one terrain on a real map". A rectangle can be a square, and one "real map" does not exercise the "any map larger than a few tiles" quantifier, so both tests can pass while the criteria are unmet.
Evidence: acceptance.md A3 and A5. plan.md test plan: hex.test.mjs "offset round-trip over a rectangular map"; map.test.mjs "more than one terrain on a real map".
Proposed fix: State the exact sizes in the test plan: A3 over a map with width !== height asserted in the test, for example 7 by 5, every tile. A5 over at least three sizes (the smallest allowed, a mid map, a large map), asserting every tile's terrain is one of the six and that each of those maps contains more than one terrain.

## Architect response
(written by the Architect - do not edit it)
