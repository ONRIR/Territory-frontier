# D-004 - naval first, then air, then occupation

**Task:** T-022. **Status:** proposed with the plan. **Date:** 2026-12-09.

## The question

The task asks for the order the layers can land in. Three layers, six possible orders.

## The decision

**Naval, then air, then occupation** - as argued in section 4 of the plan.

## Why

- **Naval first**: the most of it already exists. `water` is a terrain with a movement cost, `harbour` is built and
  waiting on "T-012's fleets", a fleet is a stack the existing stack functions already read, and the two rules it moves
  (`supplyAt`, `resolveFight`) are the two the engine already routes everything through.
- **Air second**: it introduces the one concept the engine does not have (a unit that does not hold ground), and it
  wants `resolveFight` to have been reopened once already by naval so the fight is reopened once instead of twice.
- **Occupation last**: it is the only layer that changes what an owner *is*, and the two layers before it change what
  a fight is. Reading occupation against a fight that already knows about sea and air is one decision; reading it
  against today's fight is a decision that would be revisited.

## What it costs

Nothing. The order is a proposal: each layer is additive at one seam and can be dropped or reordered without the
others, and the owner can reorder them by saying so.

## What would change my mind

If the owner's answer to Q10 is the second side of the fork (the occupier owns the tiles), occupation stops being a
rule over income and becomes a change to ownership, and ownership is read by supply and by attrition - both of which
naval and air would have moved. In that case occupation would still go last, but the reason would be stronger: it would
be the layer that has to be read against both of the others at once.
