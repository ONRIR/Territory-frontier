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
decision, and each attempt does work that only changes when an order is accepted: `settlement()` - `nationYield` and
`nationUpkeep` - runs about 4,955 times per decision and is **84-86% of the cost** at 4,096 and 8,000 cells, with the
single-command engine steps only 4-5% between them. So the performance half is **two changes, and the settlement one is
the larger**: the failing attempts stop being attempted (health, above), and the settlement and `ownedTiles` work leaves
the per-candidate loop and is reused until an order is accepted.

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
- **`settlement()` and `ownedTiles()` leave the per-candidate loop.** They change only when an order is accepted, so they
  are computed once per decision and recomputed on accept - the invalidation condition A4 makes testable. This is the
  same change the owner approved as the first item of his order, and it is where the large sizes' cost lives.

Files this touches: `src/core/ai.mjs` (the predicate deleted, the loop corrected, `entries()` hoisted, settlement and
`ownedTiles` lifted out of the per-candidate loop and reused until an accept) and `src/core/economy.mjs` only if
`canAfford`'s signature needs no change - it does not, so `economy.mjs` is expected to be untouched. **No engine rule
moves**: `nationYield`, `nationUpkeep` and `settlement` keep their behaviour and their signatures, `buildings.mjs` is
untouched, and the two test files that prove D-003's cost rule (`tests/unit/expansion.test.mjs`,
`tests/adversarial/expansion-boundaries.test.mjs`) do not change.

## The owner's four questions, answered here rather than left to inference

He approved the direction and set four questions the document has to answer on the record. Each answer is grounded in the
file, and each names the test that would fail if the answer were wrong.

**1. Is removing `canPay` safe on every path the AI uses?** Only if all four call sites are converted, and the fourth is
not an affordability question at all. `canPay` is defined once (`src/core/ai.mjs:172`) and called at expand (`:255`),
build (`:276`), recruit (`:306`) and the settlement guard (`:389`). The first three ask whether a cost is affordable, and
`canAfford` answers those. The fourth is `canPay(0)`, which asks whether the **settlement itself** would be accepted -
`balance + gross - upkeep >= 0`, the D-006 rule - and `canAfford` cannot answer it: `canAfford(state, {})` refuses an
empty cost by design (`src/core/economy.mjs:299`), and the guard is about income and upkeep rather than about a cost. So
the deletion is safe only if that guard becomes a named predicate of its own, `canSettle()`, computed from the settlement
arithmetic the engine runs. Deleting `canPay` and rewriting the three cost sites while the guard silently becomes
`canAfford(state, {})` would reintroduce refused settlements, which is the same class of defect this task exists to fix.

**2. Does `canAfford` check the same state and the same resources execution will use?** Yes, when the AI hands it the
same shape the engine does. The engine's build calls `spend({ map, ownership, ledger, treasury, playerId }, { gold: cost })`
(`src/core/buildings.mjs:147`); `spend` calls `canAfford(state, cost)` (`economy.mjs:322`) and then debits `stocksOf(state)`
(`:287`), which reads gold from `ledger.balanceOf`, population from `nationPopulation`, and the other seven from
`treasury.balanceOf`. `canAfford` reads those same stocks through the same `stocksOf` and uses `state.playerId`. Two
consequences the code must honour: the AI passes the **five-field shape with the nation's `playerId`**, not the whole
`scratch` state, which carries no `playerId` field at all (`createState`, `src/core/simulation.mjs:27`), so
`canAfford(scratch, cost)` would ask `ledger.balanceOf(undefined)`; and the cost object is the engine's own,
`costOf(type, level)` -> `{ gold }`, not re-derived. The proof is a test that changes only the balance the engine would
charge and asserts the AI's verdict flips.

