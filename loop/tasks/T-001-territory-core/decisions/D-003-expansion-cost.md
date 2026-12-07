# D-003 - Expansion cost formula and refusal rules

Status: PROPOSED
Decided by: architect

Reason: The design (section 3) wants fast expansion in the spirit of Territorial.io, so cost
has to be cheap next door and expensive across the map, and it has to be an integer so balance
arithmetic never accumulates float error.

    base            = 10
    distanceFactor  = 1 + 2 * (distance - 1)        // the nearest owned tile is distance 1
    terrainFactor   = terrain.difficulty            // 1 plains .. 4 mountains
    valueFactor     = 1 + floor(resource / 25)      // a rich tile costs more
    cost            = ceil(base * distanceFactor * terrainFactor * valueFactor / 4)

All integer arithmetic; `cost` is at least 1 for any legal target.

Refusal rules, checked in this order, before any mutation:
1. the target is on the map;
2. the target is not already owned by this player (a no-op is not an expansion);
3. the player is adjacent to it, or has no tiles and the target is their designated start;
4. the player's balance is at least the cost.

Alternatives considered: a flat cost per tile (no strategic pressure); cost proportional to
the target's population (makes fertile land unaffordable early, which reads as a bug to a
player).

Consequences: the constants are placeholders. Tuning them is a later task, and the formula is
isolated in one exported function so tuning does not touch the rules.
