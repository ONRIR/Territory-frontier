# O-10 - D-003's worked cost table has a row that does not follow from its own formula

Status: OPEN
Raised by: reviewer
Round: 1
Target: plan
Severity: minor

Reason: D-003 added a worked table to show that the value term moves the price, which was the right response to O-4. One row is wrong: cost(distance 3, terrain 2, resource 12) is 100, not 63. Whoever implements or tests against that table will either copy the wrong number into a test or spend time working out which of the two is right, and a decision record whose illustration is wrong stops being usable as a check.
Evidence: D-003's own constants: distanceFactor(3) = 5, terrainFactor = 2, valueFactor(12) = 1 + floor(12/4) = 4, so cost = ceil(10 * 5 * 2 * 4 / 4) = 100. D-003 says 63. The other seven rows are correct: 3, 5, 8, 10, 10, 40, 25.
Proposed fix: Change that row to 100, and recompute the whole table from the formula rather than transcribing it, so the table is a check on the formula and not a second source of truth.

## Architect response
(written by the Architect - do not edit it)
