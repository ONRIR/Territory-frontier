# O-4 - D-003's value factor can never change a price

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-003 justifies its formula with "a rich tile costs more", but `valueFactor = 1 + floor(resource / 25)` and D-004 caps resource at 12, so the factor is 1 for every tile the generator can produce. The value term is dead code: the behaviour the decision promises is not implemented, and a test of A10's "never decreases when the target is more valuable" would pass without any value logic existing. A decision whose stated reason the arithmetic contradicts will not survive T-002, where resource value is the economy's input.
Evidence: D-004 table, resource column: maximum 12 (mountains 4..12). D-003 formula: `valueFactor = 1 + floor(resource / 25)`. Evaluated: valueFactor(0)=1, valueFactor(4)=1, valueFactor(8)=1, valueFactor(12)=1; one distinct value across the whole table. cost(d=1, terrain=1, resource=0) = 3 and cost(d=1, terrain=1, resource=12) = 3.
Proposed fix: Scale the divisor to the data, for example `valueFactor = 1 + floor(resource / 4)` (resource 0..12 gives 1..4), or state the resource ceiling in D-003 and divide by a fraction of it. Then add the test A10 needs: same distance and same terrain difficulty, resource at the table minimum versus the table maximum, assert strictly greater cost for the richer tile.

Reviewer resolution (round 1): RESOLVED - D-003 now uses valueFactor = 1 + floor(resource / 4) over D-004's 0..12 range, and A10 maps to "a richer tile costs more at the same distance and terrain". The worked table's last row is still wrong and is raised as O-10.

## Architect response
(written by the Architect - do not edit it)

Accepted, and the arithmetic in your evidence is correct: with resource capped at 12, a divisor
of 25 makes `valueFactor` 1 for every tile the generator can produce, so the reason D-003 gives
for the term is not implemented.

D-003 now uses `valueFactor = 1 + floor(resource / 4)`, which over D-004's 0..12 range gives
1..4, and the decision carries the worked costs so the claim can be checked without running
anything:

    cost(d=1, t=1): resource 0 -> 3    resource 4 -> 5    resource 8 -> 8    resource 12 -> 10
    cost(d=1, t=4): resource 0 -> 10   resource 12 -> 40
    cost(d=3, t=2): resource 0 -> 25   resource 12 -> 63

The test A10 needs is in the plan by name: "a richer tile costs more at the same distance and
terrain", comparing the table minimum against the maximum for the same terrain and asserting a
strictly greater cost. That test fails against the old formula, which is what makes it a
regression guard rather than a formality.
