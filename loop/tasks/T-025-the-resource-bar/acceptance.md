# T-025 acceptance criteria

Fixed by the requester from the owner's decision of 22:06 EET on 2026-12-07, revised after the Reviewer's audit of the
architect's draft at 22:28, and registered at Main's instruction. The Architect may not edit this file; the Reviewer
ticks a box only after verifying it. Every box needs at least one test that would fail without the work.

## The source table - the criterion for every row

| row | value | delta |
| --- | --- | --- |
| population | `stocksOf(...).population` (which is `nationPopulation(...)`) | **none**: `RESOURCE_TABLE.population.stock === true` |
| gold | `stocksOf(...).gold` (which is `ledger.balanceOf(playerId)`) | `nationIncome(...).income.gold` - net, so buildings and army are in it |
| food | `stocksOf(...).food` | `nationIncome(...).income.food` if `Object.hasOwn(UPKEEP, 'food')`, otherwise `nationYield(...).yield.food` |
| iron | `stocksOf(...).iron` | `nationYield(...).yield.iron` |
| minerals | `stocksOf(...).minerals` | `nationYield(...).yield.minerals` |
| oil | `stocksOf(...).oil` | `nationYield(...).yield.oil` |
| energy | `stocksOf(...).energy` | `nationYield(...).yield.energy` |
| uranium | `stocksOf(...).uranium` | `nationYield(...).yield.uranium` |
| research | `stocksOf(...).research` | `nationYield(...).yield.research` |

Which of the two delta forms applies is decided by the engine's own keys at test time, not by a list in the test or in
the UI.

## The nine, from the table, not from a list written twice

- [ ] **A1** The bar draws exactly the nine ids in `RESOURCES`, in that order, with labels from one table. A test fails if
      the bar contains an id that is not in `RESOURCES` or omits one that is.
- [ ] **A2** No UI file carries a resource id that is not in `RESOURCES`: `power`, `tanks`, `ships` and `planes` appear
      nowhere on the page, in any panel, chip or label. A test scans every file under `src/ui/` for such an id and fails
      on a hit.
- [ ] **A3** Every value and delta is the expression in the source table above, called from the UI. No resource row is
      computed from tile totals inside the UI.
- [ ] **A4** A row has a delta exactly when its `RESOURCE_TABLE` entry is not a stock - population has none, the other
      eight do - with the expectation derived from `RESOURCE_TABLE` at test time. A row showing an invented delta fails.

## Tests that fail if the UI reads a mock or a literal

- [ ] **A5** On a fixture where the resources are known and non-zero - iron on mountains, oil on desert, uranium at its
      minimum - every one of the nine rows shows the engine's value for it.
- [ ] **A6** A mutation test in the form this repo already uses: a source change inside the engine function a row reads
      makes the test fail, then the change is reverted. No stub seam.

## Removing the mock must not remove what an existing test proves

- [ ] **A7** The `tests/unit/hud-layout.test.mjs` assertions that prove the panels' shares of the screen (A1, A2) and
      the portrait leaderboard are updated, not deleted, and each keeps pointing at the property it proves today. Where
      an assertion cannot be expressed for nine rows, the replacement says in its name what it now checks and why the
      old one could not survive.

## The army panel

- [ ] **A8** The army panel shows the count per unit type from `recordsAt` / `countAt` (`army.mjs:57-68`) and the gold
      the army alone costs from `armyUpkeep(units, playerId)` (`army.mjs:73`) - not from `nationUpkeep`, which returns one
      combined number with no split. A test asserts the panel's army figure equals `armyUpkeep` on a fixture with more
      than one unit type.

## Readability on the phone is judged by looking

- [ ] **A9** The bar fits at 844x390 and 393x852 without crowding - horizontal scroll or two rows - with a render at
      both sizes inspected by eye and the inspection recorded in the completion report. An assertion cannot judge
      clipping or crowding.

## The rules the repo already holds

- [ ] **A10** Determinism: the same seed and the same orders give the same bar, asserted by running the same fixture
      twice.
- [ ] **A11** The completion report separates rule correctness and determinism, feature completeness, performance under
      load, and record correctness. No record says the engine is sound.
- [ ] **A12** Every render message labels the provisional palette, and the turn counter and end-turn control stay in the
      page until the visual stage.
- [ ] **A13** No `src/core` change. If the UI needs a number the engine does not expose, the task stops and reports it.
