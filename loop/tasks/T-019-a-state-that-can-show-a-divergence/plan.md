# T-019 - a drawn state that can show a divergence: plan

Written before any code. Every claim below was read from the code in this worktree at `689aa45`; nothing here is a projection.
Section 6 is the operator's addition of 08:55 and needs a ruling before it can be committed, because the files it touches are
not mine.

## 1. What the task says, and what the code can and cannot show today

The task's premise: twice, one number has been computed in two places and the two drifted with nothing to show for it, because
the state the screen tests draw cannot express the difference. T-015's O-5 is the instance: the card printed `+47` where the
settlement and the ledger moved `37`.

The code says why that was possible, and it is not a missing assertion. `buildSnapshot` derives every drawn number from the
state it is handed (`src/ui/snapshot.mjs:246-322`):

- the card's `INCOME/TURN` is `selected.incomePerTurn`, which is `nationIncome({ ..., units }).income.gold` - already net of the
  army's upkeep (`src/ui/snapshot.mjs:188-198`, `src/core/economy.mjs:190-203`);
- the card's `UPKEEP` is `nationUpkeep({ ..., units }).upkeep.gold` (`src/ui/snapshot.mjs:213`), and its `ARMY COST` row is
  `armyUpkeep(units, playerId)` (`src/ui/snapshot.mjs:203`);
- the strip's gold delta is the same `income.gold` (`src/ui/snapshot.mjs:160-171`);
- the ledger moves by `income.gold` when `stepEconomy` settles, because the upkeep is charged once inside the income and
  `applyIncome` credits the net (`src/core/economy.mjs:375-404`).

So the three surfaces already read one expression. What they cannot do is *disagree* in any state the tests draw, because
`demoState` owns no units, no buildings, and a default tax level (`src/ui/screen.mjs:83-111`): with `units = []`,
`buildings.productionOf() = {}` and `taxLevel = 'medium'`, an income computed with the army left out and an income computed with
it are the same integer. A test that drew that state and asserted the three agree would pass on a broken settlement. That is the
hole T-019 closes, and it is closed by the state rather than by the assertion.

## 2. The state the test draws

One state, built through the engine and drawn through the screen's own path:

- base: `demoState()` - the page's own state, unchanged, 40 tiles each, budget 4000, seed 7 (`src/ui/screen.mjs:83`);
- **units that cost upkeep**: `recruit` two `infantry` onto a tile `p1` owns and is connected to (`src/core/army.mjs`); infantry
  upkeep is 1 gold each (`UNIT_TYPES`), so the army's bill is 2;
- **a building that changes the yield**: `buildings.build({ ..., type: 'factory' })` on another tile `p1` owns. `factory`
  produces 2 minerals and costs 3 gold of upkeep (`src/core/buildings.mjs:19-32`). The first draft of this used a `city`, whose
  3 gold of production and 2 gold of upkeep both land on gold, and the mutation that drops the building's yield stayed green:
  removing the production from both the card and the settlement kept them in agreement, and the no-building variant still
  differed by the upkeep. A factory puts its yield on minerals, a strip node no upkeep touches, so the yield has a surface of
  its own. The measurement is in `evidence/t019-mutations.out.txt`, and the test says the same thing where it builds it;
- **a tax level that is not the default**: `state.taxLevels.p1 = 'high'`. `TAX.levels.high.gold` is 55 against medium's 40
  (`src/core/economy.mjs:67-77`), so the level is visible in the drawn number.

Nothing in the demo, the map, the seed, a rate or a balance is retuned to reach this. The three inputs are added to the state
the page already draws, which is A4's requirement and the task's out-of-scope clause.

The state is drawn by `drawState({ state })` (`src/ui/screen.mjs:289`), the function the page's own `demoScreen` calls, so the
numbers come through `buildSnapshot` and the layout the screen really uses, not a fixture beside it.

## 3. The three readings, and how each is read

Every reading is a `<text>` node in the drawn SVG, addressed by the attribute the drawing already carries - no new attribute,
no change to the drawing:

| reading | where it is drawn | selector |
| --- | --- | --- |
| the card's income per turn | `src/ui/draw.mjs:285-287` | `data-value-for="incomePerTurn"` |
| the card's upkeep | same loop | `data-value-for="upkeep"` |
| the army's own bill | `src/ui/draw.mjs:266-267` | `data-value-for="armyCost"` |
| the strip's gold delta | `src/ui/draw.mjs:197` | `data-resource="gold" data-part="delta"` |

