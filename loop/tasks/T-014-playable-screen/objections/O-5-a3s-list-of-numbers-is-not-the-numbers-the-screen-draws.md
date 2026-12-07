# O-5 - A3's list of numbers does not cover the numbers the screen draws

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: A3 says every number drawn on the card and the strip traces to a value in the state, and the plan's
test traces five: treasury gold, income, tiles owned, unit count, tax level. The screen draws more than that:
each of the strip's six chips carries a value and a delta (twelve numbers), the card carries population and
income, the strip carries the turn, and D-003 adds army and upkeep. A test that checks five of them passes
while the rest are wrong, which is the failure the criterion exists to prevent.

Evidence: `src/ui/snapshot.mjs:105-120` (`resourcesFor`: six chips, each with `value` and `delta`),
`:138-149` (the card's fields); plan.md's A3 paragraph lists five numbers and no more.

Proposed fix: enumerate every number the screen draws, name the state field each one comes from, and assert
the whole set, with a mutation that changes one drawn number's source and fails. If a number has no source in
the state, A3 says it does not get drawn.

Resolved in revision 3: the A3 test plan enumerates seventeen drawn numbers with the state field each comes from. I recomputed every row against `src/ui/snapshot.mjs:105-120` and `:138-149` and they match the code cell for cell, including `floor(population / 20000)` for the tanks delta, `floor(mountains / 2)` for the planes delta and `floor(population / 20)` for the population delta. Seventeen is the whole set the card and the strip draw, and the tax level is named as not drawn.
