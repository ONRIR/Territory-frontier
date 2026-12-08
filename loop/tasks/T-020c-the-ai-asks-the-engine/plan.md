# T-020c - the AI asks the engine: plan

Written before any change, from the code in this worktree. Every line reference below was read here, not recalled, and the
task document's own numbers are one or two lines out because the tree has moved since it was written: `canPay` is at
`ai.mjs:173`, not `:172`; the expand site is `:256`, the build `:277`, the recruit `:312` and the guard `:395`.

The design is the operator's, and it was reviewed out of band at `bb235dd` (R-0-plan, APPROVE at `7ae7516`) with three
wording minors landed after it. This plan does not re-argue it. What it adds is the shape the code will take, the test for
each criterion, and the order the work runs in.

## 1. What the code does today

`decide` (`src/core/ai.mjs:134`) plans on a clone, then walks six rungs. Two things in it are wrong, and they are the two
defects the task names:

- **`settlement()` (`:164-171`) is called from `canPay` (`:173-176`), and `canPay` is called inside three candidate loops**
  - once per candidate tile in expand (`:256`), once in build (`:277`), once per recruit attempt (`:312`). Each call runs
  `nationUpkeep` and `nationYield`, and both walk the map. That is the 4,955 settlement calls per decision the study
  measured, and it is 84-86% of the decision at 4,096 and 8,000 cells.
- **`canPay` is not the engine's test.** It asks `balance - cost + gross - upkeep >= 0`, where `gross` and `upkeep` are
  hoisted once at `:183-184` and never refreshed, and the engine's `build` asks `canAfford` about `stocksOf.gold`, the
  balance the ledger holds now (`buildings.mjs:147` -> `economy.mjs:322`). So the AI authorises builds on income it does
  not have, the engine refuses every one of them, and at 4,096 cells 1,120 of 1,164 attempts are builds that all fail.

`gross` and `upkeep` at `:183-184` are also the numbers `landBudget()` (`:242`) and `spare()` (`:266`) read, so the budget
arithmetic is already stale after the first accepted order, which is the third defect and the reason the cache below
refreshes all three numbers rather than one.

## 2. The shape of the change, in `src/core/ai.mjs` only

**One cached settlement, refreshed on accept.** Replace the `settlement()` function and the two hoisted numbers with a
single mutable record and one refresh:

```
  const settlementOf = () => { ... }            // today's settlement(), unchanged arithmetic
  let now = settlementOf();                      // { balance, gross, upkeep }, computed once per decide
  const refresh = () => { now = settlementOf(); };  // called on every accept, all three numbers together
```

`accepted()` calls `refresh()` after `orders.push(command)`, so the next candidate reads numbers that include the order just
taken. The cache never leaves `decide`, and `landBudget()` and `spare()` read `now.balance`, `now.gross` and `now.upkeep`
instead of the stale pair, so there is one source for each number.

**One predicate, the engine's.** `canPay` is deleted. The three cost sites ask the engine:

```
  const affordable = (cost) => canAfford({ map: scratch.map, ownership: scratch.ownership, ledger: scratch.ledger,
    treasury: scratch.treasury, playerId }, cost).ok;
```

The five fields are the shape `spend` receives, with the nation's `playerId`; `scratch` itself carries no `playerId`
(`simulation.mjs:47`), so passing it would ask `ledger.balanceOf(undefined)`. The cost is the engine's own object - `{ gold:
cost }` for expand, `costOf(type, level)` for build, `{ gold: row.cost }` for recruit.

**The walk leaves the loop, and the engine still decides.** `canAfford` calls `stocksOf`, which walks the map for
`nationPopulation`, so it is called only for the candidate about to be accepted:

- expand (`:248-263`): the per-candidate test becomes the O(1) budget comparison the loop already makes (`cost > budget`
  at `:255`), and `affordable(cost)` is called once, for `chosen`, before `accepted(...)`. If it answers no, the rung breaks
  rather than probing the next tile: the answer is about the budget, and the budget is the same for every candidate in the
  pass.
- build (`:270-279`): `entries()` is hoisted out of the loop once, and `affordable(cheapest.cost)` is called once, for the
  tile about to be built on, replacing the `break` that could never fire twice.
- recruit (`:305-316`): the `canPay(row.cost, row.upkeep)` line is deleted. The two tests above it already bound it -
  `bill + row.upkeep > floor(gross * ARMY_MARGIN)` breaks (`:309`) and `balanceOf < row.cost` breaks (`:310`) - and with
  `ARMY_MARGIN = 0.75` (`:52`), a non-negative `gross` and `upkeep <= bill` (because `bill` is recomputed inside the loop
  and only accepted orders move it), `balance - cost + gross - upkeep - delta >= 0` follows. `affordable({ gold: row.cost })`
  is then called once for the placement about to be accepted, so the engine still answers for every recruit that lands.

**The guard becomes its own predicate.** `canPay(0)` at `:395` is not an affordability question: it asks whether the
settlement will clear, which is D-006's `balance + gross - upkeep >= 0`. It becomes:

```
  const settlementWillClear = () => now.balance + now.gross - now.upkeep >= 0;
