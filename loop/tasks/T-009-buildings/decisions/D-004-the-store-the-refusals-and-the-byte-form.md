# D-004 - The store, the four refusals, and the building lines

**Decision.** A buildings store keyed by tile, one building per tile, holding a type and a level:
`buildingAt(tile)`, `build({ map, ownership, ledger, playerId, tile, type, level })`,
`upgrade({ ... })`, and `entries()` sorted by player and then by tile.

**The four refusals, in this order, each checked before anything is written:**

1. **a tile the nation does not own** - refused with the owner's name when there is one;
2. **a tile that already carries a building** - refused naming the type and level already there;
3. **a level above five** - refused, not clamped, and a level below one or a non-integer likewise;
4. **a cost it cannot pay** - refused through T-008's `spend`, which is all-or-nothing, so a refusal
   leaves the ledger and every stock byte-identical.

Order matters for the reason: ownership and occupancy are facts about the tile, cost is a fact about the
nation, and a caller that asks to build on a tile it does not own should be told that rather than told
it is poor. An upgrade on a tile with no building is a fifth refusal with its own reason - "there is no
building to upgrade" - because it must not silently create one (A2's third clause).

**The byte form gains one line per building**, after the `resource:` lines and before the `start:` lines,
sorted by player and then by tile in map order (the same order the tile lines use):

```
building:<player>:<q>,<r>:<type>:<level>
```

All four fields are integers or a name, so the line is stable and a state with a different level differs
in one line. `serializeState` takes the store optionally, exactly as it takes the treasury: a caller that
passes neither gets T-001's bytes.

**Why the level is in the line and the cost is not.** The level is state; the cost is a function of the
type and the level, so writing it would be a second copy of the record's table in every state.
