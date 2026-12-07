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
