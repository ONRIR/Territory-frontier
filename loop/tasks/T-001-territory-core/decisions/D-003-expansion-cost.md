# D-003 - Expansion cost, refusal rules, start tiles

Status: ACCEPTED - T-001-territory-core reached DONE at candidate 1efb98ab, gate PASS (pass=55 fail=0, `loop/tasks/T-001-territory-core/gate/gate-r3-main.log`)
Decided by: architect

## Cost

The design (section 3) wants fast expansion in the spirit of Territorial.io, so cost has to
be cheap next door and expensive across the map, and it has to be an integer so balance
arithmetic never accumulates float error.

    base            = 10
    distanceFactor  = 1 + 2 * max(0, distance - 1)  // clamped: 0 and 1 both cost the base rate
    terrainFactor   = terrain.difficulty            // 1 plains .. 4 mountains
    valueFactor     = 1 + floor(resource / 4)       // D-004 caps resource at 12, so 1..4
    cost            = ceil(base * distanceFactor * terrainFactor * valueFactor / 4)

All integer arithmetic; `cost` is at least 1 for any legal target. `distance` is the hex
distance from the nearest tile the player already owns. A player's first tile is at distance 0
and an adjacent tile is at distance 1, and the clamp makes both cost the base rate. Without the
clamp, distance 0 gives a factor of -1 and a negative price - which is how O-9 was raised.

Worked table, computed from the four lines above rather than transcribed, over the range D-004
actually produces (resource 0..12):

| distance | terrain difficulty | resource | valueFactor | cost |
|---|---|---|---|---|
| 0 | 1 | 0 | 1 | 3 |
| 0 | 1 | 12 | 4 | 10 |
| 1 | 1 | 0 | 1 | 3 |
| 1 | 1 | 4 | 2 | 5 |
| 1 | 1 | 8 | 3 | 8 |
| 1 | 1 | 12 | 4 | 10 |
| 1 | 4 | 0 | 1 | 10 |
| 1 | 4 | 12 | 4 | 40 |
| 2 | 1 | 0 | 1 | 8 |
| 3 | 2 | 0 | 1 | 25 |
| 3 | 2 | 12 | 4 | 100 |

The value term moves the price at every step, which is what the decision claims, and the first
row is the price of a player's first tile: 3, a positive integer, deducted exactly like any
other expansion.

Alternatives considered: a flat cost per tile (no strategic pressure); cost proportional to the
target's population (makes fertile land unaffordable early, which reads as a bug to a player).

## Refusal rules

Checked in this order, before any mutation:

1. the target is on the map;
2. the target is not water. Land expansion cannot take a sea tile; naval movement (design
   section 5) is a later task and will add its own rule rather than loosen this one;
3. the target is not already owned by this player (a no-op is not an expansion);
4. the player may reach it: if the player owns no tiles, the target is that player's designated
   start tile; if the player owns at least one tile, the target is adjacent to a tile the
   player owns;
5. the player's ledger balance (D-005) is at least the quoted cost.

## Start tiles

A player's first tile has to come from somewhere that is not adjacency, so each player has one
designated start tile, held by `Ownership`:

- `setStart(playerId, {q, r})` records it. Refused if the tile is off the map, if it is water,
  or if it is already another player's start. Setting the same player's start again to the
  same tile is a no-op.
- `startOf(playerId)` returns the tile or `null`.
- A player with no start tile can never expand; `canExpand` returns `{ ok: false, reason }`
  saying so, rather than falling back to adjacency on an empty set of owned tiles.

Alternatives considered: derive the start from the first tile the player takes (circular: you
need a legal first move to take one); let a player start anywhere (defeats the point of a
start position, and makes A9's adjacency rule meaningless for the first move).

## Consequences

The constants are placeholders. Tuning them is a later task, and the formula is one exported
function so tuning does not touch the rules. The five rules are ordered deliberately: an
unaffordable expansion is refused last, so the reason a player sees is the most specific one
available.
