# D-003 - Expansion cost, refusal rules, start tiles

Status: PROPOSED
Decided by: architect

## Cost

The design (section 3) wants fast expansion in the spirit of Territorial.io, so cost has to
be cheap next door and expensive across the map, and it has to be an integer so balance
arithmetic never accumulates float error.

    base            = 10
    distanceFactor  = 1 + 2 * (distance - 1)        // the nearest owned tile is distance 1
    terrainFactor   = terrain.difficulty            // 1 plains .. 4 mountains
    valueFactor     = 1 + floor(resource / 4)       // D-004 caps resource at 12, so 1..4
    cost            = ceil(base * distanceFactor * terrainFactor * valueFactor / 4)

All integer arithmetic; `cost` is at least 1 for any legal target. `distance` is the hex
distance from the nearest tile the player already owns; for a player's first tile it is 0 and
the distance factor is 1.

Worked over the range D-004 actually produces (resource 0..12):

    cost(d=1, t=1): resource 0 -> 3    resource 4 -> 5    resource 8 -> 8    resource 12 -> 10
    cost(d=1, t=4): resource 0 -> 10   resource 12 -> 40
    cost(d=3, t=2): resource 0 -> 25   resource 12 -> 63

The value term moves the price at every step, which is what the decision claims.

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
