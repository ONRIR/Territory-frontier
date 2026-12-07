# Plan - T-001 core territory model (revision 3)

Revision 2 answered the eight objections from review R-0-plan. Revision 3 answers the two that
review R-1-plan raised in the cost arithmetic, plus its note on A8. What changed, and for which
objection, is the last section of this file.

## Understanding

The task asks for the data layer of the map and the territory rules, and for nothing that
draws, ticks or listens. Concretely: a hex grid I can address and walk; a seeded generator
that fills that grid with the six terrains from the design plus population and resources and
reports the totals; a record of who owns what that cannot drift, with one designated start
tile per player; a ledger that holds each player's balance; and the rule that decides whether
a player may take a tile and what it costs, with the arithmetic that refuses rather than goes
negative. Plus a canonical serializer, because the determinism criterion is stated in bytes.

It does not ask for balance tuning, for combat, or for the political and economic kinds of
control the design mentions (section 3). Those read this model later; D-002 now says which of
the three kinds the owner field is, so they have somewhere to attach.

## Approach

Seven modules, each with one job, no circular imports, no dependencies:

| File | Responsibility | Depends on |
|---|---|---|
| `src/core/hex.mjs` | axial coordinates, neighbours, distance, ring, offset conversion | nothing |
| `src/core/rng.mjs` | seeded PRNG (`mulberry32`) plus integer and pick helpers | nothing |
| `src/core/map.mjs` | `generateMap({width, height, seed})` -> `{ tiles, totals }`; `mapTotals(map)`; the terrain table | hex, rng |
| `src/core/ownership.mjs` | `Ownership`: owner per tile, per-player counts, transfer, `setStart`/`startOf` | hex |
| `src/core/ledger.mjs` | `Ledger`: `balanceOf`, `credit`, `debit`, integer money | nothing |
| `src/core/expansion.mjs` | `canExpand`, `expansionCost`, `expand` | hex, ownership, map, ledger |
| `src/core/serialize.mjs` | `serializeState({map, ownership, ledger})` - the canonical byte form | hex |

Tile identity is the axial key `"q,r"`. A `Map` keyed by that string is the storage; a tile
object holds `{q, r, terrain, population, resource}`. Ownership is a separate structure that
stores only player ids, so the map is immutable after generation and a replay can regenerate
it from the seed instead of storing it. Money is a separate structure for the same reason: one
place that can change a balance, and it is not the map.

**Expansion rule**, checked in this order before any mutation:
1. the target is on the map;
2. the target is not water - land expansion cannot take a sea tile; naval movement is a later
   task and will add its own rule rather than loosen this one;
3. the target is not already owned by this player (a no-op is not an expansion);
4. if the player owns no tiles, the target is that player's designated start tile; if the
   player owns at least one tile, the target is adjacent to a tile the player owns;
5. the player's ledger balance is at least the quoted cost.

**Start tiles.** `Ownership.setStart(playerId, {q, r})` records one start per player. It is
refused if the tile is off the map, if it is water, or if it is already another player's start.
`startOf(playerId)` returns it or null. A player with no start can never expand, and
`canExpand` says so with a reason instead of guessing one.

**Cost** is a positive integer from D-003, unchanged in shape, with the value term scaled to
the resource data that actually exists (D-004 caps resource at 12, so the divisor is 4, not 25).

## Decisions

| Id | Decision |
|---|---|
| D-001 | Axial hex coordinates with `"q,r"` string keys, not an array index |
| D-002 | The map is immutable after generation; ownership is separate. `ownerOf` is military control; political and economic control will be separate structures on the same key |
| D-003 | Expansion cost, the five refusal rules, the start-tile mechanism, and the water rule |
| D-004 | Terrain table: difficulty, movement, and what each terrain yields |
| D-005 | `Ledger` - the only structure that holds money |
| D-006 | `serializeState` - the canonical byte form the determinism criterion is measured against |

## Test plan

Every test is named here by the name it will carry, because the acceptance mapping points at
names, not at files.