**3. Does taking the settlement out of the candidate loop keep results correct after an order is accepted?** Only if the
invalidation covers everything the settlement reads, and it does when the recompute happens on every accepted order.
`settlement()` reads the balance (`ledger.balanceOf`), `nationUpkeep` over ownership, buildings and units, and
`nationYield` over ownership, tax level and buildings. Every order the AI can accept changes at least one of them: a
settlement credits gold, a build spends gold and adds a building, a recruit spends gold and adds a unit, an expand claims
a tile. So "recompute on accept" is exact, not conservative, because there is no other path by which the state moves
inside one decision - a candidate that is refused leaves the state byte-identical (the economy's own A1: every resource is
checked before any is debited), and `tryOn` restores only the tick. Two conditions follow, and A4 makes both testable: the
cache lives inside one `decide` call and never across calls, so a new decision recomputes from the state it is given; and
the recompute happens on accept, not at the next candidate. **A cached result must never survive a change in ownership,
balance, income or upkeep that makes the decision stale**, and the test that proves it is one that accepts an order and
then asserts the next verdict reflects the new numbers - a cache that is never invalidated fails it.

**4. Do the tests prove performance improved without changing the economy's behaviour or breaking building?** Three
proofs, and none substitutes for another. Performance is A6 and A7, measured on fresh matching cases at four sizes. "The
economy did not change" is A8: `economy.mjs` untouched, `buildings.mjs` untouched, the costs, the ledger and the byte form
unchanged, the expansion cost-rule tests unchanged, plus a determinism test that the same seed and the same starting state
produce the same order set and the same state bytes on two runs. "Building still works" is A2 and A5: a build the AI
issues lands on the tile, with the balance asserted before the decision and the building asserted after it, and the
rejection proven with its reason in the same file. **The task is not complete because decision time fell.** A faster
decision with a build that still never lands, or with a rejection that is right for the wrong reason, fails this task.

## What each size buys, stated plainly

The sizes do not buy the same defect, and the document says so rather than implying one fix moves all four.

| size | decide cost (measured) | what dominates there | what this task buys |
| --- | --- | --- | --- |
| 432 | 0.371 s against a 6.17 ms apply row | per-candidate recomputation; 1,120 of 1,164 attempts are builds | **the build count falls, the builds succeed, and the settlement work stops repeating per candidate** |
| 4,096 | 6.018 s (counters) / 6.169 s (timing) | settlement 84.4% of the decision, step calls 4.4% | **the settlement cost falls**, because it runs once per decision instead of about 4,955 times, and the failing attempts go |
| 8,000 | 19.2 s | settlement 86%, step calls 5.1% | the same, and it is the number that has to move at this size |
| 16,000 | 63.7 s for the first nation's decision and 94.5 s for the second's - **two measured calls, summing to the recorded 158.2 s decision phase**, with 102.57 ms apply and 16.29 ms draw | settlement, at a size the design does not allow | the settlement work leaves the per-candidate loop here too; whether that is enough to make the size playable is **measured, not claimed** - the report states the measured figure and does not promise a playable tick |

**All four sizes are in this task's scope, and the number that falls at the large ones is the settlement cost.** The
build count is what moves at 432; the settlement reuse is what moves 4,096 and 8,000, and it is the same change the owner
approved as the first item of his order. No part of this is deferred to another task.

## Numbers: ours only

Every figure above is from `scripts/bench/results.md` and `scripts/bench/NEXT.md`, and the 16,000 row is three parts of
one tick: **63.7 s for the first nation's decision plus 94.5 s for the second, which is the 158.2 s decision phase**,
then 102.57 ms of apply and 16.29 ms of draw. **63.7 s and 94.5 s are settled measurements of two separate nations'
decision calls at 16,000 cells. They are not estimates, not extrapolations, and not to be described as either anywhere in
this document or in the report.** The 158.2 s is the recorded baseline the 16,000 re-measurement is compared against.
Any figure that does not match `scripts/bench/` is flagged rather than copied in.

## Out of scope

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
at the four sizes in the order A6 fixes, and a reviewer approval that cites the mutation it ran for each criterion. **The
completion report cannot rest on a lower decision time**: the build that lands and the rejection that is correct are both
ticked before the report is written, and a report showing only a faster decision is refused.