The drawn strings are formatted (`formatDelta` signs them, `formatValue` groups digits), so the test parses them back to
integers with one helper and asserts on integers, not on strings. The ledger's movement is not a drawing: it is
`ledger.balanceOf('p1')` after one `step({ state })` less the same before, which is the step's own report of what moved.

## 4. Test plan

New file `tests/unit/screen-divergence.test.mjs`. One fixture builder, four assertions, and the variants below.

**A1 - the three numbers are one number.** In the state of section 2: the card's drawn `INCOME/TURN`, the strip's drawn gold
delta and the ledger's movement over one step are the same integer, and the step's own report of the income it applied says the
same number a fourth time. The settlement is the engine's own `end-step` command (`src/core/simulation.mjs:82-102`), not an
empty step - an empty `step({ state })` runs no economy at all, which the first run of the test showed by moving the ledger by
zero.

**A2 - the army is inside the card's own arithmetic.** The card's drawn `UPKEEP` equals the drawn `UPKEEP` of the same state
with the units removed, plus the drawn `ARMY COST`; and the drawn `ARMY COST` is greater than zero, so the identity cannot hold
by both sides being zero.

**A3 - each input is in the drawn number, not merely agreed with.** Three variants of the same state, each drawn through the
same path, each differing in one input only:

| variant | what changes | the assertion |
| --- | --- | --- |
| no army | `units = []` | drawn income differs from the full state's by exactly the drawn `ARMY COST` |
| no building | `buildings` with the factory removed | the drawn minerals delta falls to zero, and the drawn income differs from the full state's |
| medium tax | `taxLevels.p1 = 'medium'` | drawn income differs from the full state's |

These are drawn-vs-drawn comparisons: no expected value is transcribed from the engine, which is A4.

**The mutations, each proven to fail before it is written down** (A3), recorded with its command and its failing assertion in
`loop/tasks/T-019-a-state-that-can-show-a-divergence/evidence/t019-mutations.out.txt`:

| # | mutation | the assertion it must break |
| --- | --- | --- |
| M1 | `stepEconomy` stops passing `units` to its `nationUpkeep` call (`src/core/economy.mjs:376`) - the army dropped from the settlement | A1: the ledger moves by more than the card says |
| M2 | `nationYield` stops adding `buildings.productionOf(playerId)` (`src/core/economy.mjs:151-170`) - the building's yield dropped | A3: the drawn minerals delta falls to zero and the no-building variant's does not move |
| M3 | `taxOf` returns the `medium` row whatever it is given (`src/core/economy.mjs:93-99`) - the tax level ignored | A3's medium-tax variant becomes equal to the full state |
| M4 | `selectedFor` passes `taxLevel: 'medium'` to its `nationIncome` call (`src/ui/snapshot.mjs:189`) - the card ignores the state's tax | A1: the card and the ledger part company, and A3's tax variant stops differing |
| M5 | `nationUpkeep` stops adding `armyUpkeep(units, playerId)` (`src/core/economy.mjs:187`) - the card's upkeep loses the army while the settlement keeps it | A2: the upkeep identity loses its army term, and A1 parts company |

M1 and M2 are the two historical bugs, in the shape they would take today. Any mutation that stays green is removed from the
list and the reason recorded, as A3 requires - and one did stay green on the first fixture: M2, with a city as the
building, for the reason section 2 now records. The fixture changed rather than the mutation being dropped, and the run
with the city is in the evidence file so the next reader can see both.

M5 is the reviewer's condition 4: A2 must fail when `armyUpkeep` leaves `nationUpkeep`, which M1 does not cover because
M1 drops the army from the settlement rather than from the card.

## 5. Acceptance mapping

| box | what proves it |
| --- | --- |
| A1 | the fixture of section 2 and the three-way assertion of section 4; the state carries all three inputs at once |
| A2 | the upkeep identity, with the army's drawn bill as the difference and a non-zero check on it |
| A3 | the five mutations above, each run and recorded before it is written down; the file names them |
| A4 | every reading is a `<text>` node from `drawState`, the same path the page uses; the variants are drawn, not computed; nothing is retuned |

## 6. The operator's addition: the stale-board fix, and the record of it

