# T-010 - Supply: how far a force can fight from what feeds it

**Requester:** the orchestrator operator, on the owner's instruction (RUN-002).
**Depends on:** T-009 (depots, warehouses and ports are the sources), T-001 (tiles, ownership, terrain).

## Goal

A supply value for every tile a nation owns, derived from the supply sources it has built and the
distance to them through its own land, so that a force's effectiveness depends on the network behind
it - the S factor section 4.2's combat formula needs.

## Where this comes from

Section 7.5 (supply lines, and what affects them: roads, rail, ports, warehouses, supply bases),
section 4.2 (the S factor of the power formula), section 12.2 (a big army needs more supply), section
12.4 (isolation should cost something without being a death sentence).

## In scope

1. `src/core/supply.mjs`: a per-tile supply value in a stated range, for a given nation, from the
   sources it holds and the distance along land it owns, with a stated decay and a floor.
2. The isolation rule: a tile no source can reach through the nation's own territory gets the floor
   value, and a test pins both the connected and the isolated number.
3. One exported function that answers "what is this tile's supply for this nation", because T-012's
   formula takes its S from here and nowhere else.
4. A decision record with the range, the decay, the floor and which buildings are sources.

## Out of scope

- Combat and units (T-012), rendering, the camera.
- Supply as a stock that runs out: this task values a tile, it does not model fuel or convoys.
- Roads and rail as separate structures, unless T-009 registered them; the sources are the ones
  T-009 carries, and this task does not invent a source type.

## Rules that apply to this task

- ES modules, no dependencies, no build step beyond `demo/build.mjs`.
- Determinism: integers or fixed-point values only, no clock, no `Math.random`.
- No placeholder inside a formula: the value this module returns is the value combat uses. If a source
  the design names does not exist in T-009's table, the record says so and the value does not pretend
  to account for it.
- The gate is `node --test "tests/**/*.test.mjs"`.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites
the tests it ran.

## Why this id

Third in RUN-002, before combat on purpose: T-006's lesson was that a placeholder inside a formula
comes back as a rework, so the S factor is real before the formula that reads it is written.
