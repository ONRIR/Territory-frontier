# T-010 plan - supply: how far a force can fight from what feeds it

Revision 1, 2026-12-07. Third task of RUN-002. Candidate worktree `.worktrees/architect`.

## What the task asks for

A supply value for every tile a nation owns, derived from the supply sources it has built and the
distance to them through its own land, so that section 4.2's combat formula has a real S factor before
T-012 writes the formula that reads it. Three criteria: the value's range and determinism, the decay and
the isolated floor, and one exported entry point that nothing else duplicates.

## What exists, and what is missing

`src/core/buildings.mjs` (T-009) records a building per tile with a type and a level, and its twelve
types include the three the design document names as supply infrastructure that actually exist today: the
warehouse (storage), the rail station (rail) and the harbour (port). `src/core/ownership.mjs` answers who
owns a tile, `src/core/hex.mjs` gives the six neighbours and an integer distance, and `src/core/map.mjs`
makes water unownable.

Nothing computes a supply value, and nothing in the repository mentions supply at all. Section 4.2's
formula `P = B x T x S x E` has no S, which is exactly the placeholder the task's own "why this id" warns
about.

## Approach

One module, `src/core/supply.mjs`, exporting exactly one function.

1. **One value per tile** (D-001): an integer percentage from 10 to 100. A tile carrying a source is 100,
   the value falls by 4 for each step of distance through the nation's own land, and it floors at 10. So
   the reach is 22 steps before the floor takes over (100 - 4*22 = 12, and 100 - 4*23 = 8 clamps to 10).
2. **The sources are the three T-009 carries** (D-002): warehouse, rail station and harbour, all at full
   strength today. Section 7.5 also names roads and supply bases; neither exists in T-009's twelve, so the
   record says so and the value does not pretend to account for them. A nation with none of the three is
   at the floor everywhere - which is a real opening decision rather than a gap, because a warehouse
   costs 30 gold and D-005's budget affords one in the first two steps.
3. **Distance is a breadth-first walk over the nation's own land** (D-004), from every source at distance
   0, so a tile's value is the best of its distances to any source. Isolation is what the walk cannot
   reach: an owned tile with no path to a source through owned tiles takes the floor.
4. **One entry point** (D-003): `supplyAt({ map, ownership, buildings, playerId, tile })` returning
   `{ ok: true, supply }` or `{ ok: false, reason }` for a tile the nation does not own. Nothing else in
   `src/` computes a supply value, and the A3 test scans the source tree to prove it.

Nothing here ticks, draws or stores anything: the value is a pure function of the map, the ownership, the
buildings and the nation.

## Decisions

| Id | Decision |
|---|---|
| D-001 | The value: an integer percentage 10 to 100, full at a source, minus 4 per step, floored at 10, with the reach that implies. |
| D-002 | The sources: T-009's warehouse, rail station and harbour at full strength; roads and supply bases named by the document and not existing yet; what a nation with no source has. |
| D-003 | One entry point, its signature, and the source-tree scan that keeps a second supply computation out. |
| D-004 | Reachability: breadth-first over the nation's own land from every source, the floor for what it cannot reach, and why distance is measured along owned land rather than as the crow flies. |

## Test plan

`tests/unit/supply.test.mjs`, one test per criterion, named for it:

- **A1**: the value is the same twice on the same state, is an integer in 10..100 for every owned tile of
  a real territory, is never negative, and a tile the nation does not own is refused with a reason rather
  than given a number.
- **A2**: a tile carrying a source is 100; each step away through owned land drops it by exactly 4; a
  tile the nation owns but whose land cannot reach any source is exactly 10; and the reach where the floor
  takes over is pinned (distance 22 is 12, distance 23 is 10). Both the connected and the isolated numbers
  are asserted, not just their ordering.
- **A3**: `supply.mjs` exports exactly one function; that function is the one the test pins; and no other
  file under `src/` computes a supply value - asserted by reading the tree, so a second implementation
  added later fails the test.

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | supply "A1: the value is deterministic, in range, and an unowned tile has none" |
| A2 | supply "A2: a source is full, distance costs four a step, and isolation is the floor" |
| A3 | supply "A3: one exported entry point and no second supply computation in src" |

## Risks, and what is done about it

- **A placeholder inside the formula, the failure T-006 taught.** The number this module returns is the
  number T-012 multiplies by, so the record states the range and the decay as the model's own numbers
  rather than as a stand-in for a later tuning pass.
- **A second supply computation.** T-012 will be tempted to inline "distance to the nearest warehouse" in
  its own formula. D-003 makes the single entry point a tested property of the tree, not a convention.
- **Two sources of truth for a distance.** `hex.mjs` already has a distance function; a crow-flies
  distance would let supply cross water and enemy land. D-004 states the walk and why, and the test pins a
  tile that is close in straight-line distance but unreachable through owned land.
- **Source types that do not exist.** Roads and supply bases are in the document and not in the code. The
  record names both and says the value does not account for them, rather than quietly implying it does.
- **A floor that is also a pass.** A floor of 10 means an isolated force fights at a tenth of its power,
  which section 12.4 asks for ("isolation should cost something without being a death sentence"). The
  record says why 10 and not 0: zero would delete a force rather than weaken it.

## Not doing

No combat, no units, no rendering, no change to the map, the ownership model, the expansion rule, the
ledger, T-008's economy or T-009's buildings.