`tests/unit/hex.test.mjs`
- "six neighbours are distinct and at distance one" (A1)
- "the neighbour relation is symmetric" (A1)
- "distance identities: zero to itself, one to a neighbour, symmetric" (A2)
- "triangle inequality over a sampled map": 1000 seeded triples drawn from a generated map,
  asserting `distance(a,c) <= distance(a,b) + distance(b,c)` (A2)
- "ring has 6r tiles at distance r" (supporting; not an acceptance criterion on its own)
- "offset round-trip on a 7 by 5 map": every tile, with width !== height asserted in the test (A3)

`tests/unit/map.test.mjs`
- "same seed produces the same map": full tile data compared, not a summary (A4)
- "different seeds produce different maps" (A4)
- "terrains come from the six design types" (A5)
- "every map larger than a few tiles has more than one terrain": run at the smallest allowed
  size, a mid size and a large size, and assert it for each (A5)
- "population and resources are integers within bounds" (A6)
- "totals equal the sum over every tile, overall and per terrain": every entry an integer (A6)

`tests/unit/ownership.test.mjs`
- "counts match the tiles" (A7)
- "a no-op transfer changes nothing (unowned tile, and own tile)": both no-op cases A8 names,
  each asserted separately (A8)
- "transfer from a player who does not own the tile is refused" (A8)
- "a start tile can be set once, and is refused if another player claimed it" (A9)

`tests/unit/ledger.test.mjs`
- "credit and debit are exact integers" (A11)
- "debit beyond the balance is refused and changes nothing" (A11)

`tests/unit/expansion.test.mjs`
- "a non-adjacent tile is refused with a reason" (A9)
- "a player with no tiles may expand only onto its start tile" (A9)
- "a player with no start tile can never expand" (A9)
- "water is refused for land expansion" (supporting D-003 rule 2)
- "the first tile costs a positive integer": the start-tile expansion quotes an integer >= 1,
  it is deducted exactly, and the balance falls by that amount (A10, A11)
- "cost grows with distance" (A10)
- "cost grows with terrain difficulty" (A10)
- "a richer tile costs more at the same distance and terrain": resource at the table minimum
  versus the maximum for that terrain, strictly greater cost (A10)
- "expanding deducts exactly the quoted cost" (A11)
- "an unaffordable expansion changes nothing": balance, ownership and start unchanged (A11)

`tests/property/ownership-invariants.test.mjs`
- "after 2000 random transfers the counts equal the tiles": sum of per-player counts equals the
  number of owned tiles; no tile has two owners; an unrelated player's count never moves (A7)

`tests/property/determinism.test.mjs`
- "the same seed and script produce byte-identical state": a 300-step scripted sequence
  (generate, set starts, expand, transfer), serialized with `serializeState`, compared as
  strings (A12)
- "a one-step difference produces a different state" (A12)

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | hex.test.mjs "six neighbours are distinct and at distance one", "the neighbour relation is symmetric" |
| A2 | hex.test.mjs "distance identities", "triangle inequality over a sampled map" |
| A3 | hex.test.mjs "offset round-trip on a 7 by 5 map" |
| A4 | map.test.mjs "same seed produces the same map", "different seeds produce different maps" |
| A5 | map.test.mjs "terrains come from the six design types", "every map larger than a few tiles has more than one terrain" |
| A6 | map.test.mjs "population and resources are integers within bounds", "totals equal the sum over every tile, overall and per terrain" |
| A7 | ownership.test.mjs "counts match the tiles"; ownership-invariants.test.mjs "after 2000 random transfers the counts equal the tiles" |
| A8 | ownership.test.mjs "a no-op transfer changes nothing (unowned tile, and own tile)", "transfer from a player who does not own the tile is refused" |
| A9 | expansion.test.mjs "a non-adjacent tile is refused with a reason", "a player with no tiles may expand only onto its start tile", "a player with no start tile can never expand"; ownership.test.mjs "a start tile can be set once..." |
| A10 | expansion.test.mjs "the first tile costs a positive integer", "cost grows with distance", "cost grows with terrain difficulty", "a richer tile costs more at the same distance and terrain" |
| A11 | expansion.test.mjs "expanding deducts exactly the quoted cost", "an unaffordable expansion changes nothing"; ledger.test.mjs |
| A12 | determinism.test.mjs "the same seed and script produce byte-identical state", "a one-step difference produces a different state" |

