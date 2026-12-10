# D-007 - a hex takes 17 ticks to cross, so infantry cross his 72-column map in two minutes

The file keeps the name the first version of this decision gave it, because renaming it deletes a tracked file and that
needs the human's approval; the number it holds is 17, and the paragraph below says why the 50 the name carries is
superseded rather than dropped.

Status: PROPOSED
Decided by: architect

Reason: the owner's second point of 2026-12-10 is that infantry cross the map in roughly two minutes, not twelve, and that
the final number is his after he sees it. On the same day he set the map's density at 72x54, 3,888 hexes (D-010), and the
crossing time he named is what fixes the pace: 120 seconds at `TICKS_PER_SECOND = 10` over `MAP_WIDTH = 72` columns is
16.67 ticks a hex, so **`MARCH_TICKS_PER_HEX = 17`**, and a full crossing is 122 seconds.

The first version of this decision said **50** ticks a hex, and its arithmetic was right for the map the tree carried then:
`MATCH_SETUP.width = 24` at `src/core/match.mjs:19`, two minutes over 24 hexes, 5 seconds a hex. At his density of 72
columns the same 50 would be six minutes across, so the number follows the crossing time he set rather than the old map's
width. Today's pace is `TICKS_PER_STEP / speed` = 300 ticks a hex at speed 1, one hex per 30 seconds, which crosses the
72-column map in 36 minutes.

The number is a dial and not a fact about the game: it is exported from `src/core/dials.mjs` (D-006), and the test that
pins the crossing time reads the dial rather than a literal, so moving it to 20 or 30 is a one-line change with the test
following it. What is pinned is the arithmetic: `MAP_WIDTH` hops at `MARCH_TICKS_PER_HEX / TICKS_PER_SECOND` seconds, and
the assertion that it is between 90 and 150 seconds, which is "about two minutes" as a range rather than a false precision.

Alternatives considered: **(a) keep 50 and accept six minutes at the new density** - rejected: it contradicts the crossing
time he named, and the density is the newer of his two decisions. **(b) keep 30 seconds a hex and make the map smaller** -
rejected: he chose the density, and the map size is what the cost of everything else is measured against. **(c) make the
pace depend on the unit type** - deferred, not rejected: `speed` already exists per unit, and a scout faster than infantry
is a balance decision the owner has not made. `MARCH_TICKS_PER_HEX` is the pace of a unit at speed 1, and the existing
per-unit `speed` divides it, so the shape is already there for him to use. **(d) a per-hop cost in tile-seconds that
terrain modifies** - deferred to the terrain question, which the plan names as out of this arc.

Consequences: a crossing is two minutes of game time, so a 30-second step is 18 hops and the AI's decision cycle spans a
quarter of a crossing. Balance numbers that assumed a slow army - the value of holding a border, the cost of being caught
out of position - move with it, and the owner sees that on the video before anything else is built on it. The march's tick
arithmetic is in one place, so a pace change is also a one-line change to the demonstration.
