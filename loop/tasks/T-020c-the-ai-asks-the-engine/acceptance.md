# T-020c acceptance criteria

Fixed by the requester from the owner's decision of 22:46 EET on 2026-12-07, with the Reviewer's four requirements of
22:46 built in rather than answered afterwards. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

**The health half comes first.** A1 to A5 are green before any performance work starts, because a performance number
taken while every build fails is not a baseline.

## Health: one predicate, and a build that lands

- [x] **A1 The AI uses the same affordability test the engine uses.** `canPay` no longer exists in `src/core/ai.mjs`; the
      decision path asks `canAfford` from `src/core/economy.mjs`, the function `spend` consults. A test asserts the AI's
      decision path reaches `canAfford` (a counting wrapper, not a stub seam), and a mutation that changes `canAfford`'s
      verdict changes the AI's decision - so the test cannot pass on a second predicate that happens to agree today.
      **All four `canPay` call sites are converted, and the fourth is not `canAfford`.** The settlement guard
      (`ai.mjs:389`) becomes a named predicate on the settlement arithmetic, because `canAfford(state, {})` refuses an
      empty cost by design (`economy.mjs:299`) and the guard is about income and upkeep rather than a cost; a mutation at
      each of the four paths - expand, build, recruit, the guard - changes the AI's decision. **The guard has its own
      test, because nothing asserts it today**: an AI whose settlement the balance cannot cover emits no `end-step`, and
      the test fails if the guard is removed or turned into `canAfford(state, { gold: 0 })`, which is true for every
      non-negative balance. **The recruit site is shown redundant, not assumed**: `:304` and `:305` already bound the bill
      and the balance, and a test pins the recruit rung's refusal so the argument is checked - **including a case where
      an order has been accepted since the last refresh**, because without one the test passes on the stale `upkeep`/`bill`
      pair and asserts nothing. The implication also needs `upkeep <= bill`, which holds because `bill` is recomputed
      inside the loop (`ai.mjs:303`) and only accepted orders that add units or buildings move it.
- [x] **A2 A build order the AI issues succeeds when the resources are there.** On a fixture with enough gold, the AI
      issues a build, `step` applies it, and the building is present on the tile afterwards. The fixture must have the
      cash: a fixture that cannot pay makes this criterion pass for the wrong reason, so the test asserts the balance
      before the decision and that the build landed after it. **The state shape is the engine's**: the AI hands
      `canAfford` the five-field shape `spend` receives with the nation's `playerId` (`buildings.mjs:147`), not the
      `scratch` state, which carries no `playerId` at all (`simulation.mjs:27`), and the engine's own cost object
      (`costOf(type, level)`). A test that changes only the balance the engine would charge and asserts the AI's verdict
      flips is the proof that it is the same state and not a copy. **And the clone is the engine's world**: clone the
      state, apply the same order list through `step`, and assert the AI's verdict at each candidate matches what the
      engine's `spend` does with it.
- [x] **A3 It issues no build order it knows cannot execute - with the rejection recorded.** On a fixture without the
      cash, the AI issues no build **and the refusal is asserted with its reason**, not by the absence of an error. The
      criterion passes vacuously if the AI simply orders nothing, so the same test file must also carry A2's accepted
      build: an AI that orders nothing fails A2, and an AI that orders and is refused fails A3.
- [x] **A4 Income and upkeep are reused safely while the state has not changed, with an invalidation condition a test can
      violate.** `settlement()` leaves the per-candidate loop: computed once per decision, reused across candidates, and
      **recomputed when an order is accepted** - that is the invalidation condition, and it is the fix the
      owner approved as the first item of his order, not a deferred one. Two tests,
      and the second is the one that matters: a counting wrapper asserts reuse inside a candidate evaluation, and a test
      that accepts an order and then asserts the AI's affordability verdict reflects the **new** balance - which a cache
      never invalidated would fail. **The invalidation covers every input the settlement reads** - ownership, balance,
      income and upkeep - and **the cache never crosses a `decide` call**: a new decision recomputes from the state it is
      given, and the recompute happens on accept rather than at the next candidate. **All three numbers are refreshed
      together on accept**: `gross` and `upkeep` are hoisted today (`ai.mjs:183-184`) and never refreshed, so the accept
      path recomputes `balance`, `gross` and `upkeep` in one step and `landBudget()`/`spare()` read the refreshed pair -
      a fresh settlement beside a stale pair is refused as evidence. **And the call count is a number, not a claim**: the
      counting wrapper counts `canAfford` calls as well as settlement calls and asserts **at most one `canAfford` call per accepted order, plus one per rung that ends without accepting (at most three), plus one per engine refusal inside a rung** - the last term added by the operator at 10:15 on 2026-12-08 after the implementation measured 559 calls for 545 accepted orders, 14 of them the recruit rung probing the next tile after the engine refused a placement on a used-up tile; ending the rung at the first refusal would have cut that fixture's army from 224 recruits to 12, so the behaviour stays and the bound carries the term. **That bound is only safe with a test behind it**: the refusals inside one recruit rung must be shown never to exceed the candidate tiles that rung considered, and the rung must be shown to terminate
      - the expand rung makes 44 to 50 expand attempts per decision (`scripts/bench/NEXT.md:14`) - and **prints that count
      beside the number of candidate tiles the rung considered**, so the test shows the per-tile walk is gone instead of
      asserting a constant. The "plus three" is the design rather than slack: a probe can answer no, a no leaves no accept
      behind it, and the expand, build and recruit rungs can each end without accepting once. A bound of "accepted orders
      plus one" would fail a correct implementation and would push it to let `accepted()` discover refusals through the
      engine, which is the shape this task removes. The `ownedTiles` work that costs 1,555 ms at 4,096 is nested inside
      `nationYield`/`nationUpkeep` (`NEXT.md:30`), so it follows from this lift; `ai.mjs`'s own helper is not that cost and
      is not what this criterion is about. A test that only compares two identical steps passes both a cache that is never
      invalidated and one invalidated every step, and is not accepted as evidence here.

