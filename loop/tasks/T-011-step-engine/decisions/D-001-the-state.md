# D-001 - The state object, and what a seed alone decides

**Decision.** A match is a plain object:

```
{ map, ownership, ledger, treasury, buildings, units, taxLevels, tick }
```

`createState({ width, height, seed, players, budget })` builds one and is the only place a match begins:

- the map from `generateMap` and the seed (pure, T-001);
- one start tile per nation, chosen by the demo's own spread rule - land tiles in map order, nation *i*
  of *n* taking the tile at `floor(land.length * (i + 1) / (n + 1))` - claimed through `ownership.setStart`
  and paid for through `expand`, so a nation starts with one owned tile and its budget less that cost;
- an empty building store, no units, `tick: 0`;
- `taxLevels` as a plain object, every nation at `medium` (T-008's `TAX.levels`).

The tax level lives in the state rather than in a command because it is a setting a nation holds across
steps, not an action it takes in one; a later task can add a `set-tax` command without moving the field.

**The demo world is not a match.** `src/ui/screen.mjs` builds a display fixture with two 40-tile
territories at turn 12, and it stays as it is - it is what the page draws and what the layout tests
measure. `createState` is the match opening: one tile per nation, tick 0, no buildings. T-014 opens a
match through `createState` and may still draw the demo fixture for its own tests; the two must not be
confused, and this record says which is which.

**Why a plain object and not a class.** Every store in this codebase is a closure with methods
(`createOwnership`, `createLedger`, `createTreasury`, `createBuildings`); the state is the thing that
holds them, and keeping it a plain object means a test can build one by hand, and a replay can build one
from four arguments, without a constructor that hides what is in it.

**What is not in the state.** Nothing derived: no cached yield, no supply field, no leaderboard, no
per-step income. Every one of those is recomputed by the module that owns it, so no stored value can
drift from the systems it describes.

## Revision 2 - the mutation contract, and what the state does not hold

**`step` mutates the state it is given and returns that same object.** Not a copy, not a rebuilt state:
every store in the state is a closure over its own map, so a "new" state would either share those maps
(a copy that is not one) or have to be re-derived from bytes, which is a second implementation of every
rule. The contract is: `step({ state, commands })` writes into `state` and returns `state`, so
`returned.state === state` always, and a caller that needs the previous bytes takes them as a string
before stepping. A1 asserts it three ways - the returned object is the same object, a snapshot string
taken before the step still reads the old tick afterwards, and a second step on that same object lands
on tick 2.

**Why that is the honest contract rather than the convenient one.** `applyIncome` already writes through
`state.ledger` and `state.treasury`; pretending a step returns a fresh state would be a promise the
modules cannot keep without being rewritten. A record that says what the code does is worth more than a
purity the code does not have, and T-012, T-013 and the later server tick all get the same sentence.

**The map-control predicate is derived, so it is in neither the state nor the byte form.** `mapController`
(D-007) is a pure function of the map and the ownership; storing its answer would create a second source
of truth that could disagree with the tiles, and writing it into the byte form would make every byte
comparison in T-001 to T-010 invalid for a value nobody asked to persist. It is recomputed by whoever
needs it, exactly like the yield and the supply value.
