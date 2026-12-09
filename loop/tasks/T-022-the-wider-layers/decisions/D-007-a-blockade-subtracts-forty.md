# D-007 - a blockade subtracts 40 from the source, floored at 10

**Task:** T-022. **Status:** adopted on the owner's decision of 2026-12-09 (relayed by Main), answering Q7. **Date:** 2026-12-09.

## The question

Does a blockade cut a coastal source's supply entirely, or reduce it by a stated amount?

## The decision

**It subtracts 40 from the value the blockaded source gives**, and the existing floor of 10 still applies. The blockade is
a term in `supplyAt`, which stays the single entry point for a tile's supply.

## Why

- Supply runs 100 down by 4 a step to a floor of 10, and a fight's `S` clamps it to 25..100. A full cut would put every
  tile fed only by that harbour on the floor of 10, so its fights would sit at the combat floor of 25: one enemy fleet
  would become a switch that drops a whole coast to the bottom of the scale, with no counterplay but sinking it.
- A subtraction is a constant, so T-010's three criteria move by one stated number instead of changing shape, and the
  player can be told exactly what a blockade costs him.
- It still bites: 40 points is ten supply steps, which is more than the whole reach of a level-1 source's falloff.

## What it costs

One term in `supplyAt` and its three criteria re-baselined by the same constant, plus the rule that names what "blockaded"
means (an enemy fleet on a water tile adjacent to the source's tile).

## What would change my mind

If the owner wants a blockade to be decisive, the same code with the subtraction equal to the source's whole value is the
full cut, and it is a one-constant change rather than a rewrite. This decision is the milder setting of a dial, not a
different mechanism.

## Amendment, 2026-12-09: the unit and the period, said exactly

The owner asked what the 40 is measured in and over what period, and confirmed his reading of it:

- The unit is **supply points out of 100**, the scale `supplyAt` already uses: 100 at a fresh source, minus 4 a step when
  cut off from a source, floor 10.
- The blockade is a **state, not an event**: for as long as an enemy fleet sits on a water tile adjacent to the source's
  tile, that source delivers **60 instead of 100**. It is not 40 taken off again every step, and the value does not
  ratchet down while the fleet stays.
- The floor stays **10**, and a fight still clamps `S` to 25..100.
- **Two fleets do not stack:** 60, never 20.
