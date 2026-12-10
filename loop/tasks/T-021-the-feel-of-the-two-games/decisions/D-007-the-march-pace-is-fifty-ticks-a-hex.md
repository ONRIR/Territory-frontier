# D-007 - a hex takes 50 ticks to cross, so infantry cross the 24-column map in two minutes

Status: PROPOSED
Decided by: architect

Reason: the owner's second point of 2026-12-10 is that infantry cross the map in roughly two minutes, not twelve, and that
the final number is his after he sees it. The arithmetic from the tree: `MATCH_SETUP.width = 24` at `src/core/match.mjs:19`,
and today's pace is `TICKS_PER_STEP / speed` = 300 ticks a hex at speed 1, one hex per 30 seconds, which is 24 hexes in
720 seconds, **12 minutes**. Two minutes over 24 hexes is 5 seconds a hex, which at `TICKS_PER_SECOND = 10` is
**`MARCH_TICKS_PER_HEX = 50`**. So the constant moves from 300 to 50, and the six-fold change is the one he authorised.

The number is a dial and not a fact about the game: it is exported from `src/core/dials.mjs` (D-006), and the test that
pins the crossing time reads the dial rather than a literal, so moving it to 40 or 60 is a one-line change with the test
following it. What is pinned is the arithmetic: 24 hops at `MARCH_TICKS_PER_HEX / TICKS_PER_SECOND` seconds, and the
assertion that it is between 90 and 150 seconds, which is "about two minutes" as a range rather than a false precision.

Alternatives considered: **(a) keep 30 seconds a hex and make the map smaller** - rejected: the map size is in the design
document and in every measurement this task has taken; changing it would move the cost of everything else to fix the feel
of one thing. **(b) make the pace depend on the unit type** - deferred, not rejected: `speed` already exists per unit, and
a scout that is faster than infantry is a balance decision the owner has not made. `MARCH_TICKS_PER_HEX` is the pace of a
unit at speed 1, and the existing per-unit `speed` divides it, so the shape is already there for him to use. **(c) a
per-hop cost in tile-seconds that terrain modifies** - deferred to the terrain question, which the plan already names as
out of this arc.

Consequences: a march across the map is two minutes of game time, so a 30-second step is 12 hops and the AI's decision
cycle now spans a quarter of a full crossing. Balance numbers that assumed a slow army - the value of holding a border,
the cost of being caught out of position - move with it, and the owner sees that on the video before anything else is
built on it. The march's tick arithmetic is in one place, so a pace change is also a one-line change to the demonstration.
