# T-020c - The AI asks the engine: the build that never lands, and the decision that costs seconds

**Requester:** the owner, at 22:46 EET on 2026-12-07. **Registered** by the architect at Main's instruction.
**Depends on:** T-019 and T-020. **Position: after T-019 and T-020, before T-021.**

**Document only.** No code is written under this task until the owner approves it. The deliverable of this stage is this
document, `acceptance.md`, the affected files, the rollback plan, and then the architect's and the reviewer's passes.

## The two defects, and why they are one task with two halves

**Health.** The AI authorises a build on income the treasury has not received. `build` rejects in a fixed order
(`src/core/buildings.mjs:139-160`): type, ownership, already holds a building, level, spend. The AI skips the third
itself through `held`, the type and level are valid and the tile is owned, so the only possible failure is `spend` - and
`spend` asks `canAfford` about `stocksOf.gold`, the **actual current balance**. The AI's own test is
`canPay(cost) = balance - cost + gross - upkeep >= 0`, which counts income that has not arrived. So the AI says yes, the
engine refuses, **every time, at every map size**. Measured at 4,096 cells: **1,120 of 1,164 attempts are builds and not
one is accepted.** The AI has no buildings, anywhere.

**Performance.** That same loop is what makes a decision take seconds. Build attempts are one per owned cell per
decision, and each attempt does work that only changes when an order is accepted.

**They are separated inside this task, and the health half comes first.** Passing 297 tests is not evidence that the AI's
decisions are sound while a defect makes every build fail. The health tests are written and green before the performance
work begins, and a performance number taken on a broken build is not a baseline.

## What the fix is, and where it lands

**One predicate, not a corrected call site.** Two notions of "can pay" exist today: `canPay` in `src/core/ai.mjs`, on
projected income, and `canAfford` in `src/core/economy.mjs`, on the balance the engine will actually charge. Fixing the
call site while both predicates survive leaves the same defect reachable from the next caller. So:

- **`canAfford` in `economy.mjs` is the only affordability test in the repo.** `canPay` is deleted from `ai.mjs`.
- **The AI asks the engine and does not compute affordability itself.** This is the rule the bottleneck study states in
  its section 4-0, and it is the same class as O-5: a number computed by one function while the thing that spends uses
  another.
- **The dead branch goes with it.** `canPay` does not depend on the tile, so the `if (!canPay(cheapest.cost)) break;`
  inside the build loop can never fire on a second tile and the loop is guaranteed to walk every owned tile. Once the
  predicate depends on the balance, the `break` means what it says.
- **`scratch.buildings.entries()` is hoisted out of the loop**, because it allocates and sorts on every iteration.

Files this touches: `src/core/ai.mjs` (the predicate deleted, the loop corrected, `entries()` hoisted) and
`src/core/economy.mjs` only if `canAfford`'s signature needs no change - it does not, so `economy.mjs` is expected to be
untouched. **No engine rule moves**, `buildings.mjs` is untouched, and the two test files that prove D-003's cost rule
(`tests/unit/expansion.test.mjs`, `tests/adversarial/expansion-boundaries.test.mjs`) do not change.

## What each size buys, stated plainly

The sizes do not buy the same defect, and the document says so rather than implying one fix moves all four.

| size | decide cost (measured) | what dominates there | what this task buys |
| --- | --- | --- | --- |
| 432 | 0.371 s against a 6.17 ms apply row | per-candidate recomputation; 1,120 of 1,164 attempts are builds | **the build count falls and builds succeed** - the number that must move at this size |
| 4,096 | 6.018 s (counters) / 6.169 s (timing) | settlement 84.4% of the decision, step calls 4.4% | correctness, plus the removal of the failing attempts; **the decision stays in the seconds** |
| 8,000 | 19.2 s | settlement 86%, step calls 5.1% | the same: the failing attempts go, the settlement cost stays |
| 16,000 | 63.7 s for the first nation, 94.5 s for the second - **158.2 s of decision per tick** | settlement, at a size the design does not allow | **nothing that makes this size playable.** Said plainly rather than implied. |

The large sizes stay expensive because the cost there is `settlement` running about 4,955 times per decision when it
changes only on an accepted order. **That is a separate item with its own task and its own measurement**, recorded in the
bottleneck study's section 4b; this task does not claim it, and no acceptance criterion here depends on it.

## Numbers: ours only

Every figure above is from `scripts/bench/results.md` and `scripts/bench/NEXT.md`. **A document the owner forwarded
cites "63.7 s and 94.5 s at 16000" as if they were a tick; they are our two per-nation decision calls, and our tick
figure at that size is 158.2 s with apply 102.57 ms median and draw 16.29 ms.** The mismatch is flagged here rather than
copied in. Any figure in a document that does not match `scripts/bench/` is flagged the same way.

## Out of scope

- **The settlement cost at the large sizes.** Its own task, its own measurement (study section 4b).
- **T-025, the resource bar.** Independent of this task and of T-017b, and it makes no change to the core engine.
- Any change to a rule the engine applies: no cost, no building, no ledger behaviour moves.
- Any change to the draw path or the page.

## Rollback

The change is inside `src/core/ai.mjs` (plus tests). Reverting the commit restores today's behaviour exactly, and the
state format, the ledger and the bytes do not change, so nothing persisted needs migrating. **What a rollback must state
openly: the AI's output changes in the forward direction** - it issues builds that land - so any recorded AI order set,
golden or benchmark fixture produced after this task is not comparable to one produced before it, and the before/after
comparison has to be re-run from a fresh matching case rather than reused.

## Definition of done

Every criterion in `acceptance.md` ticked, a green gate on `main`, the before/after comparison run on fresh matching cases
at the four sizes, and a reviewer approval that cites the mutation it ran for each criterion.