Main, 08:55 EET on 2026-12-08, after the loop sat quiet for an hour tonight: fold the stale-board fix into T-019 as its own
commit, with a test, and the protocol line with it. It landed before this round began - `b08f7a67`, the reviewer's - so this
section is the record of why, not a work item.

The reviewer named the gap: `syncFromOrigin()` (`loop/orchestrator.mjs:111-140`) is called on the `turn`, `submit` and `gate`
paths (658, 764, 850, 1324) but not by `status` or `next`, which read `BOARD_PATH` directly through `loadBoard()`
(`loop/orchestrator.mjs:158-175`): `cmdStatus()` at 569 and `cmdNext()` at 591, each calling `loadBoard()` on the next line.
Tonight's case is exact: this worktree's `loop/state/board.json` said T-018 `REVIEW` while origin carried the landing commit that
says `DONE`, so I held for a reviewer that had already finished.

`cmdPacket()` at 603 reads the board the same way and has the same hole. It was proposed for the same commit and Main ruled it
out on 08:57: if the same hole bites there it comes back as its own small task, not folded into this one.

**The change.** `status` and `next` call `syncFromOrigin()` before `loadBoard()`, the way `turn` does - the fetch, the
local-only-state refusal, and the fast-forward. The display-only route of reading `origin/main:loop/state/board.json` is not
taken: it would show an agent a board its checkout cannot act on, which moves the confusion to the turn.

**The test**, `tests/unit/orchestrator-status-sync.test.mjs`: a temp bare origin, a clone whose `loop/state/board.json` says
`REVIEW`, a commit pushed to origin that says `DONE`, and `node loop/orchestrator.mjs status` run in the clone; it must print
`DONE`. The same fixture with `next` must name the task the landed board gives it. The shape is the one
`tests/unit/orchestrator-scope-attribution.test.mjs` already uses: a real repository, `execFileSync`, and `loop/` copied into
the temp root so the orchestrator's own `ROOT` is the clone.

**The protocol line**, in `loop/README.md` under the command table: a worktree's board is a cache, origin/main is the board.

**It is landed, and this is the record.** The reviewer wrote the fix at `b08f7a67`, one separately revertable commit:
`cmdStatus` and `cmdNext` call `syncFromOrigin()` before they read the board, the protocol line is in `loop/README.md` - a
worktree's board is a cache, origin/main is the board - and its test is `tests/unit/orchestrator-status-reads-origin.test.mjs`,
which fails with the two `syncFromOrigin()` calls removed and passes with them. `cmdPacket` was left out, as ruled: if the same
hole bites there it comes back as its own small task. The line numbers this plan cited for `cmdStatus` and `cmdNext` moved when
those two lines went in, which is why they are not repeated here.

**Why it went to the reviewer rather than to me.** Main ruled at 08:57 EET on 2026-12-08 that the architect lands nothing in
`loop/orchestrator.mjs`: a role that edits the file deciding whose turn it is, running the gate and merging the branch is
judging its own case. The options weighed before that ruling were: the operator lands it (what happened, in the reviewer's
hands); the operator widens `.roles.architect.include` for one commit with an approvals entry, the way A-111 widened the
reviewer's, which works but outlives the task unless something narrows it again; or the patch written into this task's evidence
for the operator to apply.

So this plan carries no work item for the fix. What it carries is the evidence for it - tonight's case, the two functions, and
the shape of the test - and T-019's own feature work is what the rest of this plan describes.

## 7. Risks

- **The attrition rule can move the number under the test.** Since T-018, a nation with no path home loses a man a step, so a
  unit in a pocket would shrink between the card's forecast and the ledger's movement. The fixture asserts `pocketTiles` is
  empty for `p1` before it measures anything, and places both the army and the city on tiles connected to the start tile.
- **A card that cannot pay idles instead of settling.** `stepEconomy` refuses the whole bill when the balance is short and the
  ledger does not move (`src/core/economy.mjs:377-390`). The fixture keeps `demoState`'s 4000 gold and asserts the step's own
  report says the settlement ran, so a test that passed because nothing was paid cannot pass.
- **The drawn strings are formatted.** Parsing them back is the one place the test can silently read the wrong number, so the
  helper asserts it found exactly one matching node and that the parsed value is an integer before any assertion uses it - the
  idiom `tests/unit/hud-content.test.mjs:35-43` already uses.
- **`demo/index.html` will need rebuilding** if the implementation round touches anything the page inlines. It did in T-018 and
  the page tests said so; the same four tests will say so again.
