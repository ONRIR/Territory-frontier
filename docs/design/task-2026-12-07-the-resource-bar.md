# Task: the resource bar, with the nine engine resources and the army panel

For the operator to register. Written by the architect on 2026-12-07; the owner approved the nine engine resources and
the army panel, and this is the second item in his own order (after the bottleneck study).

## What is wrong today

`src/ui/snapshot.mjs` draws **six chips** - population, money, power, tanks, ships, planes - and three of them are
**invented in the UI**: `tanks` is `population / 2500`, `planes` is the mountains' resource divided by two, `power` is a
count of mountain and forest tiles. None of those is a number the engine has. The engine's economy has **nine**
resources in `RESOURCE_TABLE` (`src/core/economy.mjs`): population, gold, food, iron, minerals, oil, energy, uranium,
research. So the HUD shows numbers that no rule produces, and hides six resources the engine does produce.

This is the O-5 defect class again: a number computed in one place while the thing that spends it lives in another.

## What the task is

Replace the six invented chips with a bar of the **nine engine resources**, and give the army panel the numbers the
engine already has. Nothing about the engine changes; this is the UI reading what exists.

## Acceptance criteria

**The nine, from the table, not from a list written twice.**

1. The bar draws exactly the nine ids in `RESOURCES`, in that order, with labels from one table. A test fails if the UI
   contains a resource id that is not in `RESOURCES`, or omits one that is.
2. Every value is produced by an engine function, named in the code where it is read: income through `nationYield`,
   upkeep through `nationUpkeep`, the treasury through the ledger's balance, stocks through `stocksOf`. **No resource
   row may be computed from tile totals inside the UI.** The current `tanks` and `planes` formulas go.
3. Deltas are the engine's per-step change, not a re-derivation. Where the engine has no per-step delta for a resource,
   the row shows the value and no delta, and says so in the code - it does not invent one.

**A test that fails if the UI reads a mock.**

4. A test that builds a state where a resource is known and non-zero (iron on mountains, oil on desert, uranium at its
   minimum) and asserts the bar shows the engine's value for each.
5. A test that **breaks the engine's function and sees the bar change** - for example a stub `nationYield` returning a
   different number for one resource - so a bar that reads a literal or a snapshot constant fails rather than passing.

**Removing the mock must not remove what an existing test proves.**

6. `tests/unit/hud-layout.test.mjs` proves the panels' shares of the screen (A1, A2) and the portrait leaderboard. Those
   assertions are **updated, not deleted**, and each updated assertion keeps pointing at the same property it proves
   today. If an assertion can no longer be expressed for nine rows, the replacement says in its name what it now checks
   and why the old one could not survive.
7. The bar fits at **844x390** and **393x852** with no overflow and no clipped label; a test asserts it for both, and a
   render at both sizes is attached to the task.

**The army panel.**

8. The army panel reads `recordsOf` and `nationUpkeep` - it already does - and shows the count per unit type and the gold
   upkeep the army alone costs, both from the engine. A test asserts the panel's number equals the engine's number on a
   fixture with more than one unit type.

**The rules the repo already holds.**

9. Determinism: the same seed and the same orders give the same bar, asserted by running the same fixture twice.
10. **No record says "sound".** The completion report separates rule correctness and determinism, feature completeness,
    performance under load, and record correctness.
11. Every render message labels the provisional palette, and the turn counter and end-turn control stay in the page
    until the visual stage.
12. No `src/core` change. If the UI needs a number the engine does not expose, the task stops and reports it rather than
    computing it in the UI.

## What is deliberately out of scope

The bar's final visual design, the palette, and where the bar sits in the portrait layout: those follow the visual
stage, not this task.