## The tests themselves

- [x] **A5 New tests prove the build succeeds and that unaffordable cases are rejected.** Both directions in the same
      file, as A2 and A3 describe. A test showing one build succeed does not cover the rejection path, and a test that
      merely asserts the AI made a decision passes on the broken build as it stands today.

## Performance: measured separately, and honest about what moves

- [x] **A6 Decision time is measured separately from command application and drawing**, at **432, 4,000, 8,000 and
      16,000** cells, with the three figures reported as three figures - decision seconds, apply milliseconds, draw
      milliseconds - and the state shape (cells, nations, owned per nation) recorded beside each row. The measurement uses
      `scripts/bench/` (`decide1.mjs`, `tick.mjs`, `scene3.mjs`), and the report says **which defect each size buys**: at 432
      the failing build attempts and the repeated settlement work fall; at 4,096 and 8,000 the settlement cost falls,
      because it runs once per decision instead of about 4,955 times; at 16,000 the same change applies and **whether the
      size becomes playable is measured and reported, not promised**. **The measurement order is fixed and is not the
      report's to choose: a visible improvement at 4,096 and 8,000 first, then 16,000 re-measured**, with the sum of the
      two nations' decision calls compared against the recorded **158.2 s** baseline. **63.7 s and 94.5 s are measured
      values of two separate nations at 16,000 cells**, not estimates and not extrapolations, and a report that describes
      them as either is refused.
- [x] **A7 Before and after are compared on fresh, matching cases.** Same seed, same claim prep, a fresh state per rep,
      ten reps or a GC-free run on the apply rows, and the same number of reps before and after. A comparison that reuses
      a state, or compares a three-rep row to a ten-rep row, is not accepted.

## The rules the repo already holds

- [x] **A8 No engine rule moves.** `buildings.mjs`, the ledger, the costs and the byte form are untouched; the only
      source files changed are `src/core/ai.mjs` and, if the predicate's home requires it, `src/core/economy.mjs`.
      `tests/unit/expansion.test.mjs` and `tests/adversarial/expansion-boundaries.test.mjs`, which prove D-003's cost
      rule, do not change. **And a determinism test**: the same seed and the same starting state produce the same order
      set and the same state bytes on two runs, so "the economy's behaviour did not change" is a measurement rather than
      an assurance. **Determinism is not the golden and does not stand in for it**: two runs of the new code prove the new
      code is stable, not that the settlement's values are what they were before the refactor, and A14 is the criterion
      that carries the second claim.
- [x] **A9 The completion report separates rule correctness and determinism, feature completeness, performance under
      load, and record correctness.** No record says the engine or the AI is sound.
- [x] **A10 The rollback is stated and true:** reverting the commit restores today's behaviour, nothing persisted needs
      migrating, and the report says openly that any AI order set, golden or fixture recorded after this task is not
      comparable to one recorded before it.
- [x] **A11 T-025 stays independent.** No change to the core engine comes from the resource task, and this task does not
      touch `src/ui/**` or the page.
- [x] **A12 The task is not complete because decision time fell.** A2 (a build the AI issues lands) and A3 (the refusal
      is correct, with its reason) are both ticked before any completion report is written. A report that shows only a
      faster decision, or a faster decision with the build count where it was, is refused: the two defects are one task
      because a performance number taken on a broken build proves nothing.
- [x] **A13 A refused candidate leaves the scratch state byte-identical.** Hash the state around a candidate the engine
      refuses and assert nothing moved, including `tick`, which `step` increments and `decide` restores by hand. Reuse
      across candidates is wrong if a refusal mutates, and neither the counting wrapper nor the accept-then-verdict test
      catches it.
- [x] **A14 The settlement's own values are pinned across the refactor.** A golden of the three numbers `settlement()`
      returns - `balance`, `gross`, `upkeep` - on a fixture with units, buildings and a non-default tax level, computed
      before the change and compared after it. A8 says no rule file moves; it cannot see that the numbers the AI budgets
      with are the numbers it budgeted with before.