## Risks

- **Cost formula drift.** Monotonicity is tested directly in both variables rather than trusted
  from the formula.
- **Ownership counts as a cached number.** Counts are recomputed from the tiles on read; the
  invariant test proves they cannot drift.
- **Offset conversion.** Round-trip only, over a non-square map, for every tile.
- **Determinism against Map iteration order.** Nothing serializes a `Map` directly; D-006 fixes
  the order, and the test compares strings, so an order regression fails the gate rather than
  passing silently.
- **Not doing:** balance numbers are placeholders for a later tuning task; no spatial index,
  because the largest map in the design is a few thousand tiles; no naval or air rules, so
  water is refused rather than half-supported.

## What changed in revision 3

| Objection | Change |
|---|---|
| O-9 | `distanceFactor` is clamped: `1 + 2 * max(0, distance - 1)`, so a first tile at distance 0 costs the base rate instead of a negative price. The decision says why the clamp exists and the worked table has a distance-0 row. New named test "the first tile costs a positive integer", mapped to A10 and A11 |
| O-10 | D-003's worked table is recomputed from the formula and published with a `valueFactor` column, so every row can be checked against its own inputs. The wrong row (distance 3, terrain 2, resource 12) is 100 |
| note | A8's test is renamed to name both no-op cases it must assert: an unowned tile, and a tile the player already owns |

## What changed in revision 2

| Objection | Change |
|---|---|
| O-1 | The start-tile mechanism is named in D-003 with an API (`setStart`/`startOf`), its refusals, and three tests including the case of a player with no start |
| O-2 | `generateMap` now returns `{ tiles, totals }` and `mapTotals` is exported; A6 gets a totals test over every tile, overall and per terrain |
| O-3 | The triangle inequality is an explicit sampled test over 1000 triples from a generated map, and A2 maps to it by name |
| O-4 | `valueFactor = 1 + floor(resource / 4)` against D-004's 0..12 range, plus the test A10 needs: minimum versus maximum resource at the same distance and terrain, strictly greater |
| O-5 | `ledger.mjs` and D-005: the only structure that holds money, with `balanceOf`/`credit`/`debit`, integer only, and a test that a refused expansion leaves balance, ownership and start unchanged |
| O-6 | Exact sizes in the test plan: A3 over a 7 by 5 map with the inequality asserted in the test, A5 over three sizes |
| O-7 | `serialize.mjs` and D-006: tiles ascending by `q` then `r`, players and balances in sorted order, no `Map` iteration order relied on |
| O-8 | One sentence added to D-002: `ownerOf` is military control, and political and economic control will be separate structures keyed by the same `"q,r"` |

## What changed after approval

These four changes came from the owner, relayed by the human operator at the start of the
implementation turn. They are recorded here rather than applied silently, so the Reviewer can
see the delta against the plan it approved in round 2. The full write-up is D-007.

| Change | What moved |
|---|---|
| An owned tile is never taken by expansion; `setStart` refuses an owned tile | `canExpand` gains a sixth refusal, `expand` claims and never transfers, and `tests/unit/expansion.test.mjs` gains the named test "a first move may not take a start tile another player already owns" |
| The exact-balance boundary is covered | "the first tile costs a positive integer", "expanding deducts exactly the quoted cost" and "an unaffordable expansion changes nothing" now include `balance == cost` and `balance == cost - 1` |
| Both parities of the offset conversion | "offset round-trip on a 7 by 5 map" now loops 7x5, 7x4 and 8x4, each with `width !== height` asserted |
| A start tile is set once (O-11) | `setStart` refuses a different tile for a player who already has one; "a start tile can be set once, and is refused if another player claimed it" now covers both halves of its name, with the byte form asserted after the refusal |
| `claim` guards the map | `claim(tile, playerId, map)` refuses an off-map or water tile when given the map, and `expand` passes it; new test "claim refuses a water or off-map tile when it is given the map" |
| The gate takes a glob, not a directory | `node --test "tests/**/*.test.mjs"` in `loop/config.json`, the role instructions, the protocol doc and the README; `node --test tests/` dies on Node 22.23.5 (fixed on `main` in `1ce582b`) |
