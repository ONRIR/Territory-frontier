# Plan - T-001 core territory model

## Understanding

The task asks for the data layer of the map and the territory rules, and for nothing that
draws, ticks or listens. Concretely: a hex grid I can address and walk; a seeded generator
that fills that grid with the six terrains from the design plus population and resources; a
record of who owns what, that cannot drift; and the rule that decides whether a player may
take a tile and what it costs, with the money arithmetic that refuses rather than goes
negative.

It does not ask for balance tuning, for combat, or for any of the political and economic
kinds of control the design mentions (section 3). Those read this model later; they do not
change it.

## Approach

Four modules, each with one job, no circular imports, no dependencies:

| File | Responsibility | Depends on |
|---|---|---|
| `src/core/hex.mjs` | axial coordinates, neighbours, distance, ring, offset conversion | nothing |
| `src/core/rng.mjs` | seeded PRNG (`mulberry32`) + a small helper for integers and picks | nothing |
| `src/core/map.mjs` | `generateMap({width, height, seed})` - terrain, population, resources per tile; terrain metadata table | hex, rng |
| `src/core/ownership.mjs` | `Ownership` - owner per tile, per-player counts, transfer with validation | hex |
| `src/core/expansion.mjs` | `canExpand`, `expansionCost`, `expand` - the rule and the arithmetic | hex, ownership, map |

Tile identity is the axial key `"q,r"`. A `Map` keyed by that string is the storage; a tile
object holds `{q, r, terrain, population, resource}`. Ownership is a separate structure that
stores only player ids, so the map is immutable after generation and a replay can regenerate
it from the seed instead of storing it.

The expansion rule: a player may take a tile if the tile is neutral or owned by someone else,
and the tile is adjacent to a tile the player owns, or the player has no tiles yet and the
tile is that player's designated start tile. Cost is a positive integer computed from the
target's terrain difficulty, the distance from the player's nearest owned tile, and the
target's resource value, then subtracted from the player's balance, with the whole operation
refused before any mutation if the balance is short.

## Decisions

| Id | Decision |
|---|---|
| D-001 | Axial hex coordinates with `"q,r"` string keys, not an array index |
| D-002 | The map is immutable after generation; ownership is a separate structure |
| D-003 | Expansion cost formula and the refusal rules |
| D-004 | Terrain table: difficulty, movement, and what each terrain yields |

Each has its own file in `decisions/`.

## Test plan

`tests/unit/` - one file per module, testing the documented behaviour:

- `hex.test.mjs`: six distinct neighbours, symmetry, distance identities, ring size `6*radius`,
  offset round-trip over a rectangular map (A1-A3).
- `map.test.mjs`: same seed identical, different seed different, terrain within the six, both
  population and resources integer and inside bounds, more than one terrain on a real map
  (A4-A6).
- `ownership.test.mjs`: counts match the tiles, no-op transfers, refusal of a transfer from a
  player who does not own the tile (A7, A8).
- `expansion.test.mjs`: adjacency refusal with a reason, cost monotonicity in distance and in
  terrain difficulty, exact deduction, refusal without mutation when short of money
  (A9-A11).

`tests/property/` - invariants over long random sequences rather than single examples:

- `ownership-invariants.test.mjs`: after 2000 random transfers over a generated map, the sum
  of per-player counts equals the number of owned tiles and equals the map's owned-tile count;
  no tile has two owners; a transfer never changes the count of an unrelated player (A7).
- `determinism.test.mjs`: a scripted 300-step sequence (generate, expand, transfer) run twice
  from the same seed produces identical serialized state; a one-step difference produces a
  different state (A12).

## Acceptance mapping

| Criterion | Proving test |
|---|---|
| A1 | `hex.test.mjs` "six neighbours" |
| A2 | `hex.test.mjs` "distance identities" |
| A3 | `hex.test.mjs` "offset round-trip" |
| A4 | `map.test.mjs` "same seed, same map" |
| A5 | `map.test.mjs` "terrains come from the six" |
| A6 | `map.test.mjs` "population and resources in bounds" |
| A7 | `ownership.test.mjs` + `ownership-invariants.test.mjs` |
| A8 | `ownership.test.mjs` "no-op and illegal transfers" |
| A9 | `expansion.test.mjs` "adjacency" |
| A10 | `expansion.test.mjs` "cost monotonicity" |
| A11 | `expansion.test.mjs` "deduction and refusal" |
| A12 | `determinism.test.mjs` |

## Risks

- **Cost formula drift.** A formula that mixes distance and terrain can produce a cost that
  is not monotonic in both. I will test monotonicity directly rather than trust the formula.
- **Ownership counts as a cached number.** Any cache can drift. I will recompute counts from
  the tiles on read instead of storing them, and the invariant test will prove it.
- **Offset conversion is where hex libraries usually go wrong.** Round-trip only, over a
  rectangular map, for every tile.
- **Not doing:** balance numbers are placeholders to be tuned in a later task; no chunking or
  spatial index, because the largest map in the design (a few thousand tiles) does not need it
  yet.
