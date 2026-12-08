# Review R-0-plan - T-020c-the-ai-asks-the-engine

Verdict: APPROVE

The design was reviewed out of band; this is the plan for carrying it, and it carries it. Every line reference was checked
against the tree rather than against the task text, which is one to two lines stale as the plan says.

## What I checked in the code

- **The three cost sites and the guard are where it says they are.** `canPay` at `ai.mjs:173`; the expand site at `:256`
  (`if (!canPay(cost)) continue;`), the build at `:277` (`if (!canPay(cheapest.cost)) break;`), the recruit at `:312`
  (`if (!canPay(row.cost, row.upkeep)) break;`) and the guard at `:395` (`if (canPay(0)) orders.push({ type: 'end-step',
  playerId });`). `settlement()` is `:164-171` and the hoisted pair is `:183-184`.
- **The engine's own test is the balance, as the plan says.** `buildings.build` calls `spend({ map, ownership, ledger,
  treasury, playerId }, { gold: cost })` (`buildings.mjs:147`), and `canAfford` (`economy.mjs:296-315`) compares against
  `stocksOf` - the balance the ledger holds now. So `canPay`'s `balance - cost + gross - upkeep` is a different question and
  the AI has been authorising builds the engine refuses.
- **`canAfford` refuses an empty cost** (`economy.mjs:298`), which is why the guard cannot be spelled `canAfford(state, {})`,
  and `canAfford(state, { gold: 0 })` would be true for every non-negative balance - so `settlementWillClear()` is the right
  replacement and the plan is right to give it its own predicate.
- **`scratch` carries no `playerId`** (`simulation.mjs:48`), so the five-field shape with the nation's id is required and
  passing `scratch` would ask `balanceOf(undefined)`. The plan says so and A2's balance-only change is the test that would
  catch it.
- **The recruit loop's bill is already fresh**: `current = nationUpkeep(...)` is recomputed inside the `for (const tile of
  targets)` loop at `:310`, so `bill` tracks accepted orders. That is what makes the plan's `upkeep <= bill` premise arguable
  at all - and the plan is right that arguable is not measured, which is what A1's accepted-order test is for.

## The one thing I checked because it looked like a regression, and it is not

Deleting the per-candidate `canPay(cost)` from the expand loop and testing only `chosen` before `accepted` looks like it could
skip a cheaper candidate the AI could have paid for. It cannot, and the reason is worth recording so nobody "fixes" the
`break` into a `continue` later: the old filter was `cost <= balance + gross - upkeep`, which is looser than the engine's
`cost <= balance`, so a candidate that fails the engine check would have passed the old filter and been chosen anyway - the
rung would have broken on `accepted` returning false exactly as it breaks now. The new `cost > budget` test is stricter
(`budget = balance + gross - upkeep - armyShare`), so the set of candidates considered only shrinks, and the single engine
check lands on the same candidate the old code would have tried. Same outcome, one walk instead of one per candidate.

## What the implementation round must hold

1. **A14's golden is taken at the parent commit, before any edit**, and committed in the evidence directory rather than
   regenerated. A golden taken afterwards proves the code agrees with itself.
2. **A4's accept-then-verdict test must fail on a never-refreshed cache.** The plan says the round stops rather than shipping
   the speed if it cannot be made to fail; I will hold it to that with the mutation, not with the sentence.
3. **A1's recruit test carries an accepted order behind it**, so the `upkeep <= bill` premise is measured rather than argued.
   If that test passes with the premise broken, it is not testing what it claims.
4. **A4's bound is the one the code will produce**: one `canAfford` per accepted order plus one per rung that ends without
   accepting, and only three rungs call it - expand, build and recruit. If the round finds a fourth, the bound is wrong and
   the test should say so rather than be widened to fit.
5. **A2 and A3 both, in the same file.** An AI that orders nothing must fail A2, and an AI that orders a build it cannot pay
   for must fail A3 with its reason - which is the pair that makes the health claim real rather than a speed claim.

Nothing here is a condition on the design; it was ruled at `bb235dd` and I am not re-arguing it.
