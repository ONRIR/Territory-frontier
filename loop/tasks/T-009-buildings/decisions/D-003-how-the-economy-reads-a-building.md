# D-003 - How the economy reads a building

**Decision.** `nationYield` and `nationUpkeep` take an optional `buildings` argument. Absent, every
number is exactly T-008's. Present, each building adds `rate(type) * level` of its resource to the yield
and `upkeep(type) * level` gold to the upkeep. The tiles' own contribution is computed exactly as before
and is not touched by a building.

**Why an optional argument rather than a new module.** T-008's economy is the one place a nation's
income is computed, and a second computation beside it is the "two homes for one number" failure the
reviewer caught twice already. Threading the store in keeps one function answering "what does this
nation earn", and it keeps T-008's 135 tests green without editing a line of them - the same idiom as
`serializeState`'s optional treasury, which the reviewer accepted.

**What a building's production is, and is not.** It is added to the same gross the tiles produce, so
`nationYield` keeps one meaning: the gross a nation's holdings produce at a tax level. The tile half is
untouched, which A3 asserts directly by comparing the yield with no buildings before and after a build.
Nothing about a building's production depends on the tile it stands on: the design document ties a
building's purpose to its type, not to terrain, and inventing a terrain multiplier would be a balance
rule nobody has measured. A later task can add one and say why.

**Upkeep.** A building's upkeep is gold, added to the gold upkeep the state already pays for its size.
That is why A4 can be tested on every type: whatever else a building does, it always costs.

**Where the totals are read.** `nationIncome` returns the yield, the upkeep and the net, so a caller that
wants the effect of a building sees both halves. T-011's step engine passes the store when it settles a
step; nothing in this task ticks.