```

and the guard reads `if (settlementWillClear()) orders.push({ type: 'end-step', playerId })`. `canAfford(state, {})` refuses
an empty cost by design (`economy.mjs:299`) and `canAfford(state, { gold: 0 })` is true for every non-negative balance, so
neither can stand in for it.

**Nothing else moves.** `economy.mjs` is expected untouched: `canAfford`, `stocksOf`, `spend`, `nationYield`,
`nationUpkeep` and `settlement` keep their signatures and behaviour, `buildings.mjs` is untouched, and the draw path and the
page are not in this task at all.

## 3. The tests, and the criterion each one carries

One new file, `tests/unit/ai-asks-the-engine.test.mjs`, unless a criterion names otherwise. Each row is a test that fails
without the change.

| criterion | test, and what it would catch |
| --- | --- |
| A1 | A counting wrapper around `economy.canAfford` (a wrapper, not a stub) asserts the decision path reaches it, and a mutation that flips `canAfford`'s verdict flips the AI's decision. Four mutations, one per path - expand, build, recruit, guard - each changes the order list. |
| A1, the guard | An AI whose settlement the balance cannot cover emits no `end-step`; the test fails if the guard is removed or turned into `canAfford(state, { gold: 0 })`. |
| A1, the recruit premise | The recruit rung's refusal is pinned **with an accepted order behind it**, so the stale `upkeep`/`bill` pair cannot carry the test. |
| A2 | A fixture with the cash: the balance is asserted before the decision, the AI issues a build, `step` applies it, and the building is on the tile after. Plus the shape proof - change only the balance the engine would charge and the AI's verdict flips - and the clone equivalence - clone, apply the same order list through `step`, and the AI's verdict at each candidate matches what `spend` does with it. |
| A3 | The same file, without the cash: no build is issued **and the refusal is asserted with its reason**. A2's accepted build is in the file beside it, so an AI that orders nothing fails one of the two. |
| A4 | A counting wrapper asserts settlement reuse inside a candidate evaluation and prints the candidate tiles each rung considered; the `canAfford` count is asserted at most accepted orders plus one per rung that ends without accepting, at most three. An accept-then-verdict test asserts the next verdict reflects the new balance. |
| A5 | A2 and A3 in one file, both directions. |
| A13 | Hash the scratch state around a candidate the engine refuses, including `tick`, and assert it is unchanged. |
| A14 | A golden of `settlement()`'s three numbers - `balance`, `gross`, `upkeep` - on a fixture with units, buildings and a non-default tax level, computed before the change and compared after it. |
| A8, determinism | The same seed and starting state produce the same order set and the same state bytes on two runs. |

The golden for A14 is computed at the parent commit, in this worktree, before any edit, and committed in the evidence
directory rather than regenerated afterwards.

## 4. Performance, measured the way A6 and A7 fix

The order is fixed: 4,096 and 8,000 first, then 16,000 re-measured against the recorded 158.2 s baseline, with the sum of the
two nations' decision calls compared against it. `scripts/bench/decide1.mjs`, `tick.mjs` and `scene3.mjs` produce the three
figures, reported as three figures with the state shape beside each row, ten reps or a GC-free apply run, fresh state per rep,
same seed and same claim prep before and after. 63.7 s and 94.5 s are measured values of two separate nations and are quoted
as measured, not as estimates. The 102.57 ms apply figure carries its caveat or is left out: it is a floor taken when only 62
of 94 commands were accepted.

The health half is green before any of this is measured. A performance number taken while every build fails is not a
baseline, which is the task's own rule and the reason for the order.

## 5. Acceptance mapping, and the report

A1 to A5 and A13 and A14 are the health and record criteria and land in the implementation round with their tests; A6 and A7
are the measurement, run after them; A8 to A12 are properties of the change and of the report - `economy.mjs` and
`buildings.mjs` untouched, the expansion cost-rule tests unchanged, the rollback stated with its forward-direction caveat, and
the report separating rule correctness and determinism, feature completeness, performance under load and record correctness.

**A12 is the one that decides whether this task is done:** a build the AI issues lands (A2) and the refusal is correct with
its reason (A3) are both ticked before any completion report is written. A report showing only a faster decision is refused.

## 6. Risks

- **The cache is the whole performance claim and the whole correctness risk.** A cache that is not refreshed on accept is
  faster and wrong, and A4's accept-then-verdict test is the only thing that sees it. If that test cannot be made to fail on
  a never-refreshed cache, the design is not proven and the round stops rather than shipping the speed.
- **The recruit premise (`upkeep <= bill`) is an argument, not a measurement.** A1's test with an accepted order behind it is
  what turns it into one. If that test passes with the argument removed, the test is not testing what it claims.
- **`canAfford` on the five-field shape is a different object from `scratch`.** Passing `scratch` would silently ask
  `balanceOf(undefined)` and return a plausible-looking no. A2's balance-only change is the test that catches it.
- **The numbers in this plan are line references to today's tree.** They will drift; each is named with the expression it
  points at so a reader can find it after the number moves.
