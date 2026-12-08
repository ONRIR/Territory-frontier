# T-020c completion report

The task is the AI asking the engine instead of pricing candidates itself, and the settlement leaving the per-candidate
loop. This report keeps the four claims apart, as A9 requires. No sentence in it says the engine or the AI is sound.

## 1. Rule correctness and determinism

**What is proven.** The AI's verdicts come from the engine's own affordability check: `canPay` is gone, `decide` calls
`deps.canAfford(state, cost)` on the five-field shape once per accepted candidate, and the guard that ends a step reads
`settlementWillClear()`. The tests in `tests/unit/ai-asks-the-engine.test.mjs` hold it in both directions: A2 issues a build
that `step` then lands on the tile, A3 refuses without the cash and pins the reason, A5 puts both in one file so an AI that
orders nothing fails one of them. A13 hashes the scratch state around a refused candidate, `tick` included, and asserts
nothing moved. A14 pins the settlement's three numbers (`balance` 3472, `gross` 104, `upkeep` 28) against a golden computed
at the parent commit `fc0fb733b5`, in `evidence/t020c-settlement-golden.txt`.

**Determinism.** The same seed and the same starting state produce the same order set and the same state bytes on two runs.
That proves the new code is stable. It does not stand in for the golden, and the golden is what carries the claim that the
settlement's values are what they were.

**Mutations, in `evidence/t020c-mutations.out.txt`.** Removing the guard, turning the guard into a balance test that is true
for every non-negative balance, and dropping the cache refresh on accept each fail their test. The doubled probe
`for (const tile of [...targets, ...targets])` fails A4 on the duplicated tile. The record also keeps the run that stayed
green and why: with the rung label alone the fixture saturated on the bill cap and population, 238 recruit visits and 224
recruits identical before and after, so the hook was widened to carry the pass index and the tile.

**What is not proven.** That the economy is balanced, that the AI plays well, or that any rule is right beyond what the
tests above assert.

## 2. Feature completeness

Eleven tests, all green: a build the AI issues lands (A2), a refusal is correct with its reason (A3), the refusal bound
holds and the rung terminates (A4), both directions in one file (A5), the state hash around a refusal (A13), the settlement
golden (A14), and the determinism run (A8). `tests/unit/expansion.test.mjs` and
`tests/adversarial/expansion-boundaries.test.mjs` are unchanged, so D-003's cost rule still holds where it held.

A4's bound was amended by the operator during this task, from "at most three" to accepted orders plus one per rung ending
without accepting plus one per engine refusal, recorded here so nobody later reads the original number as a requirement and
trims the AI to meet it.

## 3. Performance under load

Measured, not estimated: `evidence/t020c-bench.md`, ten reps per row on both sides, same harness, same seed and claim prep,
a fresh state per rep, decision and apply and draw kept apart. Same box, parent `fc0fb733b5` against candidate `287a73f8e8`:
432 cells 0.899 s to 0.166 s (5.4x), 4,096 27.403 s to 3.794 s (7.2x), 8,000 68.540 s to 12.325 s (5.6x), 16,000 for one
nation 99.694 s to 9.527 s (10.5x). At 16,000 both nations together take 26.602 s on this box, against the recorded
158.2 s (63.7 s + 94.5 s, two measured calls on a box about 1.6x faster). **16,000 is not a playable tick and this report
does not claim it is.** Every row applies its whole order set (84/84, 96/96, 91/91, 92/92, 45/45), so no row is a
performance number taken on a broken build.

## 4. Record correctness

The golden was computed at the parent commit, in this worktree, before any edit, and committed in the evidence directory
rather than regenerated afterwards. Every mutation in the log is quoted with its failing test and its numbers, including the
one that stayed green. The bench harness is committed (`loop/tasks/T-020c-the-ai-asks-the-engine/evidence/bench-t020c.mjs`), so every row can be re-run; the
raw per-rep lines are committed beside it. The machine and its speed relative to the box the 2026-12-07 baseline was taken on
are stated, and the recorded numbers are never folded into a same-box ratio.

## A10 - the rollback

Reverting `287a73f8e8` restores the parent's behaviour: `canPay` returns, the settlement goes back inside the candidate loop,
and `deps` disappears. Nothing persisted needs migrating - no save format, no byte form, no stored field changed - so a
rollback is a code revert and nothing else. Stated openly: **any AI order set, golden or fixture recorded after this task is
not comparable to one recorded before it.** The settlement golden is comparable because it was taken at the parent commit;
order sets and the bench rows are not, and both directions of that are in the evidence.

## A11 - T-025 stays independent

No change in this task comes from the resource bar: `src/ui/**` and the page are untouched, `buildings.mjs`, the ledger, the
costs and the byte form are untouched, and the only source files changed by the task are `src/core/ai.mjs` and the tests that
hold it. The bench script reads the renderer to time a draw; it changes nothing in it.

## A12 - the completion condition

This task is not complete because decision time fell. A2 (a build the AI issues lands) and A3 (the refusal is correct, with
its reason) are ticked above with their tests, before this report, and every bench row applies its full order set. A report
showing only a faster decision would be refused, and this is not that report.
