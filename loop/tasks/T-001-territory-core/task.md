# T-001 - Core territory model

**Requester:** the project owner, through the orchestrator operator.
**Depends on:** nothing. This is the first task and it is the base the rest of the game sits on.

## Goal

Build the pure, testable core of the map and the territory system: a hex grid, deterministic
map generation with the terrain and resource data the design document asks for, tile
ownership, and the expansion rules that decide what a player may take and what it costs.

Nothing in this task renders. It is the model the renderer, the economy and the combat will
read from, so its correctness is worth more than its speed.

## Why this first

The design document's own build order (section 21): "build the map and the expansion system,
the economy and the combat first, then attach the rest". Territory is the first of those and
every later system depends on its data shape.

## In scope

1. **Hex grid** (`src/core/hex.mjs`): axial coordinates, the six neighbours, integer distance,
   a ring, and conversion to and from offset coordinates for rendering later.
2. **Deterministic generation** (`src/core/rng.mjs`, `src/core/map.mjs`): a seeded generator
   that produces a map of a given width and height, with a terrain type per tile drawn from the
   six in the design (plains, forest, mountains, desert, river, island/water), plus population
   and resource values per tile.
3. **Ownership** (`src/core/ownership.mjs`): which player owns each tile, the counts per
   player, and the transfer of a tile from neutral or from another player.
4. **Expansion** (`src/core/expansion.mjs`): whether a player may take a tile (adjacency,
   neutrality or hostile), what it costs (distance, terrain, the target tile's value), and the
   balance arithmetic, including refusing when the player cannot pay.
5. **Tests** in `tests/unit/` and `tests/property/` that prove every acceptance criterion.

## Out of scope

- Rendering, input, the browser, any DOM API.
- Time, ticks, or a game loop. Nothing in `src/core/` may read a clock.
- Combat, economy production, diplomacy, naval and air.
- Networking, persistence, accounts.

## Rules that apply to this task

- ES modules, no dependencies, no build step. Must run under `node --test` and in a browser.
- Determinism: the same seed and the same sequence of calls produce an identical result.
- A tile is identified by its axial coordinates; the map owns the tiles, the players own
  nothing but an id.
- Balance and costs are integers. No floating point money.

## Definition of done

`loop/tasks/T-001-territory-core/acceptance.md`, every box ticked, with a green gate on
`main` and a reviewer approval that cites the tests it ran.
