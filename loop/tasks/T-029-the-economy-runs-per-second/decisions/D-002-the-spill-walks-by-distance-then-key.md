# D-002 - the spill walks by distance then tile key, and the cap is applied where the man lands

Status: PROPOSED
Decided by: architect

Reason: a single muster point must not throttle a nation whose centre tile is full, and the order in which tiles receive
men has to be the same on every replay. A breadth-first walk from the centre over the nation's own land, ordered by hex
distance from the centre and then by tile key `q,r`, gives both: the nearest tile with room gets the man, and two runs of
the same log put him in the same place. Map order alone would be reproducible but would fill a nation's tiles in the
order the map was generated rather than around its centre, which is not what a muster point means.

The cap is applied where the man lands, not at the pool: `GARRISON_CAP_PER_TILE` under `'per-tile'`, and under `'area'`
the total `ceil(ownedTiles * GARRISON_CAP_TOTAL_PER_TILE)` with `GARRISON_CAP_STACK_PER_TILE` on any one tile. That is
one branch over three constants, which is what makes the two modes playable side by side rather than argued about (the
arc plan's D-008), and it is why the three-tile fixture separates them: three men on one tile is inside an area ceiling
of 3 and outside a per-tile ceiling of 1.

Alternatives considered: **(a) fill in map order** - rejected, reproducible but not a spill; **(b) a queue of tiles kept
on the state** - rejected: it is derived data that a replay would have to reproduce exactly, and the walk is cheap
because it stops at the first tile with room; **(c) cap at the pool** - rejected: the pool would then need to know which
tile the man would land on to know whether it may raise him, which is the walk again, twice.

Consequences: the walk is the one place tile choice happens, so a future "raise in the safest tile" rule has one home to
change, and the cap has one home to change beside it.
