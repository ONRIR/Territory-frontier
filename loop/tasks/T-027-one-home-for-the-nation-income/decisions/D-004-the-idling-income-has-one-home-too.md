# D-004 - The idling income has one home too: `idleIncome`, which `nationIncome` shares its subtraction with

**Status:** proposed. **Date:** 2026-12-09, plan round 1, answering O-1.

## The choice

`src/core/economy.mjs` exports `idleIncome({ map, ownership, playerId, taxLevel, buildings, units })`, which owns T-009's D-005
idling arithmetic: the tiles' yield alone (no buildings), the food upkeep charged, the gold upkeep not charged. The
refusal branch reads it instead of calling `nationYield` itself, and `nationIncome` shares the same subtraction helper, so
both answers - the settlement's and the idling one - come from one place.

## Why not one function with a flag

`nationIncome({ ..., charged: false })` was the other shape the reviewer offered. Refused because the two answers are
different questions with different meanings: one is what the settlement charges, the other is what a step that could not
pay actually produced. A boolean on the settlement's own function invites a caller to pass it from the wrong side, and
the number it returns would then look like the settlement's. Two named answers from one arithmetic is the smaller
surface.

## What does not change

The number. The refusal reported `gold: 2, food: 1` before this change and reports the same after; the refused step moved
gold 3 to 5 before and moves it the same after. A refusal-case golden taken before the change pins both.

## What a reviewer could dispute

That the idling arithmetic belongs in `economy.mjs` at all, rather than in `simulation.mjs` where the step runs. It is
there because `nationYield` and `nationUpkeep` are there and the idling answer is built from exactly those two; putting
it beside the step would create the second home this task exists to remove.
