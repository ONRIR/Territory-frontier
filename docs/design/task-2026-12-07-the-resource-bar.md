# Task: the resource bar, with the nine engine resources and the army panel

For registration. Written by the architect on 2026-12-07 and revised after the Reviewer's audit of A-085; the owner
approved the nine engine resources and the army panel, and this is the second item in his own order.

## What is wrong today

`src/ui/snapshot.mjs` draws **six chips** - population, money, power, tanks, ships, planes. **Five of the six are
computed in the UI, and every delta except money's is invented:**

| chip | what the UI does today | what the engine has |
| --- | --- | --- |
| population | a sum of `tile.population` at `snapshot.mjs:127` | `nationPopulation(...)` |
| money | the ledger's balance, with the economy's net delta - the one honest row | - |
| power | a count of mountain and forest tiles | nothing |
| tanks | `floor(population / 2500)`, delta `floor(population / 20000)` | nothing |
| ships | a count of owned tiles touching water, and **its delta is the value itself** (`:131`), which says every ship is gained every step | nothing |
| planes | `floor(mountainResource / 2)`, delta `floor(mountains / 2)` | nothing |

Population's delta is `floor(population / 20)` and power's is the mountain count - both invented. The engine's economy
has **nine** resources in `RESOURCE_TABLE` (`src/core/economy.mjs`): population, gold, food, iron, minerals, oil,
energy, uranium, research. So the HUD shows numbers no rule produces, and hides six resources the engine does produce.
That is the O-5 defect class: a number computed in one place while the thing that spends it lives in another.

## The source table - the exact expression for every row

This is the criterion, not an illustration. Each row's value and delta are **these expressions**, and a row that shows
another number is a failure even if it "comes from the engine".

| row | value | delta |
| --- | --- | --- |
| population | `stocksOf(...).population` (which is `nationPopulation(...)`) | **none**: `RESOURCE_TABLE.population.stock === true` |
| gold | `stocksOf(...).gold` (which is `ledger.balanceOf(playerId)`) | `nationIncome(...).income.gold` - net, so buildings and army are in it |
| food | `stocksOf(...).food` (`treasury.balanceOf(playerId, 'food')`) | `nationIncome(...).income.food` if `UPKEEP` has a food row, otherwise `nationYield(...).yield.food` |
| iron | `stocksOf(...).iron` | `nationYield(...).yield.iron` (no `UPKEEP` row) |
| minerals | `stocksOf(...).minerals` | `nationYield(...).yield.minerals` |
| oil | `stocksOf(...).oil` | `nationYield(...).yield.oil` |
| energy | `stocksOf(...).energy` | `nationYield(...).yield.energy` |
| uranium | `stocksOf(...).uranium` | `nationYield(...).yield.uranium` |
| research | `stocksOf(...).research` | `nationYield(...).yield.research` |

**Which of the two delta forms applies is decided by the engine's own keys at test time** - `Object.hasOwn(UPKEEP,
resource)` - not by a list written in the test or in the UI.

## Acceptance criteria

**The nine, from the table, not from a list written twice.**

1. The bar draws exactly the nine ids in `RESOURCES`, in that order, with labels from one table. A test fails if the bar
   contains an id that is not in `RESOURCES` or omits one that is.
2. **No UI file carries a resource id that is not in `RESOURCES`.** `power`, `tanks`, `ships` and `planes` may not
   survive anywhere on the page, in any panel, chip or label. A test scans every file under `src/ui/` for a resource id
   outside `RESOURCES` and fails on a hit.
3. Every value and delta is the expression in the source table above, called from the UI. No resource row may be
   computed from tile totals inside the UI, and the current `tanks` and `planes` formulas go.
4. **A row has a delta exactly when its `RESOURCE_TABLE` entry is not a stock** - so population has none and the other
   eight do. The expectation is derived from `RESOURCE_TABLE` at test time, not from a hand-written list, and a row that
   shows an invented delta fails.

**Tests that fail if the UI reads a mock or a literal.**

5. A fixture where the resources are known and non-zero (iron on mountains, oil on desert, uranium at its minimum) and
   every one of the nine rows shows the engine's value for it.
6. **A mutation test in the form this repo already uses:** a source change inside the engine function the row reads must
   make the test fail, then the change is reverted. A stub seam is not acceptable, because a seam added for the test can
   bypass the real call path and pass while the page reads something else.

**Removing the mock must not remove what an existing test proves.**

7. `tests/unit/hud-layout.test.mjs` proves the panels' shares of the screen (A1, A2) and the portrait leaderboard. Those
   assertions are **updated, not deleted**, and each updated assertion keeps pointing at the property it proves today. If
   an assertion cannot be expressed for nine rows, the replacement says in its name what it now checks and why the old
   one could not survive.

**The army panel.**

8. The army panel shows, from the engine: the count per unit type from `recordsAt` / `countAt` (`army.mjs:57-68`), and
   **the gold the army alone costs from `armyUpkeep(units, playerId)` (`army.mjs:73`)** - not from `nationUpkeep`, which
   returns one combined number with no split between per-tile, per-population, buildings and army. A test asserts the
   panel's army figure equals `armyUpkeep` on a fixture with more than one unit type.

**Readability on the phone is judged by looking, not by an assertion.**

9. The bar fits at **844x390** and **393x852** without crowding: horizontal scroll or two rows. **This is a visual
   check** - a render at both sizes, inspected by eye, with the inspection recorded in the completion report. An
   assertion cannot judge clipping or crowding; an anti-aliasing artefact has already passed a whole gate here while
   looking wrong.

**The rules the repo already holds.**

10. Determinism: the same seed and the same orders give the same bar, asserted by running the same fixture twice.
11. **No record says "sound".** The completion report separates rule correctness and determinism, feature completeness,
    performance under load, and record correctness.
12. Every render message labels the provisional palette, and the turn counter and end-turn control stay in the page
    until the visual stage.
13. No `src/core` change. If the UI needs a number the engine does not expose, the task stops and reports it rather than
    computing it in the UI.

## Out of scope

The bar's final visual design, the palette, and where the bar sits in the portrait layout: those follow the visual
stage, not this task.
