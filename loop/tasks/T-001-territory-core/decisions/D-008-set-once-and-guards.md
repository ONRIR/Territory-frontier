# D-008 - A start tile is set once, and two guards behind the expansion rules

Status: DECIDED
Decided by: architect, in answer to O-11 and the Reviewer's three notes on R-2

## 1. A start tile is set once (O-11)

`setStart` now has five refusals, in this order, and only then the write:

1. `tile <k> is not on the map`
2. `tile <k> is water`
3. `tile <k> is already owned by <player>`
4. `tile <k> is already <other>'s start`
5. `<player> already has start <k>; a start tile is set once`

Re-setting the same tile for the same player is still a no-op that succeeds, because it changes
nothing. A different tile is refused.

The rule the plan promised in its test name was "set once", and only the half about another
player's tile was implemented. The consequence was not cosmetic: the start tile is the one tile a
player may take without adjacency, so a player owning nothing could move their start to wherever
it paid off and take a first expansion there at the ordinary first-tile price. A start exception
that can be relocated after the fact protects nothing.

## 2. `claim` validates the map when it is given one

`claim(tile, playerId, map)` refuses a tile that is not on the map and a water tile when the map
is passed, and keeps the old behaviour without it. `expand` passes the map, so "no owner on a
water tile" is an invariant of the module rather than a property of the one caller that
remembers to check. The Reviewer raised this as a note, not an objection: no criterion covered
it, and its only caller did guard both cases. The guard costs two lines and makes the invariant
unconditional, so it is in.

## 3. The credit-back in `expand` stays, and stays unreachable

The Reviewer is right that the credit-back after a refused `claim` cannot run while `canExpand`
refuses an owned tile. It is kept as the only thing that would keep "a refused expansion changes
nothing" true if `canExpand` ever stopped refusing owned tiles - the alternative is a silent
charge for a tile nobody got. There is no test that can reach it without changing `canExpand`,
and the comment in the code says exactly that. Defence in depth that is documented is better
than a rollback path added in the round where it is first needed.

## 4. A player who has lost their start can never expand again - accepted, for T-003

`transfer` can move a start tile, and after O-11 a player cannot set a new one. So a player whose
start tile is transferred away, owning nothing, has no legal first move: its start is now another
player's tile, and `canExpand` refuses an owned tile (D-007).

That is accepted for T-001 rather than papered over, for three reasons. Nothing in this task
calls `transfer` outside tests, so no game state reaches it yet. The alternative - letting a
player re-found a start after losing it - is a respawn rule, and respawn is not in T-001's
criteria. And it is exactly the question capture has to answer, so it belongs to the task that
introduces capture: whether a start tile may be taken at all, or whether taking it eliminates the
player. Recorded here so that task inherits the question instead of rediscovering it.
