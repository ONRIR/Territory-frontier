# T-009 - Buildings: twelve types, five levels, and what they cost

**Requester:** the orchestrator operator, on the owner's instruction (RUN-002).
**Depends on:** T-008 (the economy they feed), T-001 (tiles and ownership).

## Goal

Let a nation build on the land it owns: the twelve building types of the design document, five levels
each, a cost that rises with the level, and an effect on the economy it pays into.

## Where this comes from

Section 7.2 (the twelve buildings and what each is for), section 7.3 (five levels, each more expensive
with a real return), section 12.1 (every facility has a build cost and upkeep, and no unbounded
building), section 7.5 (warehouses, depots and ports are what supply will run along).

## In scope

1. `src/core/buildings.mjs`: the twelve types, levels 1 to 5, one building per tile, the cost of
   building and of upgrading, and the effect each level has.
2. Wiring those effects into T-008's totals - production, capacity and upkeep - so a nation's income
   and upkeep change when it builds.
3. Refusals: a tile the nation does not own, a tile that already carries a building, a level above
   five, or a cost it cannot pay. Each refused with a reason and no change.
4. A decision record with the cost curve and each type's effect at each level.

## Out of scope

- Supply values (T-010), units (T-012), rendering, and any change to the expansion rule.
- The effects that belong to systems that do not exist yet - the missile silo's strike, the airport's
  aircraft, the harbour's fleets. Those are recorded as having no effect until their system's task,
  and the record says so in those words.

## Rules that apply to this task

- ES modules, no dependencies, no build step beyond `demo/build.mjs`.
- Determinism: integers only, no clock, no `Math.random`.
- No placeholder inside a formula. A type whose effect belongs to a later system has no effect and
  the record says why; a number another task will supply is not stood in for.
- The gate is `node --test "tests/**/*.test.mjs"`.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites
the tests it ran.

## Why this id

Second in RUN-002: the economy's numbers have to come from somewhere, and supply's sources are
buildings.
