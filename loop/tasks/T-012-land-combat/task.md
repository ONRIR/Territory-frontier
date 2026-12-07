# T-012 - Land army and combat: eight unit types, and a fight that is not a headcount

**Requester:** the orchestrator operator, on the owner's instruction (RUN-002).
**Depends on:** T-008 (cost and upkeep), T-010 (the S factor), T-011 (where a fight resolves).

## Goal

Give a nation an army of the eight land unit types the design document lists, each with the
attributes it needs, and resolve a fight with `P = B x T x S x E` so that terrain, supply and
experience all matter and numbers alone are not enough.

## Where this comes from

Section 4.1 (the eight land units and the eight attributes each carries), section 4.2 (the power
formula, its factors, and "numerical superiority alone should not always win"), section 4.3 (five
experience levels), section 12.2 (a big army needs more supply, specialised units have weaknesses),
section 12.5 (eight land unit types).

## In scope

1. `src/core/army.mjs`: the eight types with cost, upkeep, attack, defence, speed, range, supply
   consumption and experience. Recruitment goes through the economy's spending rule; a unit is an
   integer count on a tile.
2. `src/core/combat.mjs`: `P = B x T x S x E`, with B from the units and their types, T from the
   terrain the fight happens on, S from T-010's supply, and E from the experience level; resolved
   deterministically with no random.
3. Capture: a won fight moves the tile's ownership, and the record states what happens to the
   defender's units and the attacker's losses. A lost fight changes no ownership.
4. Experience: the five levels at the document's thresholds, earned by fighting, with the effect
   stated.
5. The two commands T-011 left out - recruit and move - added to the command list with their rules,
   which is why this task also carries their tests.

## Out of scope

- Ships, aircraft and missiles (RUN-003), diplomacy, the buildings' combat effects, rendering.
- Any wall-clock time: movement is per step, and a unit's speed is its distance per step.

## Rules that apply to this task

- ES modules, no dependencies, no build step beyond `demo/build.mjs`.
- Determinism: no clock, no `Math.random`; a fight resolved twice from the same state has the same
  result, so the resolution cannot depend on iteration order either.
- No placeholder inside a formula: S is T-010's real value and T is the terrain table's real factor;
  nothing in the formula stands in for a number another task will provide.
- The gate is `node --test "tests/**/*.test.mjs"`.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites
the tests it ran.

## Why this id

Fifth in RUN-002: it is the first task that can take land from another nation, and it can only do so
honestly once the economy pays for it and supply makes position matter.
