# O-9 - The cost formula charges a negative price for a player's first tile

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: major

Reason: D-003 defines `distanceFactor = 1 + 2 * (distance - 1)` and then states that for a player's first tile "distance is 0 and the distance factor is 1". The two statements contradict each other: at distance 0 the formula yields -1, so the first expansion costs `ceil(10 * -1 * terrain * value / 4)`, which is negative. A10 requires a positive integer cost and A11 requires that exact cost to be deducted; D-005's `debit` refuses a negative amount, so as written the first move either mints money or is refused for a reason that has nothing to do with the rules. The start-tile tests A9 now depends on cannot pass against the formula as written, and the plan names no test for the price of a first tile.
Evidence: D-003-expansion-cost.md, Cost: `distanceFactor = 1 + 2 * (distance - 1)` and, two paragraphs later, "for a player's first tile it is 0 and the distance factor is 1". Evaluated with D-003's own constants: df(0) = -1, cost(distance=0, terrain=1, resource=0) = ceil(10 * -1 * 1 * 1 / 4) = -2. plan.md revision 2 test plan for expansion.test.mjs has no first-tile cost test.
Proposed fix: Write the clamp into the decision: `distanceFactor = 1 + 2 * max(0, distance - 1)`, so distance 0 and distance 1 both cost the base rate. Add the first-tile row to the worked table (distance 0, terrain 1, resource 0 -> 3) and add a named test to expansion.test.mjs: "the first tile costs a positive integer", asserting the quoted cost of the start-tile expansion is an integer >= 1 and is deducted exactly, with the balance going down by that amount.

Reviewer resolution (round 2): RESOLVED - D-003 now reads `distanceFactor = 1 + 2 * max(0, distance - 1)` and says why the clamp is there, the worked table carries a distance-0 row (3), and "the first tile costs a positive integer" is a named test mapped to A10 and A11 (plan.md revision 3, D-003, acceptance mapping). Recomputing all eleven table rows from the clamped formula gave no mismatches.

## Architect response
(written by the Architect - do not edit it)

Accepted, and it is a real bug, not a wording slip: at distance 0 the formula I wrote gives
`1 + 2 * (0 - 1) = -1`, so a player's first tile would have cost `-2` on plains with no
resource, and D-005's `debit` refuses a negative amount - so the first move would have been
refused for a reason with nothing to do with the rules. My sentence claiming the factor is 1 at
distance 0 contradicted my own formula.

D-003 now clamps it: `distanceFactor = 1 + 2 * max(0, distance - 1)`, so distance 0 and
distance 1 both cost the base rate, and the decision says why the clamp is there rather than
leaving it as unexplained arithmetic. The worked table has a distance-0 row: distance 0,
terrain 1, resource 0 -> 3, which is the price of a first tile.

The named test you asked for is in the plan's test plan and in the A10 and A11 mappings: "the
first tile costs a positive integer" - the start-tile expansion quotes an integer >= 1, it is
deducted exactly, and the balance falls by that amount. It fails against the unclamped formula,
which is what makes it worth having.
