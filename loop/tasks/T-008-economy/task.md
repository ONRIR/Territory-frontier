# T-008 - The economy: nine resources, income, upkeep and the tax level

**Requester:** the orchestrator operator, on the owner's instruction (RUN-002).
**Depends on:** T-001 (the map's terrain, population and resource data, and the ledger).

## Goal

Give every nation a real economy: the nine resources of the design document, the income its own
territory produces each step, the upkeep it pays, and the tax level that trades income against
stability - all of it a pure function of the state, so the step engine and the screen can read it.

## Where this comes from

The design document, section 7.1 (the nine resources and what each one funds), section 7.4 (three tax
levels and their cost in stability), section 12.1 (the economic balance rules: every facility has a
build cost and upkeep, and a bigger state pays more to administer itself) and section 12.5 (the
numbers the design starts from). Section 17 puts resources first in the build order, and section 21
says the economy comes before combat.

## In scope

1. `src/core/economy.mjs`: a nation's stocks of the nine resources as non-negative integers, its
   income per step and its upkeep per step, both derived from the tiles it owns - their population,
   their resource value and their terrain - and from its tax level.
2. The three tax levels of section 7.4: each sets a gold-income multiplier and a stability effect,
   with stability a real quantity in the model, not a display number.
3. Spending: one place that answers whether a nation can afford something and one that deducts it,
   integer-only, and both refusing rather than clamping.
4. A decision record that states, resource by resource, where it comes from and what it funds, with
   the number each one uses, and the arithmetic that makes a bigger state cost more to run.

## Out of scope

- Buildings and their production: T-009 adds them to these same totals.
- Supply: T-010.
- Advancing the state: T-011's step engine calls this module; nothing here ticks.
- Any rendering, and any change to the map, the ownership model, the expansion rule or the ledger's
  contract.

## Rules that apply to this task

- ES modules, no dependencies, no build step beyond `demo/build.mjs`.
- Determinism: no clock, no `Math.random`, integers only; the same state gives the same income.
- No placeholder inside a formula: every value this module reads is real state. If a value belongs to
  a later task, the formula waits for that task rather than taking a stand-in.
- The gate is `node --test "tests/**/*.test.mjs"`.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, and a reviewer approval that cites
the tests it ran.

## Why this id

RUN-002's first task: the economy is what every later system spends and earns through, and it is pure
logic that can be proved in Node before anything is drawn.
