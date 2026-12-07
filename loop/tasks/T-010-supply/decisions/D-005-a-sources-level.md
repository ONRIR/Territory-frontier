# D-005 - A source's level buys free steps of reach (O-1)

**Decision.** A source at level L supplies its own tile and the L-1 steps beyond it at full value; from
there the value falls by four a step as usual. In the code the level shifts the distance before the
decay: `value = 100 - 4 * max(0, distance - (level - 1))`.

So a level-1 warehouse reaches 22 steps before the floor, a level-3 warehouse reaches 24, and a
level-5 warehouse reaches 26, with the first four steps at full value.

**Why a level had to do something.** T-009's D-001 scales a building's production and upkeep by its
level, and its D-002 prices an upgrade as the difference between two levels: a warehouse to level 5
costs 245 gold in upgrades and four more gold of upkeep a step. Under revision 1 of this record that
bought nothing at all - the same 100 at the same tile - so a player who upgraded a warehouse was 245
gold and four upkeep a step worse off for no return. That is a trap, and the reviewer was right to call
it one.

**Why reach and not the value.** The value at a source's own tile is already the maximum, 100, so a
level cannot raise it without leaving the stated range. What a bigger depot plausibly does is carry
supply further, and reach is the one axis of this model with room in it. Scaling the decay instead
(four a step at level 1, three at level 2) was the other candidate and was rejected: at level 3 the
decay would be two a step and one source would cover the whole 24x18 map, which deletes the network
rather than strengthening one node of it.

**What it costs, and what it does not.** 245 gold buys four steps of reach - about a sixth of the map's
width, which is a real gain for a nation whose territory is long rather than round, and a small one for
a compact nation. The record says so rather than pretending the upgrade is always worth it: it is a
choice, and a nation that never upgrades a warehouse loses nothing it needs. The level does not change
the floor, the decay, or the value at a source's own tile, and it does not make a level-5 warehouse
count as more than one source.

**Mixed levels are the best of the sources, not the nearest.** Each source is walked with its own free
steps and the tile takes the highest value any of them gives it, so a level-5 warehouse four steps
further away can beat a level-1 one next door. The A2 test pins the plain case (two level-1 sources)
and the O-1 test pins the level ladder; the combination is the same `max` the code already takes.

**Mutation.** Setting `free = 0` - which is exactly revision 1's behaviour - fails the O-1 test at
level 3's second step, so the level's effect is pinned rather than described.
