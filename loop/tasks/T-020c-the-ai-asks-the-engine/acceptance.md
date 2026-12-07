# T-020c acceptance criteria

Fixed by the requester from the owner's decision of 22:46 EET on 2026-12-07, with the Reviewer's four requirements of
22:46 built in rather than answered afterwards. The Architect may not edit this file; the Reviewer ticks a box only after
verifying it. Every box needs at least one test that would fail without the work.

**The health half comes first.** A1 to A5 are green before any performance work starts, because a performance number
taken while every build fails is not a baseline.

## Health: one predicate, and a build that lands

- [ ] **A1 The AI uses the same affordability test the engine uses.** `canPay` no longer exists in `src/core/ai.mjs`; the
      decision path asks `canAfford` from `src/core/economy.mjs`, the function `spend` consults. A test asserts the AI's
      decision path reaches `canAfford` (a counting wrapper, not a stub seam), and a mutation that changes `canAfford`'s
      verdict changes the AI's decision - so the test cannot pass on a second predicate that happens to agree today.
- [ ] **A2 A build order the AI issues succeeds when the resources are there.** On a fixture with enough gold, the AI
      issues a build, `step` applies it, and the building is present on the tile afterwards. The fixture must have the
      cash: a fixture that cannot pay makes this criterion pass for the wrong reason, so the test asserts the balance
      before the decision and that the build landed after it.
- [ ] **A3 It issues no build order it knows cannot execute - with the rejection recorded.** On a fixture without the
      cash, the AI issues no build **and the refusal is asserted with its reason**, not by the absence of an error. The
      criterion passes vacuously if the AI simply orders nothing, so the same test file must also carry A2's accepted
      build: an AI that orders nothing fails A2, and an AI that orders and is refused fails A3.
- [ ] **A4 Income and upkeep are reused safely while the state has not changed, with an invalidation condition a test can
      violate.** `settlement()` and `ownedTiles()` leave the per-candidate loop: computed once per decision, reused across
      candidates, and **recomputed when an order is accepted** - that is the invalidation condition, and it is the fix the
      owner approved as the first item of his order, not a deferred one. Two tests,
      and the second is the one that matters: a counting wrapper asserts reuse inside a candidate evaluation, and a test
      that accepts an order and then asserts the AI's affordability verdict reflects the **new** balance - which a cache
      never invalidated would fail. A test that only compares two identical steps passes both a cache that is never
      invalidated and one invalidated every step, and is not accepted as evidence here.

## The tests themselves

- [ ] **A5 New tests prove the build succeeds and that unaffordable cases are rejected.** Both directions in the same
      file, as A2 and A3 describe. A test showing one build succeed does not cover the rejection path, and a test that
      merely asserts the AI made a decision passes on the broken build as it stands today.

## Performance: measured separately, and honest about what moves

- [ ] **A6 Decision time is measured separately from command application and drawing**, at **432, 4,000, 8,000 and
      16,000** cells, with the three figures reported as three figures - decision seconds, apply milliseconds, draw
      milliseconds - and the state shape (cells, nations, owned per nation) recorded beside each row. The measurement uses
      `scripts/bench/` (`decide1.mjs`, `tick.mjs`, `scene3.mjs`), and the report says **which defect each size buys**: at 432
      the failing build attempts and the repeated settlement work fall; at 4,096 and 8,000 the settlement cost falls,
      because it runs once per decision instead of about 4,955 times; at 16,000 the same change applies and **whether the
      size becomes playable is measured and reported, not promised**.
- [ ] **A7 Before and after are compared on fresh, matching cases.** Same seed, same claim prep, a fresh state per rep,
      ten reps or a GC-free run on the apply rows, and the same number of reps before and after. A comparison that reuses
      a state, or compares a three-rep row to a ten-rep row, is not accepted.

## The rules the repo already holds

- [ ] **A8 No engine rule moves.** `buildings.mjs`, the ledger, the costs and the byte form are untouched; the only
      source files changed are `src/core/ai.mjs` and, if the predicate's home requires it, `src/core/economy.mjs`.
      `tests/unit/expansion.test.mjs` and `tests/adversarial/expansion-boundaries.test.mjs`, which prove D-003's cost
      rule, do not change.
- [ ] **A9 The completion report separates rule correctness and determinism, feature completeness, performance under
      load, and record correctness.** No record says the engine or the AI is sound.
- [ ] **A10 The rollback is stated and true:** reverting the commit restores today's behaviour, nothing persisted needs
      migrating, and the report says openly that any AI order set, golden or fixture recorded after this task is not
      comparable to one recorded before it.
- [ ] **A11 T-025 stays independent.** No change to the core engine comes from the resource task, and this task does not
      touch `src/ui/**` or the page.
